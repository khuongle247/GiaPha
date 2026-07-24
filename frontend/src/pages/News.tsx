import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Newspaper, Calendar, Share2, ChevronRight, Heart, BookOpen, X, Plus, Edit, Trash2, Camera } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { useAuthStore } from '../services/authStore';

interface NewsItem {
  id: string;
  title: string;
  content: string;
  publishedAt: string;
  coverImage?: string;
  published?: boolean;
}

interface NewsFormInput {
  title: string;
  content: string;
}

export default function News() {
  const { user } = useAuthStore();
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<NewsItem | null>(null);
  const [coverImage, setCoverImage] = useState<string>('');

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<NewsFormInput>();

  const isAdmin = user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');

  // React Query Fetch News
  const { data: news = [], isLoading, refetch } = useQuery({
    queryKey: ['news'],
    queryFn: async () => {
      const url = isAdmin ? '/news/admin/all' : '/news';
      const res = await api.get(url);
      return res.data as NewsItem[];
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post('/news', data);
    },
    onSuccess: () => {
      toast.success('Đăng bài viết thành công!');
      refetch();
      closeFormModal();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể đăng bài viết.');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return api.put(`/news/${id}`, data);
    },
    onSuccess: () => {
      toast.success('Cập nhật bài viết thành công!');
      refetch();
      closeFormModal();
      setSelectedNews(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể cập nhật bài viết.');
    },
  });

  // Publish mutation
  const publishMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.post(`/news/${id}/publish`);
    },
    onSuccess: () => {
      toast.success('Đã xuất bản bài viết!');
      refetch();
      setSelectedNews(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể xuất bản bài viết.');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/news/${id}`);
    },
    onSuccess: () => {
      toast.success('Xóa bài viết thành công!');
      refetch();
      setSelectedNews(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể xóa bài viết.');
    },
  });

  const openFormModal = (item?: NewsItem) => {
    if (item) {
      setEditingNews(item);
      setValue('title', item.title);
      setValue('content', item.content);
      setCoverImage(item.coverImage || '');
    } else {
      setEditingNews(null);
      reset({ title: '', content: '' });
      setCoverImage('');
    }
    setIsFormModalOpen(true);
  };

  const closeFormModal = () => {
    setIsFormModalOpen(false);
    setEditingNews(null);
  };

  const onSubmit = (data: NewsFormInput) => {
    const payload = {
      title: data.title,
      content: data.content,
      published: true, // Default to true when created by form for simplicity
      publishedAt: new Date(),
      coverImage: coverImage || null,
    };

    if (editingNews) {
      updateMutation.mutate({ id: editingNews.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa bài viết này?')) {
      deleteMutation.mutate(id);
    }
  };

  const getMonthDay = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.getDate();
  };

  const getMonthName = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const months = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'];
    return months[d.getMonth()];
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-pulse">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="w-48 h-8 bg-zinc-200 dark:bg-zinc-800 rounded-lg" />
            <div className="w-64 h-4 bg-zinc-200 dark:bg-zinc-800 rounded" />
          </div>
        </div>
        {/* Grid skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border border-zinc-200/50 dark:border-zinc-800/50 bg-card rounded-2xl overflow-hidden shadow-sm space-y-4">
              <div className="h-40 bg-zinc-200 dark:bg-zinc-800" />
              <div className="p-6 space-y-3">
                <div className="w-full h-6 bg-zinc-200 dark:bg-zinc-800 rounded" />
                <div className="w-3/4 h-6 bg-zinc-200 dark:bg-zinc-800 rounded" />
                <div className="w-1/2 h-4 bg-zinc-200 dark:bg-zinc-800 rounded pt-4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 bg-background text-foreground transition-colors duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fadeInDown">
        <div className="text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold mb-4">
            <BookOpen className="w-3.5 h-3.5" />
            Tin Tức Dòng Họ
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif">
            Tin Tức & Thông Báo
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Cập nhật những thông tin và câu chuyện mới nhất về gia tộc
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => openFormModal()}
            className="btn-modern-primary inline-flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Viết Tin Tức
          </button>
        )}
      </div>

      {/* News Grid */}
      {news.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {news.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.4) }}
              className="premium-card overflow-hidden cursor-pointer relative group flex flex-col justify-between !p-0"
              onClick={() => setSelectedNews(item)}
            >
              <div>
                {/* Draft badge for Admin */}
                {isAdmin && !item.published && (
                  <span className="absolute top-4 right-4 z-10 px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-50 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400 border border-amber-200 dark:border-amber-900/30">
                    Nháp
                  </span>
                )}

                {/* Gradient header with date badge */}
                <div className="relative h-40 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950 dark:from-zinc-950 dark:to-zinc-900 overflow-hidden border-b border-zinc-200 dark:border-zinc-800 bg-pattern-wave">
                  {item.coverImage ? (
                    <img src={item.coverImage} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
                  )}
                  <div className="absolute top-4 left-4 w-12 h-12 rounded-xl bg-card/90 dark:bg-zinc-900/90 shadow-sm flex flex-col items-center justify-center border border-zinc-200 dark:border-zinc-800 z-10 group-hover:scale-105 transition-transform duration-200">
                    <span className="text-primary font-bold text-base leading-tight">
                      {item.publishedAt ? getMonthDay(item.publishedAt) : 'N'}
                    </span>
                    <span className="text-muted-foreground text-[9px] font-semibold uppercase tracking-wider">
                      {item.publishedAt ? getMonthName(item.publishedAt) : 'Draft'}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white group-hover:text-primary transition-colors line-clamp-2">
                    {item.title}
                  </h3>
                  
                  <p className="mt-3 text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {item.content}
                  </p>
                </div>
              </div>

              {/* Card Footer */}
              <div className="p-6 pt-4 border-t border-zinc-100 dark:border-zinc-900/60 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-semibold">
                  <Calendar className="w-3.5 h-3.5" />
                  {item.publishedAt ? new Date(item.publishedAt).toLocaleDateString('vi-VN') : 'Chưa xuất bản'}
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); setSelectedNews(item); }}
                  className="flex items-center gap-1 text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-all duration-200"
                >
                  Đọc thêm <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 animate-fadeInUp max-w-sm mx-auto">
          <Newspaper className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-700 mb-4" />
          <h3 className="text-lg font-bold">Chưa có tin tức</h3>
          <p className="text-xs text-muted-foreground mt-1">Các thông báo mới của dòng họ sẽ xuất hiện tại đây</p>
        </div>
      )}

      {/* News Detail Modal */}
      <AnimatePresence>
        {selectedNews && (
          <div className="modal-overlay animate-fadeIn" onClick={() => setSelectedNews(null)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="modal-content animate-scaleIn max-w-2xl relative text-left" 
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedNews(null)}
                className="absolute top-4 right-4 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-650 transition-colors z-10"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Admin control panel in detail */}
              {isAdmin && (
                <div className="absolute top-4 left-4 flex gap-1.5 z-10">
                  <button
                    onClick={() => openFormModal(selectedNews)}
                    className="p-2 bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 rounded-xl hover:bg-blue-100 transition-colors"
                    title="Sửa bài"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  {!selectedNews.published && (
                    <button
                      onClick={() => publishMutation.mutate(selectedNews.id)}
                      className="px-2.5 py-1.5 bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-400 text-[10px] font-bold rounded-xl hover:bg-green-100 transition-colors border border-green-100 dark:border-green-900/30"
                      title="Xuất bản"
                    >
                      Xuất bản
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(selectedNews.id)}
                    className="p-2 bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 rounded-xl hover:bg-red-100 transition-colors"
                    title="Xóa bài"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Modal header */}
              <div className="relative h-44 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950 rounded-t-2xl -m-6 mb-6 overflow-hidden border-b border-zinc-200 dark:border-zinc-800 bg-pattern-wave">
                {selectedNews.coverImage ? (
                  <img src={selectedNews.coverImage} alt={selectedNews.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />
                <div className="absolute bottom-6 left-6 right-6 z-10">
                  <h2 className="text-xl sm:text-2xl font-bold font-serif text-white">{selectedNews.title}</h2>
                  <div className="flex items-center gap-2 mt-3 text-white/60 text-xs font-semibold">
                    <Calendar className="w-3.5 h-3.5" />
                    {selectedNews.publishedAt ? new Date(selectedNews.publishedAt).toLocaleDateString('vi-VN', {
                      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                    }) : 'Bản nháp'}
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="space-y-6 pt-4">
                <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line text-sm">
                  {selectedNews.content}
                </p>
                
                <div className="flex items-center gap-2 pt-5 border-t border-zinc-200 dark:border-zinc-800">
                  <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors text-xs font-semibold shadow-inner border">
                    <Heart className="w-3.5 h-3.5 text-red-500" />
                    Thích
                  </button>
                  <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors text-xs font-semibold shadow-inner border">
                    <Share2 className="w-3.5 h-3.5 text-blue-500" />
                    Chia sẻ
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit Form Modal */}
      <AnimatePresence>
        {isFormModalOpen && (
          <div className="modal-overlay animate-fadeIn" onClick={closeFormModal}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="modal-content animate-scaleIn max-w-xl text-left" 
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={closeFormModal}
                className="absolute top-4 right-4 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-650 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <h2 className="text-2xl font-bold font-serif mb-6">
                {editingNews ? 'Cập Nhật Bài Viết' : 'Viết Tin Tức Mới'}
              </h2>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Tiêu đề bài viết</label>
                  <input
                    type="text"
                    {...register('title', { required: 'Vui lòng nhập tiêu đề bài viết' })}
                    className="input-modern"
                    placeholder="Họp mặt gia đình thường niên..."
                  />
                  {errors.title && <p className="text-red-500 text-[10px] mt-1">{errors.title.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Nội dung chi tiết</label>
                  <textarea
                    rows={6}
                    {...register('content', { required: 'Vui lòng nhập nội dung bài viết' })}
                    className="input-modern resize-none"
                    placeholder="Mô tả chi tiết nội dung sự kiện, thông báo..."
                  />
                  {errors.content && <p className="text-red-500 text-[10px] mt-1">{errors.content.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Ảnh đính kèm / Ảnh bìa</label>
                  <div className="flex items-center gap-4">
                    {coverImage ? (
                      <div className="relative w-full h-40 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-sm bg-zinc-100 dark:bg-zinc-900">
                        <img src={coverImage} alt="Cover" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setCoverImage('')}
                          className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-xl hover:bg-red-650 transition-colors shadow"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-32 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 hover:border-primary/50 cursor-pointer transition-colors bg-zinc-50 dark:bg-zinc-900/50">
                        <Camera className="w-6 h-6 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground mt-2 font-medium">Bấm để tải ảnh lên (Jpeg, Png, Webp)</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setCoverImage(reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={closeFormModal}
                    className="btn-modern-secondary text-xs"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isLoading || updateMutation.isLoading}
                    className="btn-modern-primary text-xs"
                  >
                    {editingNews ? 'Cập Nhật' : 'Đăng Bài'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}