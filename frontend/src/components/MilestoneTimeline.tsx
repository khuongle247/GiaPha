import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Star,
  Heart,
  Users,
  Calendar,
  Plus,
  Edit,
  Trash2,
  ArrowUpDown,
  Sparkles,
  Clock,
} from 'lucide-react';
import api from '../services/api';
import { convertSolarToLunar } from '../utils/lunar';

const ICON_MAP: Record<string, any> = { Star, Heart, Users, Calendar };

interface MilestoneItem {
  id: string;
  date: string;
  event: string;
  icon: string;
}

interface Props {
  ftId: string;
  canManage: boolean;
}

/** Tự động nhận diện bối cảnh triều đại / thời kỳ lịch sử Việt Nam theo năm */
function getHistoricalEra(year: number): { era: string; badgeClass: string } {
  if (year < 1802) {
    return {
      era: 'Thời Hậu Lê - Tây Sơn',
      badgeClass: 'bg-amber-900/15 text-amber-900 dark:text-amber-200 border-amber-600/30',
    };
  }
  if (year <= 1945) {
    return {
      era: 'Thời Triều Nguyễn',
      badgeClass: 'bg-amber-700/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
    };
  }
  if (year <= 1975) {
    return {
      era: 'Thời Cận Đại',
      badgeClass: 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30',
    };
  }
  if (year < 2000) {
    return {
      era: 'Thời Đổi Mới & Thống Nhất',
      badgeClass: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    };
  }
  return {
    era: 'Kỷ Nguyên Hiện Đại',
    badgeClass: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
  };
}

/** Tách category tag dạng `[Khai cơ] Nội dung...` hoặc nhận diện thông minh từ từ khóa */
function parseMilestoneEvent(raw: string): { category: string; text: string; iconKey: string } {
  const match = raw.match(/^\[(.*?)\]\s*(.*)$/);
  if (match) {
    const cat = match[1].trim();
    const txt = match[2].trim();
    let iconKey = 'Star';
    if (cat.includes('Từ đường') || cat.includes('Lăng mộ')) iconKey = 'Calendar';
    else if (cat.includes('Khai cơ') || cat.includes('Khoa cử')) iconKey = 'Star';
    else if (cat.includes('Phân chi') || cat.includes('Di cư')) iconKey = 'Users';
    else if (cat.includes('Công đức') || cat.includes('Vinh danh')) iconKey = 'Heart';
    return { category: cat, text: txt, iconKey };
  }

  // Tự động nhận diện theo từ khóa nếu dữ liệu chưa có tag
  const lower = raw.toLowerCase();
  if (lower.includes('nhà thờ') || lower.includes('từ đường') || lower.includes('lăng mộ') || lower.includes('khởi công') || lower.includes('trùng tu')) {
    return { category: 'Từ đường - Lăng miếu', text: raw, iconKey: 'Calendar' };
  }
  if (lower.includes('thủy tổ') || lower.includes('khai hoang') || lower.includes('khai cơ') || lower.includes('lập làng') || lower.includes('lập ấp')) {
    return { category: 'Khai cơ - Lập nghiệp', text: raw, iconKey: 'Star' };
  }
  if (lower.includes('sắc phong') || lower.includes('khoa bảng') || lower.includes('đỗ đạt') || lower.includes('trạng nguyên') || lower.includes('hương cống')) {
    return { category: 'Khoa cử - Sắc phong', text: raw, iconKey: 'Star' };
  }
  if (lower.includes('di cư') || lower.includes('phân chi') || lower.includes('lập chi') || lower.includes('miền nam') || lower.includes('phương xa')) {
    return { category: 'Phân chi - Di cư', text: raw, iconKey: 'Users' };
  }
  if (lower.includes('công đức') || lower.includes('khuyến học') || lower.includes('vinh danh') || lower.includes('tài trợ') || lower.includes('đóng góp')) {
    return { category: 'Công đức - Vinh danh', text: raw, iconKey: 'Heart' };
  }

  return { category: 'Cột mốc gia tộc', text: raw, iconKey: 'Star' };
}

