import React, { useState, useRef } from 'react';
import { toast } from 'react-hot-toast';
import {
  Heart,
  MessageCircle,
  MoreHorizontal,
  Edit2,
  Trash2,
  Send,
  Loader2,
  X,
  Maximize2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import {
  NewsPostItem,
  ReactionType,
  REACTION_CONFIG,
  formatRelativeTime,
  getRoleBadge,
  getGenerationBadge,
} from './types';
import NewsLikeListModal from './NewsLikeListModal';
import NewsEditModal from './NewsEditModal';

interface NewsPostCardProps {
  ftId: string;
  post: NewsPostItem;
  currentUser?: any;
  userRole?: string;
  onPostUpdated: (post: NewsPostItem) => void;
  onPostDeleted: (postId: string) => void;
}

export default function NewsPostCard({
  ftId,
  post,
  currentUser,
  userRole,
  onPostUpdated,
  onPostDeleted,
}: NewsPostCardProps) {
  const currentUserId = currentUser?.id;
  const [showMenu, setShowMenu] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showLikeList, setShowLikeList] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);

  // Reaction state
  const [myReaction, setMyReaction] = useState<ReactionType | null>(
    post.myReaction || (post.likedByMe ? 'HEART' : null),
  );
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [topReactions, setTopReactions] = useState<ReactionType[]>(
    post.topReactions || (post.likedByMe ? ['HEART'] : []),
  );
  const [likeBusy, setLikeBusy] = useState(false);
  const [showReactionPopup, setShowReactionPopup] = useState(false);
  const hoverTimeoutRef = useRef<any>(null);

  // Comment state
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);

  // Threaded reply state
  const [activeReplyRootId, setActiveReplyRootId] = useState<string | null>(null);
  const [replyTargetName, setReplyTargetName] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const replyInputRef = useRef<HTMLInputElement>(null);

  const isAuthor = Boolean(currentUserId && post.authorId === currentUserId);
  const isAdminOrOwner = ['ADMIN', 'OWNER'].includes(userRole || '');
  const canDeletePost = isAuthor || isAdminOrOwner;
  const canEditPost = isAuthor || isAdminOrOwner;

  const roleBadge = getRoleBadge(post.author?.role);
  const genBadge = getGenerationBadge(post.author?.generation);
  const authorInitial = post.author?.displayName?.[0]?.toUpperCase() || 'U';
  const myInitial = currentUser?.fullName?.[0]?.toUpperCase() || 'Tôi';

  // Open / Close reaction popup with grace period and bridge
  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setShowReactionPopup(true);
    }, 150);
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setShowReactionPopup(false);
    }, 350);
  };


  // Select specific reaction
  const handleSelectReaction = async (type: ReactionType) => {
    if (likeBusy) return;
    setShowReactionPopup(false);
    setLikeBusy(true);

    const prevReaction = myReaction;
    const prevCount = likeCount;

    // Optimistic calculation
    const isRemoving = prevReaction === type;
    const nextReaction = isRemoving ? null : type;
    const nextCount = isRemoving ? Math.max(0, prevCount - 1) : prevReaction ? prevCount : prevCount + 1;

    setMyReaction(nextReaction);
    setLikeCount(nextCount);

    try {
      const res = await api.post(`/family-trees/${ftId}/news/${post.id}/like`, {
        type,
      });
      setMyReaction(res.data.reaction);
      setLikeCount(res.data.likeCount);
      if (res.data.topReactions) {
        setTopReactions(res.data.topReactions);
      }
    } catch {
      // Rollback
      setMyReaction(prevReaction);
      setLikeCount(prevCount);
      toast.error('Không thể thao tác cảm xúc lúc này');
    } finally {
      setLikeBusy(false);
    }
  };

  // Main button click: toggles default HEART reaction (or removes if already reacted)
  const handleMainButtonClick = () => {
    if (myReaction) {
      handleSelectReaction(myReaction);
    } else {
      handleSelectReaction('HEART');
    }
  };

  // Submit Comment
  const handleAddComment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || commentLoading) return;

    setCommentLoading(true);
    try {
      const res = await api.post(`/family-trees/${ftId}/news/${post.id}/comments`, {
        content: trimmed,
      });

      const newComments = [...(post.comments || []), { ...res.data, replies: [] }];
      onPostUpdated({
        ...post,
        commentCount: post.commentCount + 1,
        comments: newComments,
      });
      setCommentText('');
      setShowComments(true);
      toast.success('Đã gửi bình luận');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể gửi bình luận');
    } finally {
      setCommentLoading(false);
    }
  };

  // Start reply to a root comment or another reply in that thread
  const handleStartReply = (rootCommentId: string, authorName?: string) => {
    setActiveReplyRootId(rootCommentId);
    setReplyTargetName(authorName || null);
    if (authorName) {
      setReplyText(`@${authorName} `);
    } else {
      setReplyText('');
    }
    setTimeout(() => {
      replyInputRef.current?.focus();
    }, 50);
  };

  // Cancel reply
  const handleCancelReply = () => {
    setActiveReplyRootId(null);
    setReplyTargetName(null);
    setReplyText('');
  };

  // Submit reply
  const handleAddReply = async (e: React.FormEvent, rootCommentId: string) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed || replyLoading) return;

    setReplyLoading(true);
    try {
      const res = await api.post(`/family-trees/${ftId}/news/${post.id}/comments`, {
        content: trimmed,
        parentId: rootCommentId,
      });

      const updatedComments = (post.comments || []).map((c) => {
        if (c.id === rootCommentId) {
          return {
            ...c,
            replies: [...(c.replies || []), res.data],
          };
        }
        return c;
      });

      onPostUpdated({
        ...post,
        commentCount: post.commentCount + 1,
        comments: updatedComments,
      });

      handleCancelReply();
      toast.success('Đã gửi câu trả lời');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể gửi câu trả lời');
    } finally {
      setReplyLoading(false);
    }
  };

  // Delete Comment (supports root comments and child replies)
  const handleDeleteComment = async (commentId: string, parentId?: string | null) => {
    if (!window.confirm('Xóa bình luận này?')) return;
    setDeletingCommentId(commentId);
    try {
      await api.delete(`/family-trees/${ftId}/news/${post.id}/comments/${commentId}`);

      if (!parentId) {
        // Root comment: remove and subtract its replies count
        const targetComment = (post.comments || []).find((c) => c.id === commentId);
        const repliesCount = targetComment?.replies?.length || 0;
        const updatedComments = (post.comments || []).filter((c) => c.id !== commentId);
        onPostUpdated({
          ...post,
          commentCount: Math.max(0, post.commentCount - (1 + repliesCount)),
          comments: updatedComments,
        });
      } else {
        // Child reply: remove from parent's replies list
        const updatedComments = (post.comments || []).map((c) => {
          if (c.id === parentId) {
            return {
              ...c,
              replies: (c.replies || []).filter((r) => r.id !== commentId),
            };
          }
          return c;
        });
        onPostUpdated({
          ...post,
          commentCount: Math.max(0, post.commentCount - 1),
          comments: updatedComments,
        });
      }

      toast.success('Đã xóa bình luận');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa bình luận');
    } finally {
      setDeletingCommentId(null);
    }
  };

  // Delete Post
  const handleDeletePost = async () => {
    setShowMenu(false);
    if (!window.confirm('Bạn có chắc chắn muốn xóa bài viết này khỏi dòng họ?')) return;
    try {
      await api.delete(`/family-trees/${ftId}/news/${post.id}`);
      toast.success('Đã xóa bài viết');
      onPostDeleted(post.id);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa bài viết');
    }
  };

  const currentReactionMeta = myReaction ? REACTION_CONFIG[myReaction] : null;

  return (
    <article className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow mb-5">
      {/* 1. Header */}
      <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {post.author?.avatar ? (
            <img
              src={post.author.avatar}
              alt={post.author.displayName}
              className="w-11 h-11 rounded-full object-cover border border-border shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-600 to-rose-700 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-inner">
              {authorInitial}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-foreground text-sm sm:text-base truncate">
                {post.author?.displayName || 'Thành viên dòng họ'}
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${roleBadge.bg} ${roleBadge.color}`}
              >
                {roleBadge.text}
              </span>
              {genBadge && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {genBadge}
                </span>
              )}
            </div>

            <p className="text-xs text-muted-foreground mt-0.5">
              {formatRelativeTime(post.createdAt)}
            </p>
          </div>
        </div>

        {/* 3-dots Menu for permissions */}
        {(canEditPost || canDeletePost) && (
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Tùy chọn bài viết"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>

            <AnimatePresence>
              {showMenu && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setShowMenu(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    className="absolute right-0 top-8 z-30 w-36 bg-popover border border-border rounded-xl shadow-lg py-1 text-xs"
                  >
                    {canEditPost && (
                      <button
                        onClick={() => {
                          setShowMenu(false);
                          setShowEditModal(true);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-foreground hover:bg-muted transition-colors text-left font-medium"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Sửa bài</span>
                      </button>
                    )}
                    {canDeletePost && (
                      <button
                        onClick={handleDeletePost}
                        className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-500/10 transition-colors text-left font-medium"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa bài</span>
                      </button>
                    )}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* 2. Content */}
      <div className="px-4 sm:px-5 pb-3">
        <p className="text-sm sm:text-base leading-relaxed text-foreground whitespace-pre-line select-text">
          {post.content}
        </p>
      </div>

      {/* 3. Image (if attached) */}
      {post.coverImage && (
        <div
          onClick={() => setShowLightbox(true)}
          className="relative max-h-96 w-full bg-black/5 overflow-hidden cursor-pointer group border-y border-border"
        >
          <img
            src={post.coverImage}
            alt={post.title || 'Attached photo'}
            className="w-full max-h-96 object-contain transition-transform duration-300 group-hover:scale-[1.01]"
          />
          <div className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity">
            <Maximize2 className="w-4 h-4" />
          </div>
        </div>
      )}

      {/* 4. Interaction Stats */}
      <div className="px-4 sm:px-5 py-2.5 flex items-center justify-between text-xs text-muted-foreground border-b border-border/60">
        <button
          onClick={() => setShowLikeList(true)}
          className="inline-flex items-center gap-1.5 hover:underline transition-all"
        >
          <div className="flex items-center -space-x-1">
            {topReactions.length > 0 ? (
              topReactions.slice(0, 3).map((r) => (
                <span
                  key={r}
                  className="w-4 h-4 rounded-full bg-card flex items-center justify-center text-xs shadow-xs"
                >
                  {REACTION_CONFIG[r]?.emoji || '❤️'}
                </span>
              ))
            ) : (
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center text-[10px]">
                ❤️
              </span>
            )}
          </div>
          <span className="font-medium">
            {likeCount > 0 ? `${likeCount} người đã bày tỏ cảm xúc` : '0 lượt thích'}
          </span>
        </button>

        <button
          onClick={() => setShowComments(!showComments)}
          className="hover:underline font-medium"
        >
          {post.commentCount > 0 ? `${post.commentCount} bình luận` : 'Chưa có bình luận'}
        </button>
      </div>

      {/* 5. Action Buttons (Reactions popup + Comment) */}
      <div className="px-4 sm:px-5 py-1.5 grid grid-cols-2 gap-2 relative">
        {/* Floating Reaction Bar (Facebook Style) */}
        <div
          className="relative"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <AnimatePresence>
            {showReactionPopup && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.85 }}
                transition={{ duration: 0.15 }}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                className="absolute left-0 bottom-full mb-1 z-40 pb-2 pointer-events-auto"
              >
                <div className="bg-card/95 backdrop-blur-md border border-border shadow-xl rounded-full px-2.5 py-1.5 flex items-center gap-2">
                  {(
                    Object.keys(REACTION_CONFIG) as ReactionType[]
                  ).map((key) => {
                    const meta = REACTION_CONFIG[key];
                    return (
                      <motion.button
                        key={key}
                        type="button"
                        whileHover={{ scale: 1.45, y: -4 }}
                        whileTap={{ scale: 1.1 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectReaction(key);
                        }}
                        className="text-2xl p-1 transition-transform relative group/emoji"
                        title={meta.label}
                      >
                        <span>{meta.emoji}</span>
                        <span className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-black/80 text-white text-[10px] font-semibold opacity-0 group-hover/emoji:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                          {meta.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={handleMainButtonClick}
            disabled={likeBusy}
            className={`w-full py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold transition-all ${
              currentReactionMeta
                ? `${currentReactionMeta.textColor} ${currentReactionMeta.bgColor}`
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {currentReactionMeta ? (
              <motion.span
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 0.2 }}
                className="text-base"
              >
                {currentReactionMeta.emoji}
              </motion.span>
            ) : (
              <Heart className="w-4 h-4" />
            )}
            <span>{currentReactionMeta ? currentReactionMeta.label : 'Thích'}</span>
          </button>
        </div>

        <button
          onClick={() => setShowComments(!showComments)}
          className="py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Bình luận</span>
        </button>
      </div>

      {/* 6. Comments Section */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-border bg-muted/20 px-4 sm:px-5 py-4 space-y-4"
          >
            {/* Comment Composer */}
            <form onSubmit={handleAddComment} className="flex items-start gap-2.5">
              {currentUser?.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.fullName || 'User'}
                  className="w-8 h-8 rounded-full object-cover border border-border shrink-0 mt-0.5"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-bold flex items-center justify-center text-xs shrink-0 mt-0.5 shadow-xs">
                  {myInitial}
                </div>
              )}

              <div className="flex-1 relative">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Viết bình luận của bạn…"
                  className="w-full bg-card border border-border rounded-full pl-4 pr-10 py-2 text-xs sm:text-sm placeholder:text-muted-foreground outline-none focus:border-primary transition-colors text-foreground"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim() || commentLoading}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-primary hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                >
                  {commentLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
            </form>

            {/* Comments List */}
            {post.comments && post.comments.length > 0 ? (
              <div className="space-y-4 pt-2">
                {post.comments.map((comment) => {
                  const isCommentAuthor = Boolean(
                    currentUserId && comment.author?.userId === currentUserId,
                  );
                  const canDeleteComment = isCommentAuthor || isAdminOrOwner;
                  const cRoleBadge = getRoleBadge(comment.author?.role);
                  const cGenBadge = getGenerationBadge(comment.author?.generation);
                  const cInitial = comment.author?.displayName?.[0]?.toUpperCase() || 'U';

                  return (
                    <div key={comment.id} className="flex items-start gap-2.5 group/comment">
                      {comment.author?.avatar ? (
                        <img
                          src={comment.author.avatar}
                          alt={comment.author.displayName}
                          className="w-8 h-8 rounded-full object-cover border border-border shrink-0 mt-0.5"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-xs shrink-0 mt-0.5 shadow-inner">
                          {cInitial}
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        {/* Comment Bubble */}
                        <div className="bg-card border border-border/80 rounded-2xl px-3.5 py-2.5 shadow-2xs inline-block max-w-full">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-xs text-foreground">
                              {comment.author?.displayName || 'Thành viên'}
                            </span>
                            <span
                              className={`text-[9px] font-medium px-1.5 py-0.2 rounded-full border ${cRoleBadge.bg} ${cRoleBadge.color}`}
                            >
                              {cRoleBadge.text}
                            </span>
                            {cGenBadge && (
                              <span className="text-[9px] font-medium px-1.5 py-0.2 rounded-full bg-primary/10 text-primary border border-primary/20">
                                {cGenBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-foreground mt-1 whitespace-pre-line break-words">
                            {comment.content}
                          </p>
                        </div>

                        {/* Comment Actions (Time, Reply, Delete) */}
                        <div className="flex items-center gap-3 px-2 mt-1 text-[11px] text-muted-foreground">
                          <span>{formatRelativeTime(comment.createdAt)}</span>
                          <button
                            type="button"
                            onClick={() => handleStartReply(comment.id, comment.author?.displayName)}
                            className="font-semibold hover:underline text-foreground/80 hover:text-foreground"
                          >
                            Trả lời
                          </button>
                          {canDeleteComment && (
                            <button
                              onClick={() => handleDeleteComment(comment.id)}
                              disabled={deletingCommentId === comment.id}
                              className="text-rose-500 hover:underline inline-flex items-center gap-1 font-medium opacity-80 hover:opacity-100"
                            >
                              {deletingCommentId === comment.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <span>Xóa</span>
                              )}
                            </button>
                          )}
                        </div>

                        {/* Replies list & inline composer */}
                        {((comment.replies && comment.replies.length > 0) || activeReplyRootId === comment.id) && (
                          <div className="border-l-2 border-border/70 pl-3 sm:pl-4 mt-2.5 space-y-2.5">
                            {comment.replies?.map((reply) => {
                              const isReplyAuthor = Boolean(
                                currentUserId && reply.author?.userId === currentUserId,
                              );
                              const canDeleteReply = isReplyAuthor || isAdminOrOwner;
                              const rRoleBadge = getRoleBadge(reply.author?.role);
                              const rGenBadge = getGenerationBadge(reply.author?.generation);
                              const rInitial = reply.author?.displayName?.[0]?.toUpperCase() || 'U';

                              return (
                                <div key={reply.id} className="flex items-start gap-2 group/reply">
                                  {reply.author?.avatar ? (
                                    <img
                                      src={reply.author.avatar}
                                      alt={reply.author.displayName}
                                      className="w-7 h-7 rounded-full object-cover border border-border shrink-0 mt-0.5"
                                    />
                                  ) : (
                                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5 shadow-inner">
                                      {rInitial}
                                    </div>
                                  )}

                                  <div className="flex-1 min-w-0">
                                    <div className="bg-card border border-border/80 rounded-2xl px-3 py-2 shadow-2xs inline-block max-w-full">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-semibold text-xs text-foreground">
                                          {reply.author?.displayName || 'Thành viên'}
                                        </span>
                                        <span
                                          className={`text-[9px] font-medium px-1.5 py-0.2 rounded-full border ${rRoleBadge.bg} ${rRoleBadge.color}`}
                                        >
                                          {rRoleBadge.text}
                                        </span>
                                        {rGenBadge && (
                                          <span className="text-[9px] font-medium px-1.5 py-0.2 rounded-full bg-primary/10 text-primary border border-primary/20">
                                            {rGenBadge}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-foreground mt-0.5 whitespace-pre-line break-words">
                                        {reply.content}
                                      </p>
                                    </div>

                                    <div className="flex items-center gap-3 px-2 mt-0.5 text-[11px] text-muted-foreground">
                                      <span>{formatRelativeTime(reply.createdAt)}</span>
                                      <button
                                        type="button"
                                        onClick={() => handleStartReply(comment.id, reply.author?.displayName)}
                                        className="font-semibold hover:underline text-foreground/80 hover:text-foreground"
                                      >
                                        Trả lời
                                      </button>
                                      {canDeleteReply && (
                                        <button
                                          onClick={() => handleDeleteComment(reply.id, comment.id)}
                                          disabled={deletingCommentId === reply.id}
                                          className="text-rose-500 hover:underline inline-flex items-center gap-1 font-medium opacity-80 hover:opacity-100"
                                        >
                                          {deletingCommentId === reply.id ? (
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                          ) : (
                                            <span>Xóa</span>
                                          )}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}

                            {/* Inline Reply Composer for this thread */}
                            {activeReplyRootId === comment.id && (
                              <form
                                onSubmit={(e) => handleAddReply(e, comment.id)}
                                className="flex items-start gap-2 pt-1"
                              >
                                {currentUser?.avatar ? (
                                  <img
                                    src={currentUser.avatar}
                                    alt={currentUser.fullName || 'User'}
                                    className="w-7 h-7 rounded-full object-cover border border-border shrink-0 mt-0.5"
                                  />
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5 shadow-xs">
                                    {myInitial}
                                  </div>
                                )}

                                <div className="flex-1 min-w-0">
                                  <div className="relative">
                                    <input
                                      ref={replyInputRef}
                                      type="text"
                                      value={replyText}
                                      onChange={(e) => setReplyText(e.target.value)}
                                      placeholder={
                                        replyTargetName
                                          ? `Trả lời @${replyTargetName}…`
                                          : 'Viết câu trả lời…'
                                      }
                                      className="w-full bg-card border border-border rounded-full pl-3.5 pr-9 py-1.5 text-xs placeholder:text-muted-foreground outline-none focus:border-primary transition-colors text-foreground"
                                      onKeyDown={(e) => {
                                        if (e.key === 'Escape') {
                                          handleCancelReply();
                                        }
                                      }}
                                    />
                                    <button
                                      type="submit"
                                      disabled={!replyText.trim() || replyLoading}
                                      className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded-full text-primary hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                                    >
                                      {replyLoading ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Send className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                  <div className="flex items-center gap-2 mt-1 px-2 text-[10px] text-muted-foreground">
                                    <span>Nhấn Esc hoặc</span>
                                    <button
                                      type="button"
                                      onClick={handleCancelReply}
                                      className="text-foreground hover:underline font-medium"
                                    >
                                      Hủy
                                    </button>
                                  </div>
                                </div>
                              </form>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-center text-xs text-muted-foreground py-2">
                Hãy là người đầu tiên bình luận bài viết này!
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox for post image */}
      <AnimatePresence>
        {showLightbox && post.coverImage && (
          <div
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowLightbox(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative max-w-4xl max-h-[90vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={post.coverImage}
                alt="Enlarged view"
                className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
              />
              <button
                onClick={() => setShowLightbox(false)}
                className="absolute top-2 right-2 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Likes & Reactions list modal */}
      <NewsLikeListModal
        ftId={ftId}
        newsId={post.id}
        isOpen={showLikeList}
        onClose={() => setShowLikeList(false)}
      />

      {/* Edit post modal */}
      <NewsEditModal
        ftId={ftId}
        post={post}
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onPostUpdated={(updated) => {
          onPostUpdated(updated);
        }}
      />
    </article>
  );
}
