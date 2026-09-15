import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Users,
  Send,
  Loader2,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../services/api';
import { useAuthStore, roleIn } from '../../services/authStore';
import { NewsPostItem } from '../../components/news/types';
import NewsComposer from '../../components/news/NewsComposer';
import NewsPostCard from '../../components/news/NewsPostCard';

export default function FtNews() {
  const { ftId } = useParams<{ ftId: string }>();
  const me = useAuthStore((s) => s.user);
  const role = roleIn(me, ftId!) ?? '';
  const isMember = ['VIEWER', 'EDITOR', 'ADMIN', 'OWNER'].includes(role);
  const canManage = ['ADMIN', 'OWNER'].includes(role);

  const [posts, setPosts] = useState<NewsPostItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFeed = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await api.get(`/family-trees/${ftId}/news`);
      setPosts(res.data);
    } catch {
      setPosts([]);
      toast.error('Không thể tải bảng tin dòng họ.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ftId]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  // Mark news as read for unread badges
  useEffect(() => {
    if (ftId) {
      localStorage.setItem(`giapha_news_read_${ftId}`, new Date().toISOString());
    }
  }, [ftId]);

  const handlePostCreated = (newPost: NewsPostItem) => {
    setPosts((prev) => [newPost, ...(prev || [])]);
  };

  const handlePostUpdated = (updatedPost: NewsPostItem) => {
    setPosts((prev) =>
      (prev || []).map((p) => (p.id === updatedPost.id ? updatedPost : p)),
    );
  };

  const handlePostDeleted = (deletedId: string) => {
    setPosts((prev) => (prev || []).filter((p) => p.id !== deletedId));
  };

  const handlePublishDraft = async (postId: string) => {
    try {
      await api.post(`/family-trees/${ftId}/news/${postId}/publish`);
      toast.success('Đã xuất bản bài viết lên dòng họ!');
      loadFeed(true);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xuất bản bài viết.');
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto text-foreground">
      {/* Header Banner */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold mb-1.5">
            <Users className="w-3.5 h-3.5" />
            <span>Mạng xã hội dòng họ</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif tracking-tight">
            Bảng tin gia đình
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Không gian kết nối, chia sẻ kỷ niệm và thông báo giữa các thế hệ
          </p>
        </div>

        <button
          onClick={() => loadFeed(true)}
          disabled={refreshing}
          className="p-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors shrink-0"
          title="Làm mới bảng tin"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Post Composer (Available to all active members: VIEWER, EDITOR, ADMIN, OWNER) */}
      {isMember && (
        <NewsComposer
          ftId={ftId!}
          currentUser={me}
          onPostCreated={handlePostCreated}
        />
      )}

      {/* Feed Stream */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm">Đang kết nối bảng tin dòng họ…</p>
        </div>
      ) : !posts || posts.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-10 text-center space-y-3 my-6 shadow-2xs">
          <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-2">
            <MessageSquare className="w-7 h-7" />
          </div>
          <h3 className="font-bold text-base text-foreground">
            Chưa có bài viết nào trên bảng tin
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto">
            Hãy là người đầu tiên đăng tải kỷ niệm, hình ảnh họp mặt hoặc gửi lời chúc sức khỏe đến toàn thể bà con dòng họ!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              {/* Draft banner for admins/owners if post is an unplublished draft */}
              {canManage && !post.published && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-t-2xl px-4 py-2 flex items-center justify-between text-xs text-amber-700 dark:text-amber-400 font-semibold mb-[-8px]">
                  <span>BẢN NHÁP (Chỉ Quản trị viên nhìn thấy)</span>
                  <button
                    onClick={() => handlePublishDraft(post.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-zinc-900 font-bold hover:bg-amber-400 transition-colors shadow-2xs"
                  >
                    <Send className="w-3 h-3" />
                    <span>Xuất bản ngay</span>
                  </button>
                </div>
              )}

              <NewsPostCard
                ftId={ftId!}
                post={post}
                currentUser={me}
                userRole={role}
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
              />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}