/** Danh sách mẫu gợi ý nhanh khi tạo cột mốc */
const QUICK_TEMPLATES = [
  {
    label: '🏛️ Khai cơ lập nghiệp',
    category: 'Khai cơ - Lập nghiệp',
    icon: 'Star',
    template: '[Khai cơ] Thủy tổ về khai hoang lập nghiệp, tạo dựng nền móng cơ nghiệp dòng họ.',
  },
  {
    label: '🏡 Xây dựng Nhà thờ họ',
    category: 'Từ đường - Lăng miếu',
    icon: 'Calendar',
    template: '[Từ đường] Đặt đá khởi công xây dựng Nhà thờ họ để con cháu đời đời phụng thờ tổ tiên.',
  },
  {
    label: '📜 Trùng tu lăng mộ tổ',
    category: 'Từ đường - Lăng miếu',
    icon: 'Calendar',
    template: '[Lăng mộ] Toàn thể con cháu quy tập và đại trùng tu khu lăng mộ tiền nhân.',
  },
  {
    label: '🌾 Con cháu phân chi',
    category: 'Phân chi - Di cư',
    icon: 'Users',
    template: '[Phân chi] Nhánh thứ hai di cư vào phương Nam lập nghiệp, khai khẩn vùng đất mới.',
  },
  {
    label: '🎖️ Quỹ khuyến học dòng họ',
    category: 'Công đức - Vinh danh',
    icon: 'Heart',
    template: '[Khuyến học] Thành lập Quỹ khuyến học dòng họ nhằm nâng bước thế hệ tương lai.',
  },
];

/**
 * Cột Mốc Lịch Sử — Modern Heritage Living Timeline
 * Đường trục sợi chỉ vàng gia tộc, niên biểu Can Chi, triều đại lịch sử & phân loại di sản
 */
