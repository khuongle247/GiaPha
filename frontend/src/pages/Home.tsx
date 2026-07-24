import { Link } from 'react-router-dom';
import { GitBranch, Users, Newspaper, Calendar, ScrollText, ChevronRight, Heart, Star, Plus, Edit, Trash2, X } from 'lucide-react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import { useAuthStore } from '../services/authStore';
import LunarDatePicker from '../components/LunarDatePicker';
import { convertSolarToLunar, formatLunarDate } from '../utils/lunar';

const features = [
  {
    icon: GitBranch,
    title: 'Cây Gia Phả',
    desc: 'Khám phá phả hệ dòng tộc trực quan, kết nối các đời trong gia đình sinh động.',
    path: '/family-tree',
    color: 'text-blue-500 dark:text-blue-400',
    iconBg: 'bg-blue-50 dark:bg-blue-950/30',
  },
  {
    icon: Users,
    title: 'Thành Viên',
    desc: 'Quản lý thông tin chi tiết, tiểu sử và hình ảnh của từng thành viên gia tộc.',
    path: '/members',
    color: 'text-emerald-500 dark:text-emerald-400',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/30',
  },
  {
    icon: Newspaper,
    title: 'Tin Tức',
    desc: 'Cập nhật tin tức, thông báo, việc trọng đại và các hoạt động của dòng họ.',
    path: '/news',
    color: 'text-amber-500 dark:text-amber-400',
    iconBg: 'bg-amber-50 dark:bg-amber-950/30',
  },
  {
    icon: Calendar,
    title: 'Sự Kiện',
    desc: 'Xem lịch giỗ chạp, họp họ và các ngày kỷ niệm quan trọng của gia tộc.',
    path: '/events',
    color: 'text-rose-500 dark:text-rose-400',
    iconBg: 'bg-rose-50 dark:bg-rose-950/30',
  },
];

