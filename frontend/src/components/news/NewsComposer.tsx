import React, { useState, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { Image, X, Send, Sparkles, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { NewsPostItem } from './types';

interface NewsComposerProps {
  ftId: string;
  currentUser: any;
  onPostCreated: (post: NewsPostItem) => void;
}

export default function NewsComposer({ ftId, currentUser, onPostCreated }: NewsComposerProps) {
  const [expanded, setExpanded] = useState(false);
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ảnh tải lên tối đa 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setCoverImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setCoverImage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed && !coverImage) {
      toast.error('Vui lòng nhập nội dung chia sẻ hoặc tải ảnh');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post(`/family-trees/${ftId}/news`, {
        content: trimmed || 'Chia sẻ hình ảnh với dòng họ',
        coverImage: coverImage || null,
        published: true,
      });

      toast.success('Đã đăng bài lên bảng tin dòng họ!');
      setContent('');
      setCoverImage('');
      setExpanded(false);
      onPostCreated(res.data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể đăng bài viết. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const userInitial = currentUser?.fullName?.[0]?.toUpperCase() || 'U';

  return (
    <div className="bg-card border rounded-2xl p-4 shadow-sm transition-all hover:border-primary/30 mb-6">
      <div className="flex items-start gap-3">
        {currentUser?.avatar ? (
          <img
            src={currentUser.avatar}
            alt={currentUser.fullName || 'User'}
            className="w-10 h-10 rounded-full object-cover border border-border shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-white font-bold flex items-center justify-center border border-emerald-400 shrink-0 text-sm shadow-inner">
            {userInitial}
          </div>
        )}

        <div className="flex-1 min-w-0">
          {!expanded ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="w-full text-left px-4 py-2.5 rounded-full bg-muted/60 hover:bg-muted text-muted-foreground text-sm border border-transparent hover:border-border transition-all flex items-center justify-between"
            >
              <span>Bạn đang nghĩ gì về dòng họ hôm nay? Chia sẻ kỷ niệm hoặc thông báo...</span>
              <Sparkles className="w-4 h-4 text-amber-500 opacity-80" />
            </button>
          ) : (
            <motion.form
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              onSubmit={handleSubmit}
              className="space-y-3"
            >
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Bạn đang nghĩ gì về ngày hôm nay? Chia sẻ tin vui, kỷ niệm, họp mặt hay lời chúc..."
                rows={4}
                autoFocus
                className="w-full bg-transparent resize-none text-sm placeholder:text-muted-foreground outline-none border-0 focus:ring-0 text-foreground"
              />

              <AnimatePresence>
                {coverImage && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="relative rounded-xl overflow-hidden border border-border max-h-72 bg-black/5 flex items-center justify-center"
                  >
                    <img
                      src={coverImage}
                      alt="Preview"
                      className="max-h-72 w-full object-contain rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors shadow-lg"
                      title="Gỡ ảnh"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={onPickImage}
                    className="hidden"
                    id="post-image-input"
                  />
                  <label
                    htmlFor="post-image-input"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 cursor-pointer transition-colors"
                  >
                    <Image className="w-4 h-4 text-emerald-600" />
                    <span>{coverImage ? 'Đổi ảnh' : 'Thêm ảnh'}</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setExpanded(false);
                      setContent('');
                      handleRemoveImage();
                    }}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={loading || (!content.trim() && !coverImage)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-sm"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Đang đăng…</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Đăng lên dòng họ</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </div>
      </div>
    </div>
  );
}
