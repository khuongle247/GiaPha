import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Calendar, MapPin, Heart, Users, Star, X, Sparkles, Plus, Edit, Trash2, ChevronRight } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { useAuthStore } from '../services/authStore';
import LunarDatePicker from '../components/LunarDatePicker';
import { convertSolarToLunar, formatLunarDate } from '../utils/lunar';

interface EventItem {
  id: string;
  title: string;
  description?: string;
  eventDate: string;
  location?: string;
  eventType: 'FAMILY_MEETING' | 'MEMORIAL' | 'CELEBRATION' | 'OTHER';
  customType?: string;
}

interface EventFormInput {
  title: string;
  description: string;
  eventDate: string;
  location: string;
  eventType: 'FAMILY_MEETING' | 'MEMORIAL' | 'CELEBRATION' | 'OTHER';
  customType: string;
}

export default function Events() {
  const { user } = useAuthStore();
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);

  const { register, handleSubmit, reset, setValue, control, watch, formState: { errors } } = useForm<EventFormInput>();

  const isAdmin = user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');

  // React Query Fetch Events
  const { data: events = [], isLoading, refetch } = useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const res = await api.get('/events');
      return res.data as EventItem[];
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post('/events', data);
    },
    onSuccess: () => {
      toast.success('Thêm sự kiện thành công!');
      refetch();
      closeFormModal();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể thêm sự kiện.');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return api.put(`/events/${id}`, data);
    },
    onSuccess: () => {
      toast.success('Cập nhật sự kiện thành công!');
      refetch();
      closeFormModal();
      setSelectedEvent(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể cập nhật sự kiện.');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/events/${id}`);
    },
    onSuccess: () => {
      toast.success('Xóa sự kiện thành công!');
      refetch();
      setSelectedEvent(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể xóa sự kiện.');
    },
  });

  const openFormModal = (item?: EventItem) => {
    if (item) {
      setEditingEvent(item);
      setValue('title', item.title);
      setValue('description', item.description || '');
      setValue('location', item.location || '');
      setValue('eventType', item.eventType);
      setValue('customType', item.customType || '');
      setValue('eventDate', item.eventDate ? new Date(item.eventDate).toISOString().split('T')[0] : '');
    } else {
      setEditingEvent(null);
      reset({
        title: '',
        description: '',
        location: '',
        eventType: 'FAMILY_MEETING',
        customType: '',
        eventDate: '',
      });
    }
    setIsFormModalOpen(true);
  };

  const closeFormModal = () => {
    setIsFormModalOpen(false);
    setEditingEvent(null);
  };

  const onSubmit = (data: EventFormInput) => {
    const payload = {
      title: data.title,
      description: data.description || null,
      location: data.location || null,
      eventType: data.eventType,
      customType: data.eventType === 'OTHER' ? data.customType || null : null,
      eventDate: new Date(data.eventDate),
      createdBy: user?.id || 'unknown',
    };

    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa sự kiện này?')) {
      deleteMutation.mutate(id);
    }
  };

  const getEventTypeInfo = (type: string) => {
    const map: Record<string, { label: string; icon: any; color: string; bg: string }> = {
      FAMILY_MEETING: { label: 'Họp mặt', icon: Users, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/30' },
      MEMORIAL: { label: 'Giỗ chạp', icon: Heart, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 border-rose-100 dark:bg-rose-950/20 dark:border-rose-900/30' },
      CELEBRATION: { label: 'Lễ hội', icon: Sparkles, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 border-amber-100 dark:bg-amber-950/20 dark:border-amber-900/30' },
      OTHER: { label: 'Khác', icon: Star, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 border-purple-100 dark:bg-purple-950/20 dark:border-purple-900/30' },
    };
    return map[type] || { label: type, icon: Star, color: 'text-zinc-600', bg: 'bg-zinc-100 dark:bg-zinc-800' };
  };

  const getMonthDay = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.getDate();
  };

  const getMonthName = (dateStr: string) => {
    const d = new Date(dateStr);
    const months = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 
                    'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
    return months[d.getMonth()];
  };

  const getYear = (dateStr: string) => {
    return new Date(dateStr).getFullYear();
  };

  const sortedEvents = [...events].sort((a, b) => 
    new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime()
  );

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-pulse">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="w-48 h-8 bg-zinc-200 dark:bg-zinc-800 rounded-lg" />
            <div className="w-64 h-4 bg-zinc-200 dark:bg-zinc-800 rounded" />
          </div>
        </div>
        {/* Skeletons list */}
        <div className="space-y-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="border border-zinc-200/50 dark:border-zinc-800/50 bg-card rounded-2xl p-6 flex gap-6 items-center">
              <div className="w-14 h-14 bg-zinc-200 dark:bg-zinc-800 rounded-2xl" />
              <div className="flex-1 space-y-3">
                <div className="w-1/3 h-5 bg-zinc-200 dark:bg-zinc-800 rounded" />
                <div className="w-1/2 h-4 bg-zinc-200 dark:bg-zinc-800 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 bg-background text-foreground transition-colors duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fadeInDown">
        <div className="text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold mb-4">
            <Calendar className="w-3.5 h-3.5" />
            Lịch Sự Kiện Dòng Họ
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif">
            Sự Kiện & Lễ Giỗ
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Các ngày quan trọng, họp họ và dịp cúng kiếng giỗ chạp trong dòng họ
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => openFormModal()}
            className="btn-modern-primary inline-flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Thêm Sự Kiện
          </button>
        )}
      </div>

      {/* Events Timeline */}
      {sortedEvents.length > 0 ? (
        <div className="relative text-left">
          {/* Vertical timeline line */}
          <div className="absolute left-7 top-4 bottom-4 w-[1px] bg-zinc-300 dark:bg-zinc-800" />

          <div className="space-y-8">
            {sortedEvents.map((event, index) => {
              const typeInfo = getEventTypeInfo(event.eventType);
              const TypeIcon = typeInfo.icon;

              return (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.4) }}
                  className="relative pl-16 group cursor-pointer"
                  onClick={() => setSelectedEvent(event)}
                >
                  {/* Timeline icon dot */}
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 -translate-x-1/2 flex items-center justify-center">
                    <div className={`w-8 h-8 rounded-xl border ${typeInfo.bg} ${typeInfo.color} flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200 z-10 bg-card`}>
                      <TypeIcon className="w-4 h-4" />
                    </div>
                  </div>

                  {/* Main Event Card */}
                  <div className="premium-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
                    <div className="space-y-2">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${typeInfo.bg} ${typeInfo.color}`}>
                        <TypeIcon className="w-3 h-3" />
                        {event.eventType === 'OTHER' && event.customType ? event.customType : typeInfo.label}
                      </span>
                      <h3 className="text-base font-bold text-zinc-900 dark:text-white group-hover:text-primary transition-colors">
                        {event.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          {getMonthDay(event.eventDate)} {getMonthName(event.eventDate)}, {getYear(event.eventDate)}
                          <span className="text-[11px] font-medium text-rose-500 dark:text-rose-400">
                            (Âm: {formatLunarDate(convertSolarToLunar(new Date(event.eventDate)))})
                          </span>
                        </span>
                        {event.location && (
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5" />
                            {event.location}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>Chi tiết</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="text-center py-20 animate-fadeInUp max-w-sm mx-auto">
          <Calendar className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-700 mb-4" />
          <h3 className="text-lg font-bold">Chưa có sự kiện nào</h3>
          <p className="text-xs text-muted-foreground mt-1">Các sự kiện và lịch cúng tế dòng họ sẽ được hiển thị tại đây</p>
        </div>
      )}

      {/* Event Detail Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="modal-overlay animate-fadeIn" onClick={() => setSelectedEvent(null)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="modal-content animate-scaleIn max-w-md relative text-left" 
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedEvent(null)}
                className="absolute top-4 right-4 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-650 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Admin control panel in detail */}
              {isAdmin && (
                <div className="absolute top-4 left-4 flex gap-1.5">
                  <button
                    onClick={() => openFormModal(selectedEvent)}
                    className="p-2 bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 rounded-xl hover:bg-blue-100 transition-colors"
                    title="Sửa sự kiện"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(selectedEvent.id)}
                    className="p-2 bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 rounded-xl hover:bg-red-100 transition-colors"
                    title="Xóa sự kiện"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="text-center mb-6 mt-6">
                <div className={`w-16 h-16 rounded-2xl ${getEventTypeInfo(selectedEvent.eventType).bg} flex items-center justify-center mx-auto mb-4 border`}>
                  {(() => {
                    const Icon = getEventTypeInfo(selectedEvent.eventType).icon;
                    return <Icon className={`w-8 h-8 ${getEventTypeInfo(selectedEvent.eventType).color}`} />;
                  })()}
                </div>
                <h2 className="text-xl font-bold font-serif">
                  {selectedEvent.title}
                </h2>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border mt-2.5 ${getEventTypeInfo(selectedEvent.eventType).bg} ${getEventTypeInfo(selectedEvent.eventType).color}`}>
                  {selectedEvent.eventType === 'OTHER' && selectedEvent.customType ? selectedEvent.customType : getEventTypeInfo(selectedEvent.eventType).label}
                </span>
              </div>

              <div className="space-y-3.5">
                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                  <Calendar className="w-4 h-4 text-primary" />
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Thời gian tổ chức</p>
                    <p className="text-sm font-semibold">
                      {new Date(selectedEvent.eventDate).toLocaleDateString('vi-VN', {
                        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                      })}
                      <span className="block text-xs font-normal text-rose-500 dark:text-rose-400 mt-0.5">
                        Âm lịch: {formatLunarDate(convertSolarToLunar(new Date(selectedEvent.eventDate)))}
                      </span>
                    </p>
                  </div>
                </div>

                {selectedEvent.location && (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                    <MapPin className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Địa điểm</p>
                      <p className="text-sm font-semibold">{selectedEvent.location}</p>
                    </div>
                  </div>
                )}

                {selectedEvent.description && (
                  <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900 leading-relaxed text-sm">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1">Mô tả sự kiện</p>
                    <p className="text-xs text-zinc-700 dark:text-zinc-300">{selectedEvent.description}</p>
                  </div>
                )}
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
              className="modal-content animate-scaleIn max-w-lg text-left" 
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={closeFormModal}
                className="absolute top-4 right-4 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-650 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <h2 className="text-2xl font-bold font-serif mb-6">
                {editingEvent ? 'Cập Nhật Sự Kiện' : 'Thêm Sự Kiện Mới'}
              </h2>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Tên sự kiện</label>
                  <input
                    type="text"
                    {...register('title', { required: 'Vui lòng nhập tên sự kiện' })}
                    className="input-modern"
                    placeholder="Lễ giỗ Cụ Tổ, Họp họ..."
                  />
                  {errors.title && <p className="text-red-500 text-[10px] mt-1">{errors.title.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Phân loại</label>
                    <select {...register('eventType')} className="input-modern">
                      <option value="FAMILY_MEETING">Họp mặt</option>
                      <option value="MEMORIAL">Giỗ chạp</option>
                      <option value="CELEBRATION">Lễ hội</option>
                      <option value="OTHER">Khác (tự nhập...)</option>
                    </select>
                  </div>
                  <Controller
                    control={control}
                    name="eventDate"
                    rules={{ required: 'Vui lòng chọn ngày tổ chức' }}
                    render={({ field: { value, onChange } }) => (
                      <LunarDatePicker
                        value={value}
                        onChange={onChange}
                        label="Thời gian tổ chức"
                        error={errors.eventDate?.message}
                      />
                    )}
                  />
                </div>

                {watch('eventType') === 'OTHER' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Tên phân loại tự nhập</label>
                    <input
                      type="text"
                      {...register('customType', { required: 'Vui lòng nhập phân loại riêng' })}
                      className="input-modern"
                      placeholder="Mừng thọ, Khánh thành, Chuyển mộ..."
                    />
                    {errors.customType && <p className="text-red-500 text-[10px] mt-1">{errors.customType.message}</p>}
                  </motion.div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Địa điểm</label>
                  <input
                    type="text"
                    {...register('location', { required: 'Vui lòng nhập địa điểm' })}
                    className="input-modern"
                    placeholder="Nhà thờ họ, Bến Tre..."
                  />
                  {errors.location && <p className="text-red-500 text-[10px] mt-1">{errors.location.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Mô tả sự kiện</label>
                  <textarea
                    rows={4}
                    {...register('description')}
                    className="input-modern resize-none"
                    placeholder="Nội dung, chương trình sự kiện..."
                  />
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
                    {editingEvent ? 'Cập Nhật' : 'Thêm Mới'}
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