export default function Home() {
  const { data: members = [], isLoading: isLoadingMembers } = useQuery({
    queryKey: ['members'],
    queryFn: async () => {
      const res = await api.get('/members');
      return res.data;
    }
  });

  const { data: events = [], isLoading: isLoadingEvents } = useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const res = await api.get('/events');
      return res.data;
    }
  });

  const { user } = useAuthStore();
  const isAdmin = user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');

  // Milestone query
  const { data: milestones = [], refetch: refetchMilestones } = useQuery({
    queryKey: ['milestones'],
    queryFn: async () => {
      const res = await api.get('/milestones');
      return res.data;
    }
  });

  // Modals state for Milestones
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<any>(null);
  const [milestoneDate, setMilestoneDate] = useState('');
  const [milestoneEvent, setMilestoneEvent] = useState('');
  const [milestoneIcon, setMilestoneIcon] = useState('Star');

  // Create Milestone Mutation
  const createMilestoneMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post('/milestones', data);
    },
    onSuccess: () => {
      toast.success('Thêm cột mốc thành công!');
      refetchMilestones();
      setIsMilestoneModalOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể thêm cột mốc.');
    }
  });

  // Update Milestone Mutation
  const updateMilestoneMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return api.put(`/milestones/${id}`, data);
    },
    onSuccess: () => {
      toast.success('Cập nhật cột mốc thành công!');
      refetchMilestones();
      setIsMilestoneModalOpen(false);
      setEditingMilestone(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể cập nhật cột mốc.');
    }
  });

  // Delete Milestone Mutation
  const deleteMilestoneMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/milestones/${id}`);
    },
    onSuccess: () => {
      toast.success('Xóa cột mốc thành công!');
      refetchMilestones();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể xóa cột mốc.');
    }
  });

  const openMilestoneModal = (item?: any) => {
    if (item) {
      setEditingMilestone(item);
      setMilestoneDate(item.date ? new Date(item.date).toISOString().split('T')[0] : '');
      setMilestoneEvent(item.event);
      setMilestoneIcon(item.icon || 'Star');
    } else {
      setEditingMilestone(null);
      setMilestoneDate('');
      setMilestoneEvent('');
      setMilestoneIcon('Star');
    }
    setIsMilestoneModalOpen(true);
  };

  const handleMilestoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneDate || !milestoneEvent) {
      toast.error('Vui lòng điền đầy đủ ngày và sự kiện!');
      return;
    }
    const payload = {
      date: new Date(milestoneDate),
      event: milestoneEvent,
      icon: milestoneIcon,
    };
    if (editingMilestone) {
      updateMilestoneMutation.mutate({ id: editingMilestone.id, data: payload });
    } else {
      createMilestoneMutation.mutate(payload);
    }
  };

  const handleMilestoneDelete = (id: string, event: React.MouseEvent) => {
    event.stopPropagation();
    if (window.confirm('Bạn có chắc chắn muốn xóa cột mốc lịch sử này?')) {
      deleteMilestoneMutation.mutate(id);
    }
  };

  const getMilestoneIcon = (iconName: string) => {
    const map: Record<string, any> = {
      Star: Star,
      Heart: Heart,
      Users: Users,
      Calendar: Calendar,
    };
    return map[iconName] || Star;
  };

  const isLoading = isLoadingMembers || isLoadingEvents;

  // Calculate statistics
  const totalMembers = members.length;
  const generations = members.length > 0 
    ? Math.max(...members.map((m: any) => m.generation || 1)) 
    : 0;
  const branches = members.filter((m: any) => !m.parentId).length;
  const totalEvents = events.length;

  const stats = [
    { icon: Users, value: totalMembers.toString(), label: 'Thành Viên', color: 'from-blue-500 to-indigo-500' },
    { icon: GitBranch, value: generations.toString(), label: 'Thế Hệ', color: 'from-emerald-500 to-teal-500' },
    { icon: Calendar, value: totalEvents.toString(), label: 'Sự Kiện', color: 'from-rose-500 to-pink-500' },
    { icon: Heart, value: branches.toString(), label: 'Chi Họ', color: 'from-amber-500 to-orange-500' },
  ];

  return (
    <div className="space-y-20 pb-20 bg-background text-foreground transition-colors duration-300">
      
      {/* ===== HERO SECTION ===== */}
      <section className="relative overflow-hidden bg-zinc-950 text-white py-24 sm:py-32 border-b border-zinc-900 bg-pattern-wave">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30" />
        
        {/* Abstract blur shapes for SaaS look */}
        <div className="absolute top-1/4 left-1/10 w-72 h-72 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/10 w-96 h-96 bg-brand-mai/5 rounded-full blur-3xl" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs backdrop-blur-md"
          >
            <ScrollText className="w-3.5 h-3.5 text-brand-mai animate-pulse" />
            <span className="text-zinc-350 font-medium">Bảo Tồn Bản Sắc Dòng Tộc Việt</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-5xl md:text-7xl font-bold font-serif leading-tight tracking-tight max-w-4xl mx-auto"
          >
            Kết Nối Nguồn Cội
            <span className="block bg-gradient-to-r from-brand-mai via-brand-river to-primary bg-clip-text text-transparent pb-2">
              Muôn Đời Sau
            </span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-base sm:text-lg text-zinc-450 max-w-2xl mx-auto leading-relaxed"
          >
            Nền tảng số hóa phả hệ thông minh, giúp lưu giữ gia phả, kết nối các thế hệ và sẻ chia thông tin dòng họ một cách khoa học, tinh tế.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            <Link
              to="/family-tree"
              className="btn-modern-primary text-sm px-8 py-3.5 gap-2"
            >
              <GitBranch className="w-4 h-4" />
              Khám Phá Cây Gia Phả
            </Link>
            <Link
              to="/register"
              className="btn-modern-secondary text-sm px-8 py-3.5 text-zinc-300 dark:text-zinc-200 border-zinc-800 bg-transparent hover:bg-white/5"
            >
              Tham Gia Dòng Họ
              <ChevronRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ===== STATS SECTION ===== */}
      <section className="relative -mt-28 z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {isLoading ? (
            // Skeleton loadings
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-card border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl p-6 text-center shadow-sm animate-pulse">
                <div className="w-12 h-12 bg-zinc-200 dark:bg-zinc-800 rounded-2xl mx-auto mb-3" />
                <div className="w-16 h-8 bg-zinc-200 dark:bg-zinc-800 rounded-lg mx-auto mb-2" />
                <div className="w-20 h-4 bg-zinc-200 dark:bg-zinc-800 rounded mx-auto" />
              </div>
            ))
          ) : (
            stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                  className="bg-card text-card-foreground border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl p-6 text-center shadow-[0_4px_15px_-4px_rgba(0,0,0,0.02)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.2)] hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-200 group"
                >
                  <div className={`inline-flex p-3 rounded-2xl bg-gradient-to-br ${stat.color} text-white mb-3 shadow-md group-hover:scale-105 transition-transform duration-200`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="text-3xl font-bold tracking-tight">{stat.value}</div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mt-1.5">{stat.label}</p>
                </motion.div>
              );
            })
          )}
        </div>
      </section>

      {/* ===== FEATURES SECTION ===== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-bold font-serif tracking-wide text-zinc-900 dark:text-white">
            Hệ Thống Phân Hệ
          </h2>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            Quản lý và tương tác toàn diện các danh mục chất lượng phả hệ, được lập trình khoa học.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
              >
                <Link
                  to={feature.path}
                  className="group premium-card block h-full"
                >
                  <div className={`inline-flex p-3 rounded-xl ${feature.iconBg} ${feature.color} mb-4 group-hover:scale-105 transition-transform duration-200`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-2 group-hover:text-primary transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {feature.desc}
                  </p>
                  <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-all duration-200">
                    Chi tiết <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ===== TIMELINE SECTION ===== */}
      <section className="py-8 bg-zinc-50/50 dark:bg-zinc-950/20 border-y border-zinc-100 dark:border-zinc-900/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between mb-16 gap-4">
            <div className="text-center sm:text-left space-y-2">
              <h2 className="text-3xl font-bold font-serif text-zinc-900 dark:text-white">
                Cột Mốc Lịch Sử
              </h2>
              <p className="text-sm text-muted-foreground">
                Các giai đoạn lập nghiệp phát triển nổi bật của gia tộc
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => openMilestoneModal()}
                className="btn-modern-primary inline-flex items-center gap-2 text-xs py-2 px-4 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Thêm Cột Mốc
              </button>
            )}
          </div>

          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-6 md:left-1/2 top-0 bottom-0 w-0.5 bg-zinc-200 dark:bg-zinc-800 -translate-x-1/2" />

            <div className="space-y-12">
              {milestones.map((item: any, index: number) => {
                const MilestoneIcon = getMilestoneIcon(item.icon);
                const isLeft = index % 2 === 0;
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-100px" }}
                    transition={{ duration: 0.5 }}
                    className={`relative flex flex-col md:flex-row items-start md:items-center gap-8 ${
                      isLeft ? 'md:flex-row' : 'md:flex-row-reverse'
                    }`}
                  >
                    {/* Content */}
                    <div className={`w-full md:flex-1 ${isLeft ? 'md:text-right' : 'md:text-left'} pl-12 md:pl-0`}>
                      <div className="bg-card text-card-foreground border border-zinc-200/50 dark:border-zinc-800/50 p-6 rounded-2xl inline-block max-w-sm shadow-sm hover:shadow-md transition-shadow duration-200 relative group">
                        
                        {/* Admin controls floating */}
                        {isAdmin && (
                          <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => openMilestoneModal(item)}
                              className="p-1 bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 rounded-md hover:bg-blue-100 transition-colors"
                              title="Sửa cột mốc"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => handleMilestoneDelete(item.id, e)}
                              className="p-1 bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 rounded-md hover:bg-red-100 transition-colors"
                              title="Xóa cột mốc"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        <div className={`flex flex-col mb-2 ${isLeft ? 'md:items-end' : 'md:items-start'}`}>
                          <span className="text-xl font-bold font-serif text-primary">
                            Năm {item.date ? new Date(item.date).getFullYear() : 'N/A'}
                          </span>
                          {item.date && (
                            <span className="text-[10px] text-muted-foreground font-semibold mt-0.5">
                              {new Date(item.date).toLocaleDateString('vi-VN')}
                              <span className="text-rose-500 font-bold ml-1.5 block sm:inline">
                                (Âm lịch: {formatLunarDate(convertSolarToLunar(new Date(item.date)))})
                              </span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{item.event}</p>
                      </div>
                    </div>

                    {/* Timeline dot */}
                    <div className="absolute left-6 md:left-1/2 flex-shrink-0 -translate-x-1/2">
                      <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shadow-sm z-10 relative">
                        <MilestoneIcon className="w-4 h-4 text-primary" />
                      </div>
                    </div>

                    {/* Spacer for desktop */}
                    <div className="hidden md:block flex-1" />
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Milestone Modal Form */}
        <AnimatePresence>
          {isMilestoneModalOpen && (
            <div className="modal-overlay animate-fadeIn" onClick={() => setIsMilestoneModalOpen(false)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="modal-content animate-scaleIn max-w-md text-left"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => setIsMilestoneModalOpen(false)}
                  className="absolute top-4 right-4 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-650 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>

                <h2 className="text-xl font-bold font-serif mb-6">
                  {editingMilestone ? 'Cập Nhật Cột Mốc' : 'Thêm Cột Mốc Mới'}
                </h2>

                <form onSubmit={handleMilestoneSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Ngày mốc lịch sử</label>
                    <LunarDatePicker
                      value={milestoneDate}
                      onChange={(dateStr) => setMilestoneDate(dateStr)}
                      label="Chọn ngày mốc lịch sử"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1">Sự kiện chính</label>
                    <textarea
                      rows={4}
                      className="input-modern"
                      placeholder="Mô tả tóm tắt sự kiện lịch sử nổi bật..."
                      value={milestoneEvent}
                      onChange={(e) => setMilestoneEvent(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1">Icon đại diện</label>
                    <select
                      className="input-modern"
                      value={milestoneIcon}
                      onChange={(e) => setMilestoneIcon(e.target.value)}
                    >
                      <option value="Star">Hình Ngôi Sao (Mốc lớn)</option>
                      <option value="Heart">Hình Trái Tim (Ý nghĩa)</option>
                      <option value="Users">Hình Nhóm Người (Thế hệ)</option>
                      <option value="Calendar">Hình Lịch Ngày</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setIsMilestoneModalOpen(false)}
                      className="btn-modern-secondary text-xs"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="btn-modern-primary text-xs"
                    >
                      {editingMilestone ? 'Cập Nhật' : 'Đăng Cột Mốc'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </section>

      {/* ===== CTA SECTION ===== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="relative overflow-hidden rounded-3xl bg-zinc-950 text-white p-12 sm:p-16 border border-zinc-900 text-center space-y-6">
          <div className="absolute top-0 right-0 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
          <h2 className="text-3xl font-bold font-serif text-white tracking-wide">
            Cùng Nhau Vun Đắp Gia Phả Dòng Họ
          </h2>
          <p className="text-sm text-zinc-400 max-w-lg mx-auto leading-relaxed">
            Mỗi con người là một nhánh lá trên cây phả hệ lớn. Hãy chung tay đóng góp thông tin để cây gia phả dòng tộc thêm tươi tốt và bền vững.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link to="/register" className="btn-modern-primary text-sm px-8 py-3.5 bg-white text-zinc-900 hover:bg-zinc-100">
              Tham Gia Ngay
            </Link>
            <Link to="/login" className="btn-modern-secondary text-sm px-8 py-3.5 border-zinc-800 text-white hover:bg-white/5">
              Đăng Nhập
            </Link>
          </div>
        </div>
      </section>
      
    </div>
  );
}