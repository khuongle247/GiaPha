import React, { useState, useRef, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { X, Image, Loader2, Edit3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { NewsPostItem } from './types';

interface NewsEditModalProps {
  ftId: string;
  post: NewsPostItem | null;
  isOpen: boolean;
  onClose: () => void;
  onPostUpdated: (updatedPost: NewsPostItem) => void;
}

export default function NewsEditModal({
  ftId,
  post,
  isOpen,
  onClose,
  onPostUpdated,
}: NewsEditModalProps) {
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (post) {
      setContent(post.content || '');
      setCoverImage(post.coverImage || '');
    }
  }, [post]);

  if (!isOpen || !post) return null;

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ảnh tối đa 2MB');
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
      toast.error('Nội dung không được để trống');
      return;
    }

    setLoading(true);
    try {
      const res = await api.put(`/family-trees/${ftId}/news/${post.id}`, {
        content: trimmed,
        coverImage: coverImage || null,
      });

      toast.success('Đã cập nhật bài viết!');
      onPostUpdated({
        ...post,
        content: res.data.content,
        coverImage: res.data.coverImage,
        updatedAt: res.data.updatedAt,
      });
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật bài viết.');
    } finally {
      setLoading(false);
    }
  };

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
          className="bg-card border border-border w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <div className="flex items-center gap-2 text-foreground font-bold text-base">
              <Edit3 className="w-4 h-4 text-emerald-600" />
              <span>Chỉnh sửa bài viết</span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Chỉnh sửa nội dung bài viết…"
              rows={5}
              autoFocus
              className="w-full bg-muted/40 border border-border rounded-xl p-3 text-sm placeholder:text-muted-foreground outline-none focus:border-primary transition-colors text-foreground resize-none"
            />

            {coverImage && (
              <div className="relative rounded-xl overflow-hidden border border-border max-h-60 bg-black/5 flex items-center justify-center">
                <img
                  src={coverImage}
                  alt="Edit preview"
                  className="max-h-60 w-full object-contain rounded-xl"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors shadow-lg"
                  title="Gỡ ảnh"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div>
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={onPickImage}
                  className="hidden"
                  id="edit-post-image-input"
                />
                <label
                  htmlFor="edit-post-image-input"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
                >
                  <Image className="w-4 h-4 text-emerald-600" />
                  <span>{coverImage ? 'Đổi ảnh' : 'Thêm ảnh'}</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading || (!content.trim() && !coverImage)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-sm"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu…</span>
                    </>
                  ) : (
                    <span>Lưu thay đổi</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
