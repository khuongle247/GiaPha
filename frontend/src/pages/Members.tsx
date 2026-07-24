import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Search, X, Calendar, ChevronRight, Users, Plus, Edit, Trash2, Camera } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { useAuthStore } from '../services/authStore';
import LunarDatePicker from '../components/LunarDatePicker';
import { convertSolarToLunar, formatLunarDate } from '../utils/lunar';

interface Member {
  id: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  deathDate?: string;
  gender?: string;
  bio?: string;
  avatar?: string;
  generation?: number;
  parentId?: string;
  parent?: Member;
  children?: Member[];
}

interface MemberFormInput {
  firstName: string;
  lastName: string;
  birthDate: string;
  deathDate: string;
  gender: string;
  bio: string;
  generation: number;
  parentId: string;
}

export default function Members() {
  const { isAuthenticated } = useAuthStore();
  const [search, setSearch] = useState('');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [filterGender, setFilterGender] = useState<string>('ALL');

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [avatarBase64, setAvatarBase64] = useState<string>('');
  const [isBioExpanded, setIsBioExpanded] = useState(false);

  const { register, handleSubmit, reset, setValue, control, formState: { errors } } = useForm<MemberFormInput>();

  // React Query Fetch members
  const { data: members = [], isLoading, refetch } = useQuery({
    queryKey: ['members'],
    queryFn: async () => {
      const res = await api.get('/members');
      return res.data as Member[];
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post('/members', data);
    },
    onSuccess: () => {
      toast.success('Thêm thành viên thành công!');
      refetch();
      closeFormModal();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể thêm thành viên. Vui lòng kiểm tra lại.');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return api.put(`/members/${id}`, data);
    },
    onSuccess: () => {
      toast.success('Cập nhật thành viên thành công!');
      refetch();
      closeFormModal();
      setSelectedMember(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể cập nhật thành viên.');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/members/${id}`);
    },
    onSuccess: () => {
      toast.success('Xóa thành viên thành công!');
      refetch();
      setSelectedMember(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Không thể xóa thành viên.');
    },
  });

  const getGenderIcon = (gender?: string) => {
    if (gender === 'MALE') return '♂';
    if (gender === 'FEMALE') return '♀';
    return '⚧';
  };

  const getGenderColor = (gender?: string) => {
    if (gender === 'MALE') return 'from-blue-500/10 to-blue-600/10 border-blue-200/50 dark:border-blue-800/40 text-blue-600 dark:text-blue-400';
    if (gender === 'FEMALE') return 'from-rose-500/10 to-rose-600/10 border-rose-200/50 dark:border-rose-800/40 text-rose-600 dark:text-rose-400';
    return 'from-purple-500/10 to-purple-600/10 border-purple-200/50 dark:border-purple-800/40 text-purple-650 dark:text-purple-400';
  };

  const getGenderBadgeColor = (gender?: string) => {
    if (gender === 'MALE') return 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30';
    if (gender === 'FEMALE') return 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30';
    return 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900/30';
  };

  const getInitials = (firstName: string, lastName: string) => {
    return (lastName.charAt(0) + firstName.charAt(0)).toUpperCase();
  };

  const getGenerationLabel = (gen?: number) => {
    if (!gen) return '';
    return `Đời thứ ${gen}`;
  };

  const openFormModal = (member?: Member) => {
    if (member) {
      setEditingMember(member);
      setValue('firstName', member.firstName);
      setValue('lastName', member.lastName);
      setValue('birthDate', member.birthDate ? new Date(member.birthDate).toISOString().split('T')[0] : '');
      setValue('deathDate', member.deathDate ? new Date(member.deathDate).toISOString().split('T')[0] : '');
      setValue('gender', member.gender || 'MALE');
      setValue('bio', member.bio || '');
      setValue('generation', member.generation || 1);
      setValue('parentId', member.parentId || '');
      setAvatarBase64(member.avatar || '');
    } else {
      setEditingMember(null);
      reset({
        firstName: '',
        lastName: '',
        birthDate: '',
        deathDate: '',
        gender: 'MALE',
        bio: '',
        generation: 1,
        parentId: '',
      });
      setAvatarBase64('');
    }
    setIsFormModalOpen(true);
  };

  const closeFormModal = () => {
    setIsFormModalOpen(false);
    setEditingMember(null);
    setAvatarBase64('');
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        toast.error('Kích thước ảnh đại diện phải nhỏ hơn 1MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = (data: MemberFormInput) => {
    const payload = {
      firstName: data.firstName,
      lastName: data.lastName,
      gender: data.gender,
      birthDate: data.birthDate ? new Date(data.birthDate) : null,
      deathDate: data.deathDate ? new Date(data.deathDate) : null,
      bio: data.bio || null,
      generation: Number(data.generation) || null,
      parentId: data.parentId || null,
      avatar: avatarBase64 || null,
    };

    if (editingMember) {
      updateMutation.mutate({ id: editingMember.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa thành viên này và toàn bộ liên kết gia phả?')) {
      deleteMutation.mutate(id);
    }
  };

  const filteredMembers = useMemo(() => {
    return members.filter(m => {
      const fullName = `${m.lastName} ${m.firstName}`.toLowerCase();
      const matchSearch = !search || fullName.includes(search.toLowerCase());
      const matchGender = filterGender === 'ALL' || m.gender === filterGender;
      return matchSearch && matchGender;
    });
  }, [members, search, filterGender]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-pulse">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="w-40 h-8 bg-zinc-200 dark:bg-zinc-800 rounded-lg" />
            <div className="w-56 h-4 bg-zinc-200 dark:bg-zinc-800 rounded" />
          </div>
        </div>
        {/* Search bar skeleton */}
        <div className="h-12 bg-zinc-200 dark:bg-zinc-800 rounded-xl w-full" />
        {/* Grid skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="border border-zinc-200/50 dark:border-zinc-800/50 bg-card rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-start">
                <div className="w-14 h-14 bg-zinc-200 dark:bg-zinc-800 rounded-2xl" />
                <div className="w-16 h-6 bg-zinc-200 dark:bg-zinc-800 rounded-full" />
              </div>
              <div className="w-32 h-6 bg-zinc-200 dark:bg-zinc-800 rounded" />
              <div className="w-20 h-4 bg-zinc-200 dark:bg-zinc-800 rounded" />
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
          <h1 className="text-3xl sm:text-4xl font-bold font-serif">
            Thành Viên
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Danh sách gia tộc ({members.length} người)
          </p>
        </div>

        {isAuthenticated && (
          <button
            onClick={() => openFormModal()}
            className="btn-modern-primary inline-flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Thêm Thành Viên
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4 animate-fadeInUp">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Tìm kiếm thành viên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-modern pl-12 pr-10"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-650"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex gap-1.5">
          {['ALL', 'MALE', 'FEMALE'].map((g) => (
            <button
              key={g}
              onClick={() => setFilterGender(g)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 border ${
                filterGender === g
                  ? 'border-primary bg-primary/10 text-primary dark:text-white'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-650 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              {g === 'ALL' ? 'Tất cả' : g === 'MALE' ? 'Nam' : 'Nữ'}
            </button>
          ))}
        </div>
      </div>

      {/* Members Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredMembers.map((member, index) => (
          <motion.div
            key={member.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.4) }}
            className="premium-card cursor-pointer group text-left relative flex flex-col justify-between"
            onClick={() => { setSelectedMember(member); setIsBioExpanded(false); }}
          >
            <div>
              {/* Avatar & Gender */}
              <div className="flex items-start justify-between mb-4">
                {member.avatar ? (
                  <img
                    src={member.avatar}
                    alt={`${member.lastName} ${member.firstName}`}
                    className="w-14 h-14 rounded-2xl object-cover shadow-sm border border-zinc-200 dark:border-zinc-800 group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${getGenderColor(member.gender)} flex items-center justify-center font-bold text-base shadow-sm border group-hover:scale-105 transition-transform duration-200`}>
                    {getInitials(member.firstName, member.lastName)}
                  </div>
                )}
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${getGenderBadgeColor(member.gender)}`}>
                  {getGenderIcon(member.gender)} {member.gender === 'MALE' ? 'Nam' : member.gender === 'FEMALE' ? 'Nữ' : 'Khác'}
                </span>
              </div>

              {/* Info */}
              <h3 className="text-base font-bold text-zinc-900 dark:text-white group-hover:text-primary transition-colors">
                {member.lastName} {member.firstName}
              </h3>
              
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {member.generation && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-300">
                    {getGenerationLabel(member.generation)}
                  </span>
                )}
                {member.birthDate && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                    {new Date(member.birthDate).getFullYear()}
                    {member.deathDate ? ` - ${new Date(member.deathDate).getFullYear()}` : ''}
                  </p>
                )}
              </div>
            </div>

            {/* Hover details action */}
            <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-900/60 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-all duration-200">
              <span className="text-xs font-semibold text-primary">Xem chi tiết</span>
              <ChevronRight className="w-4 h-4 text-primary" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Empty state */}
      {filteredMembers.length === 0 && (
        <div className="text-center py-20 animate-fadeInUp max-w-sm mx-auto">
          <Users className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-700 mb-4" />
          <h3 className="text-lg font-bold">Không tìm thấy thành viên</h3>
          <p className="text-xs text-muted-foreground mt-1">Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc giới tính</p>
        </div>
      )}

      {/* Member Detail Modal */}
      <AnimatePresence>
        {selectedMember && (
          <div className="modal-overlay animate-fadeIn" onClick={() => setSelectedMember(null)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="modal-content animate-scaleIn max-w-md relative text-left" 
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close button */}
              <button
                onClick={() => setSelectedMember(null)}
                className="absolute top-4 right-4 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-650 transition-colors z-10"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Admin actions inside details */}
              {isAuthenticated && (
                <div className="absolute top-4 left-4 flex gap-1.5 z-10">
                  <button
                    onClick={() => openFormModal(selectedMember)}
                    className="p-2 bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 rounded-xl hover:bg-blue-100 transition-colors"
                    title="Sửa"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(selectedMember.id)}
                    className="p-2 bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 rounded-xl hover:bg-red-100 transition-colors"
                    title="Xóa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Avatar large */}
              <div className="text-center mb-6 mt-6">
                {selectedMember.avatar ? (
                  <img
                    src={selectedMember.avatar}
                    alt={`${selectedMember.lastName} ${selectedMember.firstName}`}
                    className="w-20 h-20 rounded-3xl object-cover shadow-md border border-zinc-200 dark:border-zinc-800 mx-auto"
                  />
                ) : (
                  <div className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${getGenderColor(selectedMember.gender)} flex items-center justify-center text-white font-bold text-xl shadow-md border mx-auto`}>
                    {getInitials(selectedMember.firstName, selectedMember.lastName)}
                  </div>
                )}
              </div>

              <div className="text-center mb-6">
                <h2 className="text-xl font-bold font-serif">
                  {selectedMember.lastName} {selectedMember.firstName}
                </h2>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border mt-2.5 ${getGenderBadgeColor(selectedMember.gender)}`}>
                  {getGenderIcon(selectedMember.gender)} {selectedMember.gender === 'MALE' ? 'Nam' : selectedMember.gender === 'FEMALE' ? 'Nữ' : 'Khác'}
                </span>
              </div>

              <div className="space-y-3.5">
                {selectedMember.generation && (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                    <Users className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Thế hệ</p>
                      <p className="text-sm font-semibold">{getGenerationLabel(selectedMember.generation)}</p>
                    </div>
                  </div>
                )}
                 {selectedMember.birthDate && (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                    <Calendar className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Ngày sinh</p>
                      <p className="text-sm font-semibold">
                        {new Date(selectedMember.birthDate).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' })}
                        <span className="block text-[11px] font-normal text-muted-foreground mt-0.5">
                          Âm lịch: {formatLunarDate(convertSolarToLunar(new Date(selectedMember.birthDate)))}
                        </span>
                      </p>
                    </div>
                  </div>
                )}
                {selectedMember.deathDate && (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                    <Calendar className="w-4 h-4 text-zinc-400" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Ngày mất</p>
                      <p className="text-sm font-semibold">
                        {new Date(selectedMember.deathDate).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' })}
                        <span className="block text-[11px] font-normal text-rose-500/80 mt-0.5">
                          Âm lịch: {formatLunarDate(convertSolarToLunar(new Date(selectedMember.deathDate)))}
                        </span>
                      </p>
                    </div>
                  </div>
                )}
                {selectedMember.parent && (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                    <Users className="w-4 h-4 text-brand-river" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Cha / Mẹ</p>
                      <p className="text-sm font-semibold">
                        {selectedMember.parent.lastName} {selectedMember.parent.firstName}
                      </p>
                    </div>
                  </div>
                )}
                {selectedMember.bio && (
                  <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900 leading-relaxed text-left">
                    <div className="flex items-center justify-between cursor-pointer" onClick={() => setIsBioExpanded(!isBioExpanded)}>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Tiểu sử / Hành trạng</p>
                      <button className="text-[10px] font-bold text-primary hover:underline">
                        {isBioExpanded ? 'Thu gọn' : 'Xem chi tiết'}
                      </button>
                    </div>
                    {isBioExpanded ? (
                      <p className="text-xs text-zinc-700 dark:text-zinc-350 mt-2 whitespace-pre-line leading-relaxed animate-fadeIn">
                        {selectedMember.bio}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-700 dark:text-zinc-350 mt-2 line-clamp-3 leading-relaxed">
                        {selectedMember.bio}
                      </p>
                    )}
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
              className="modal-content animate-scaleIn max-w-lg relative text-left" 
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={closeFormModal}
                className="absolute top-4 right-4 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-650 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <h2 className="text-2xl font-bold font-serif mb-6">
                {editingMember ? 'Cập Nhật Thành Viên' : 'Thêm Thành Viên Mới'}
              </h2>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Avatar upload */}
                <div className="flex items-center gap-4 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/50">
                  <div className="relative group cursor-pointer w-16 h-16 bg-card rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 flex flex-col items-center justify-center overflow-hidden">
                    {avatarBase64 ? (
                      <img src={avatarBase64} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-5 h-5 text-zinc-400" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-200">Ảnh Đại Diện</p>
                    <p className="text-[10px] text-muted-foreground mt-1">PNG, JPG (kích thước tối đa 1MB)</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Họ & tên lót</label>
                    <input
                      type="text"
                      {...register('lastName', { required: 'Vui lòng nhập họ & tên lót' })}
                      className="input-modern"
                      placeholder="Nguyễn Văn"
                    />
                    {errors.lastName && <p className="text-red-500 text-[10px] mt-1">{errors.lastName.message}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-355 mb-1.5">Tên</label>
                    <input
                      type="text"
                      {...register('firstName', { required: 'Vui lòng nhập tên' })}
                      className="input-modern"
                      placeholder="A"
                    />
                    {errors.firstName && <p className="text-red-500 text-[10px] mt-1">{errors.firstName.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Giới tính</label>
                    <select {...register('gender')} className="input-modern">
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                      <option value="OTHER">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Thế hệ / Đời thứ</label>
                    <input
                      type="number"
                      min="1"
                      {...register('generation', { required: 'Vui lòng nhập đời thứ' })}
                      className="input-modern"
                      placeholder="1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Controller
                    control={control}
                    name="birthDate"
                    render={({ field: { value, onChange } }) => (
                      <LunarDatePicker
                        value={value}
                        onChange={onChange}
                        label="Ngày sinh"
                        error={errors.birthDate?.message}
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="deathDate"
                    render={({ field: { value, onChange } }) => (
                      <LunarDatePicker
                        value={value}
                        onChange={onChange}
                        label="Ngày mất (nếu có)"
                        error={errors.deathDate?.message}
                      />
                    )}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Cha / Mẹ (Gia phả liên kết)</label>
                  <select {...register('parentId')} className="input-modern">
                    <option value="">Không có / Tiền Tổ (Đời 1)</option>
                    {members
                      .filter((m) => !editingMember || m.id !== editingMember.id)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.lastName} {m.firstName} (Đời {m.generation})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-650 dark:text-zinc-350 mb-1.5">Tiểu sử / Ghi chú</label>
                  <textarea
                    rows={3}
                    {...register('bio')}
                    className="input-modern resize-none"
                    placeholder="Ghi chú về cuộc đời, vai trò..."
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
                    {editingMember ? 'Cập Nhật' : 'Thêm Mới'}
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