export default function MilestoneTimeline({ ftId, canManage }: Props) {
  const [milestones, setMilestones] = useState<MilestoneItem[] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MilestoneItem | null>(null);
  const [sortAsc, setSortAsc] = useState(true); // true = Khởi tổ -> Nay; false = Nay -> Khởi tổ
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const { register, handleSubmit, reset, setValue, watch } = useForm<any>();

  const load = useCallback(() => {
    api
      .get(`/family-trees/${ftId}/milestones`)
      .then((r) => setMilestones(r.data))
      .catch(() => setMilestones([]));
  }, [ftId]);

  useEffect(load, [load]);

  const openModal = (item?: MilestoneItem) => {
    setEditing(item ?? null);
    reset({
      date: item?.date ? new Date(item.date).toISOString().split('T')[0] : '',
      event: item?.event ?? '',
      icon: item?.icon ?? 'Star',
      category: item ? parseMilestoneEvent(item.event).category : 'Khai cơ - Lập nghiệp',
    });
    setModalOpen(true);
  };

  const applyTemplate = (tmpl: (typeof QUICK_TEMPLATES)[0]) => {
    setValue('event', tmpl.template);
    setValue('icon', tmpl.icon);
    setValue('category', tmpl.category);
  };

  const submit = async (d: any) => {
    if (!d.date || !d.event?.trim()) {
      toast.error('Vui lòng điền đầy đủ ngày và nội dung cột mốc!');
      return;
    }

    // Đảm bảo event có prefix tag nếu người dùng muốn
    let finalEvent = d.event.trim();
    if (d.category && !finalEvent.startsWith('[')) {
      finalEvent = `[${d.category}] ${finalEvent}`;
    }

    const payload = {
      date: d.date,
      event: finalEvent,
      icon: d.icon || 'Star',
    };

    try {
      if (editing) {
        await api.put(`/family-trees/${ftId}/milestones/${editing.id}`, payload);
      } else {
        await api.post(`/family-trees/${ftId}/milestones`, payload);
      }
      toast.success(editing ? 'Cập nhật cột mốc thành công!' : 'Thêm cột mốc lịch sử thành công!');
      setModalOpen(false);
      load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không thể lưu cột mốc.');
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa cột mốc lịch sử này khỏi gia phả?')) return;
    try {
      await api.delete(`/family-trees/${ftId}/milestones/${id}`);
      toast.success('Đã xóa cột mốc.');
      load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không thể xóa cột mốc.');
    }
  };

  // Watch date input trong modal để hiển thị live preview ngày Âm lịch & Can Chi
  const modalWatchDate = watch('date');
  const previewInfo = useMemo(() => {
    if (!modalWatchDate) return null;
    try {
      const d = new Date(modalWatchDate);
      if (isNaN(d.getTime())) return null;
      const lunar = convertSolarToLunar(d);
      const solarYear = d.getFullYear();
      const era = getHistoricalEra(solarYear);
      return {
        solarFormatted: d.toLocaleDateString('vi-VN', {
          weekday: 'long',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }),
        solarYear,
        lunarYearName: lunar.yearName,
        lunarDateText: `${lunar.day}/${lunar.month} ÂL`,
        era: era.era,
      };
    } catch {
      return null;
    }
  }, [modalWatchDate]);

  // Sắp xếp và lọc danh sách cột mốc
  const processedMilestones = useMemo(() => {
    if (!milestones) return [];
    let list = [...milestones];

    // Lọc theo chủ đề
    if (selectedCategory !== 'ALL') {
      list = list.filter((item) => {
        const { category } = parseMilestoneEvent(item.event);
        return category.includes(selectedCategory);
      });
    }

    // Sắp xếp theo ngày
    list.sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      return sortAsc ? timeA - timeB : timeB - timeA;
    });

    return list;
  }, [milestones, selectedCategory, sortAsc]);

  return (
    <section id="milestones" className="rounded-3xl border border-amber-500/20 bg-gradient-to-b from-card via-card to-amber-500/[0.02] p-6 md:p-10 shadow-sm relative overflow-hidden">
      {/* Nền hoa văn trang trí nhẹ */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />

      {/* Header dòng thời gian */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-border/60">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/20">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Sử Ký & Niên Biểu Gia Tộc
          </div>
          <h2 className="text-2xl md:text-3xl font-bold font-serif tracking-tight text-zinc-900 dark:text-zinc-100">
            Cột Mốc Lịch Sử Dòng Họ
          </h2>
          <p className="text-xs md:text-sm text-muted-foreground">
            Dòng chảy thời gian ghi dấu công đức lập nghiệp, mở mang bờ cõi và phụng tự từ đường của tổ tiên
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Nút đảo chiều thời gian */}
          <button
            onClick={() => setSortAsc(!sortAsc)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors shadow-sm"
            title="Đảo chiều dòng thời gian"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-600" />
            <span>{sortAsc ? 'Khởi tổ → Hiện nay' : 'Gần nhất → Khởi tổ'}</span>
          </button>

          {/* Nút thêm cột mốc (chỉ canManage) */}
          {canManage && (
            <button
              onClick={() => openModal()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-bold shadow-md shadow-amber-600/20 transition-all active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" /> Thêm Cột Mốc
            </button>
          )}
        </div>
      </div>

      {/* Thanh bộ lọc thể loại */}
      <div className="flex items-center gap-2 overflow-x-auto py-4 scrollbar-none text-xs">
        <span className="text-muted-foreground font-medium shrink-0 flex items-center gap-1 mr-1">
          <Clock className="w-3.5 h-3.5" /> Chủ đề:
        </span>
        {[
          { key: 'ALL', label: 'Tất cả' },
          { key: 'Khai cơ', label: '🏛️ Khai cơ' },
          { key: 'Từ đường', label: '🏡 Từ đường & Lăng mộ' },
          { key: 'Khoa cử', label: '📜 Khoa cử & Sắc phong' },
          { key: 'Phân chi', label: '🌾 Phân chi di cư' },
          { key: 'Công đức', label: '🎖️ Công đức & Khuyến học' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedCategory(tab.key)}
            className={`px-3 py-1.5 rounded-full font-medium transition-all shrink-0 ${
              selectedCategory === tab.key
                ? 'bg-amber-600 text-white font-semibold shadow-sm'
                : 'bg-zinc-100 dark:bg-zinc-800/80 text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* DÒNG THỜI GIAN "SỢI CHỈ VÀNG GIA TỘC" */}
      <div className="relative pt-6 pb-8">
        {/* Trục trung tâm tỏa ánh hổ phách */}
        <div className="absolute left-6 md:left-1/2 top-4 bottom-4 w-1 bg-gradient-to-b from-amber-400 via-amber-600 to-amber-800 -translate-x-1/2 rounded-full shadow-[0_0_12px_rgba(217,119,6,0.3)]" />

        <div className="space-y-12">
          {processedMilestones.map((item, index: number) => {
            const isLeft = index % 2 === 0;
            const itemDate = item.date ? new Date(item.date) : null;
            const solarYear = itemDate ? itemDate.getFullYear() : 0;
            const lunar = itemDate ? convertSolarToLunar(itemDate) : null;
            const era = itemDate ? getHistoricalEra(solarYear) : null;
            const { category, text } = parseMilestoneEvent(item.event);
            const MilestoneIcon = ICON_MAP[item.icon] || Star;

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45 }}
                className={`relative flex flex-col md:flex-row items-start md:items-center gap-8 ${
                  isLeft ? 'md:flex-row' : 'md:flex-row-reverse'
                }`}
              >
                {/* Nội dung Card Cột mốc */}
                <div className={`w-full md:flex-1 ${isLeft ? 'md:text-right' : 'md:text-left'} pl-14 md:pl-0`}>
                  <div className="bg-card text-card-foreground border border-amber-500/25 p-5 md:p-6 rounded-2xl inline-block w-full max-w-lg shadow-sm hover:shadow-md transition-all relative group text-left">
                    {/* Hành động sửa/xóa cho quản trị */}
                    {canManage && (
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-card/90 backdrop-blur-sm p-1 rounded-lg border border-border shadow-sm">
                        <button
                          onClick={() => openModal(item)}
                          title="Chỉnh sửa cột mốc"
                          className="p-1 text-zinc-500 hover:text-amber-600 rounded hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            remove(item.id);
                          }}
                          title="Xóa cột mốc này"
                          className="p-1 text-zinc-500 hover:text-rose-600 rounded hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Dải nhãn thời đại & Thể loại */}
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                        {category}
                      </span>
                      {era && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${era.badgeClass}`}>
                          {era.era}
                        </span>
                      )}
                    </div>

                    {/* Tiêu đề năm & Ngày tháng */}
                    <div className="mb-2">
                      <div className="text-xl md:text-2xl font-bold font-serif text-amber-950 dark:text-amber-200">
                        Năm {solarYear || 'Khởi lập'}
                        {lunar?.yearName && (
                          <span className="text-sm font-sans font-semibold text-amber-700 dark:text-amber-400 ml-2">
                            · Năm {lunar.yearName}
                          </span>
                        )}
                      </div>
                      {itemDate && (
                        <div className="text-xs text-muted-foreground font-medium mt-0.5 flex items-center gap-2">
                          <span>{itemDate.toLocaleDateString('vi-VN')}</span>
                          {lunar && (
                            <span className="text-amber-800 dark:text-amber-300 font-semibold">
                              ({lunar.day}/{lunar.month} Âm lịch)
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Văn bản mô tả sự kiện */}
                    <p className="text-xs md:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed font-sans whitespace-pre-line">
                      {text}
                    </p>
                  </div>
                </div>

                {/* Node ngọc bảo phát sáng trên trục */}
                <div className="absolute left-6 md:left-1/2 flex-shrink-0 -translate-x-1/2 z-10">
                  <div className="w-11 h-11 rounded-2xl bg-card border-2 border-amber-500 ring-4 ring-amber-500/20 shadow-lg flex items-center justify-center text-amber-600 dark:text-amber-400">
                    <MilestoneIcon className="w-5 h-5" />
                  </div>
                </div>

                {/* Khoảng trống đối xứng trên desktop */}
                <div className="hidden md:block flex-1" />
              </motion.div>
            );
          })}

          {processedMilestones.length === 0 && (
            <div className="text-center py-16 px-4 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 mx-auto flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">
                Chưa có cột mốc lịch sử nào trong chủ đề này.
              </p>
              {canManage && (
                <button
                  onClick={() => openModal()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Ghi chép cột mốc đầu tiên ngay
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* MODAL THÊM / SỬA CỘT MỐC LỊCH SỬ THÔNG MINH */}
      <AnimatePresence>
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setModalOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmit(submit)}
              className="bg-card w-full max-w-lg rounded-3xl border border-amber-500/30 shadow-2xl p-6 md:p-7 space-y-5 my-8"
            >
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="space-y-0.5">
                  <h3 className="font-bold font-serif text-xl text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-600" />
                    {editing ? 'Chỉnh sửa Cột Mốc Lịch Sử' : 'Ghi Chép Cột Mốc Mới'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Lưu lại các dấu ấn trọng đại trong tiến trình phát triển của gia tộc
                  </p>
                </div>
              </div>

              {/* Mẫu gợi ý nhanh */}
              {!editing && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-600" /> Gợi ý nhanh:
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TEMPLATES.map((tmpl) => (
                      <button
                        type="button"
                        key={tmpl.label}
                        onClick={() => applyTemplate(tmpl)}
                        className="px-2.5 py-1 rounded-lg border border-amber-500/25 bg-amber-500/5 text-[11px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-500/15 transition-colors"
                      >
                        {tmpl.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Ngày tháng */}
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Ngày ghi nhận (Dương lịch)</label>
                <input
                  {...register('date', { required: true })}
                  type="date"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-transparent text-sm focus:ring-2 focus:ring-amber-500/30 outline-none"
                />
              </div>

              {/* Live Preview Âm lịch & Triều đại */}
              {previewInfo && (
                <div className="p-3.5 rounded-2xl bg-amber-500/[0.08] border border-amber-500/25 text-xs space-y-1.5">
                  <div className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600" /> Nhận diện niên biểu lịch sử:
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div>
                      <span className="text-muted-foreground">Năm Âm lịch: </span>
                      <b className="text-amber-800 dark:text-amber-300">Năm {previewInfo.lunarYearName}</b>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Ngày Âm: </span>
                      <b>{previewInfo.lunarDateText}</b>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Thời kỳ: </span>
                      <b className="text-amber-700 dark:text-amber-400">{previewInfo.era}</b>
                    </div>
                  </div>
                </div>
              )}

              {/* Chủ đề phân loại */}
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Phân loại cột mốc</label>
                <select
                  {...register('category')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-card text-sm focus:ring-2 focus:ring-amber-500/30 outline-none"
                >
                  <option value="Khai cơ - Lập nghiệp">🏛️ Khai cơ - Lập nghiệp (Thủy tổ lập ấp)</option>
                  <option value="Từ đường - Lăng miếu">🏡 Từ đường - Lăng miếu (Xây dựng, đại trùng tu)</option>
                  <option value="Khoa cử - Sắc phong">📜 Khoa cử - Sắc phong (Đỗ đạt, vinh quy)</option>
                  <option value="Phân chi - Di cư">🌾 Phân chi - Di cư (Mở đất, lập chi phái)</option>
                  <option value="Công đức - Vinh danh">🎖️ Công đức - Vinh danh (Khuyến học, đóng góp lớn)</option>
                  <option value="Đại lễ - Hội tụ">🕊️ Đại lễ - Hội tụ (Giỗ tổ, khánh thành)</option>
                </select>
              </div>

              {/* Nội dung sự kiện */}
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Nội dung chi tiết</label>
                <textarea
                  {...register('event', { required: true, minLength: 2 })}
                  rows={3}
                  placeholder="Mô tả sự kiện trọng đại của gia tộc..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-transparent text-sm resize-none focus:ring-2 focus:ring-amber-500/30 outline-none"
                />
              </div>

              {/* Chọn Biểu tượng */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground">Biểu tượng</label>
                <div className="flex gap-2.5">
                  {[
                    { key: 'Star', label: 'Ngôi sao', icon: Star },
                    { key: 'Calendar', label: 'Lịch / Đền thờ', icon: Calendar },
                    { key: 'Users', label: 'Con cháu', icon: Users },
                    { key: 'Heart', label: 'Công đức', icon: Heart },
                  ].map(({ key, label, icon: Icon }) => {
                    const active = (watch('icon') ?? 'Star') === key;
                    return (
                      <button
                        type="button"
                        key={key}
                        onClick={() => setValue('icon', key)}
                        className={`flex-1 p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                          active
                            ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold shadow-sm ring-2 ring-amber-500/20'
                            : 'border-border text-muted-foreground hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                        title={label}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-[10px]">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nút thao tác */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-border font-semibold text-sm hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-bold text-sm shadow-md shadow-amber-600/20 transition-all active:scale-[0.98]"
                >
                  {editing ? 'Lưu Thay Đổi' : 'Lưu Cột Mốc'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}