import { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import {
  LikerItem,
  ReactionType,
  REACTION_CONFIG,
  getRoleBadge,
  getGenerationBadge,
} from './types';

interface NewsLikeListModalProps {
  ftId: string;
  newsId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function NewsLikeListModal({
  ftId,
  newsId,
  isOpen,
  onClose,
}: NewsLikeListModalProps) {
  const [likers, setLikers] = useState<LikerItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'ALL' | ReactionType>('ALL');

  useEffect(() => {
    if (!isOpen || !newsId) return;
    setLoading(true);
    api
      .get(`/family-trees/${ftId}/news/${newsId}/likes`)
      .then((res) => {
        setLikers(res.data);
      })
      .catch(() => {
        setLikers([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [ftId, newsId, isOpen]);

  if (!isOpen) return null;

  const reactionCounts: Record<string, number> = {};
  for (const l of likers || []) {
    const t = l.reaction || 'LIKE';
    reactionCounts[t] = (reactionCounts[t] || 0) + 1;
  }

  const distinctReactions = Object.keys(reactionCounts) as ReactionType[];

  const filteredLikers =
    activeFilter === 'ALL'
      ? likers || []
      : (likers || []).filter((l) => (l.reaction || 'LIKE') === activeFilter);

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-card border border-border w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
            <span className="font-bold text-sm text-foreground">
              Người bày tỏ cảm xúc ({likers?.length || 0})
            </span>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Reaction Tabs */}
          {distinctReactions.length > 1 && (
            <div className="flex items-center gap-1.5 px-4 pt-3 pb-1 overflow-x-auto border-b border-border/50 text-xs">
              <button
                type="button"
                onClick={() => setActiveFilter('ALL')}
                className={`px-3 py-1 rounded-full font-semibold transition-all ${
                  activeFilter === 'ALL'
                    ? 'bg-primary text-primary-foreground shadow-2xs'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                Tất cả ({likers?.length || 0})
              </button>
              {distinctReactions.map((key) => {
                const meta = REACTION_CONFIG[key] || REACTION_CONFIG.LIKE;
                const count = reactionCounts[key] || 0;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveFilter(key)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold transition-all ${
                      activeFilter === key
                        ? 'bg-muted text-foreground border border-border shadow-2xs'
                        : 'text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    <span>{meta.emoji}</span>
                    <span>{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Likers List */}
          <div className="p-4 max-h-80 overflow-y-auto space-y-3">
            {loading ? (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-muted-foreground text-xs">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span>Đang tải danh sách…</span>
              </div>
            ) : filteredLikers.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Chưa có cảm xúc nào được bày tỏ.
              </p>
            ) : (
              filteredLikers.map((liker) => {
                const roleBadge = getRoleBadge(liker.role);
                const genBadge = getGenerationBadge(liker.generation);
                const initial = liker.displayName?.[0]?.toUpperCase() || 'U';
                const rType = liker.reaction || 'LIKE';
                const rMeta = REACTION_CONFIG[rType] || REACTION_CONFIG.LIKE;

                return (
                  <div
                    key={liker.userId}
                    className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        {liker.avatar ? (
                          <img
                            src={liker.avatar}
                            alt={liker.displayName}
                            className="w-10 h-10 rounded-full object-cover border border-border"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-xs shadow-inner">
                            {initial}
                          </div>
                        )}
                        <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-card border border-border flex items-center justify-center text-[11px] shadow-2xs">
                          {rMeta.emoji}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {liker.displayName}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${roleBadge.bg} ${roleBadge.color}`}
                          >
                            {roleBadge.text}
                          </span>
                          {genBadge && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                              {genBadge}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="text-sm shrink-0" title={rMeta.label}>
                      {rMeta.emoji}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
