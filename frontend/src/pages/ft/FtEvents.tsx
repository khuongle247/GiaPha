import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import {
  Calendar,
  Users,
  Sparkles,
  X,
  Plus,
  Edit,
  Trash2,
  Info,
  MapPin,
  Clock,
  Flame,
  Check,
  Search,
  Share2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { useAuthStore, roleIn } from '../../services/authStore';
import LunarDatePicker from '../../components/LunarDatePicker';
import {
  convertSolarToLunar,
  formatCleanLunarDate,
  formatLunarShort,
  calculateMemorialInfo,
  parseMemorialDescription,
  generateZaloShareText,
} from '../../utils/lunar';

const EVENT_META: Record<string, { label: string; icon: any; cls: string }> = {
  FAMILY_MEETING: {
    label: 'Họp mặt dòng họ',
    icon: Users,
    cls: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-600/20',
  },
  MEMORIAL: {
    label: 'Giỗ / Tưởng niệm',
    icon: Flame,
    cls: 'text-amber-800 dark:text-amber-300 bg-amber-500/15 border border-amber-600/20',
  },
  CELEBRATION: {
    label: 'Tất niên / Ăn mừng',
    icon: Sparkles,
    cls: 'text-rose-700 dark:text-rose-300 bg-rose-500/15 border border-rose-600/20',
  },
  OTHER: {
    label: 'Khác',
    icon: Calendar,
    cls: 'text-indigo-700 dark:text-indigo-300 bg-indigo-500/15 border border-indigo-600/20',
  },
};

interface EventItem {
  id: string;
  title: string;
  description?: string;
  eventDate: string;
  location?: string;
  eventType: 'FAMILY_MEETING' | 'MEMORIAL' | 'CELEBRATION' | 'OTHER';
  customType?: string | null;
}

function getEventDateParts(dateStr: string) {
  const d = new Date(dateStr);
  const dayNum = d.getDate();
  const monthNum = d.getMonth() + 1;
  const yearNum = d.getFullYear();
  const daysOfWeek = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayOfWeek = daysOfWeek[d.getDay()];
  const solarFormatted = `${String(dayNum).padStart(2, '0')}/${String(monthNum).padStart(2, '0')}/${yearNum}`;

  return { dayNum, monthNum, yearNum, dayOfWeek, solarFormatted };
}

export default function FtEvents() {
  const { ftId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const me = useAuthStore((s) => s.user);
  const role = roleIn(me, ftId!) ?? '';
  const canManage = ['ADMIN', 'OWNER'].includes(role);

  const initialTab = searchParams.get('tab') === 'memorials' ? 'LUNAR_MEMORIALS' : 'EVENTS';
  const [activeTab, setActiveTab] = useState<'EVENTS' | 'LUNAR_MEMORIALS'>(initialTab);

  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [persons, setPersons] = useState<any[]>([]);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [dateVal, setDateVal] = useState('');
  const [memorialYear, setMemorialYear] = useState<number>(new Date().getFullYear());
  const [memorialQuery, setMemorialQuery] = useState('');
  const [eventQuery, setEventQuery] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('ALL');
  const [copiedZalo, setCopiedZalo] = useState(false);

  const { register, handleSubmit, reset, watch } = useForm<any>();

  const load = useCallback(() => {
    api.get(`/family-trees/${ftId}/events`).then((r) => setEvents(r.data)).catch(() => setEvents([]));
    api.get(`/family-trees/${ftId}/persons`).then((r) => setPersons(r.data)).catch(() => setPersons([]));
  }, [ftId]);

  useEffect(load, [load]);

  const openForm = (item?: EventItem, prefill?: Partial<EventItem>) => {
    setEditing(item ?? null);
    reset({
      title: item?.title ?? prefill?.title ?? '',
      description: item?.description ?? prefill?.description ?? '',
      location: item?.location ?? prefill?.location ?? '',
      eventType: item?.eventType ?? prefill?.eventType ?? 'FAMILY_MEETING',
      customType: item?.customType ?? '',
    });
    setDateVal(item?.eventDate ? new Date(item.eventDate).toISOString().split('T')[0] : (prefill?.eventDate ?? ''));
    setFormOpen(true);
  };

  const submit = async (d: any) => {
    if (!dateVal) {
      toast.error('Vui lòng chọn ngày diễn ra!');
      return;
    }
    try {
      const payload = {
        title: d.title,
        description: d.description || undefined,
        eventDate: dateVal,
        location: d.location || undefined,
        eventType: d.eventType,
        customType: d.eventType === 'OTHER' ? d.customType || undefined : undefined,
      };
      if (editing) await api.put(`/family-trees/${ftId}/events/${editing.id}`, payload);
      else await api.post(`/family-trees/${ftId}/events`, payload);
      toast.success(editing ? 'Cập nhật sự kiện thành công!' : 'Thêm sự kiện thành công!');
      setFormOpen(false);
      setSelected(null);
      load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi');
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Xóa sự kiện này?')) return;
    try {
      await api.delete(`/family-trees/${ftId}/events/${id}`);
      toast.success('Đã xóa sự kiện');
      setSelected(null);
      load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi');
    }
  };

  // Filter and sort events (Upcoming vs Past)
  const { upcoming, past } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let list = [...(events ?? [])];

    // Filter by type
    if (eventTypeFilter !== 'ALL') {
      list = list.filter((e) => e.eventType === eventTypeFilter);
    }

    // Filter by query
    if (eventQuery.trim()) {
      const q = eventQuery.trim().toLowerCase();
      list = list.filter((e) => e.title.toLowerCase().includes(q) || (e.location && e.location.toLowerCase().includes(q)));
    }

    list.sort((a, b) => +new Date(a.eventDate) - +new Date(b.eventDate));

    return {
      upcoming: list.filter((e) => {
        const d = new Date(e.eventDate);
        d.setHours(0, 0, 0, 0);
        return d >= today;
      }),
      past: list.filter((e) => {
        const d = new Date(e.eventDate);
        d.setHours(0, 0, 0, 0);
        return d < today;
      }).reverse(),
    };
  }, [events, eventQuery, eventTypeFilter]);

  // Memorials calculation for all deceased persons
  const memorialsList = useMemo(() => {
    const deceasedPersons = persons.filter((p) => p.isDead || p.deathDate);
    const results: any[] = [];

    deceasedPersons.forEach((p) => {
      if (!p.deathDate) return;
      const mem = calculateMemorialInfo(p, memorialYear);
      if (mem) {
        results.push({
          ...mem,
          person: p,
        });
      }
    });

    return results.sort((a, b) => {
      const getPriority = (item: any) => {
        if (item.status === 'TODAY') return 0;
        if (item.status === 'TOMORROW') return 1;
        if (item.status === 'UPCOMING') return 2;
        return 3;
      };

      const pA = getPriority(a);
      const pB = getPriority(b);
      if (pA !== pB) return pA - pB;

      if (a.daysRemaining >= 0 && b.daysRemaining >= 0) {
        return a.daysRemaining - b.daysRemaining;
      }
      return b.daysRemaining - a.daysRemaining;
    });
  }, [persons, memorialYear]);

  // Filtered memorials
  const filteredMemorials = useMemo(() => {
    if (!memorialQuery.trim()) return memorialsList;
    const q = memorialQuery.trim().toLowerCase();
    return memorialsList.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.day1LunarText.toLowerCase().includes(q) ||
        m.day2LunarText.toLowerCase().includes(q),
    );
  }, [memorialsList, memorialQuery]);

  const displayType = (e: EventItem) =>
    e.eventType === 'OTHER' && e.customType ? e.customType : EVENT_META[e.eventType]?.label ?? 'Khác';

  const createEventFromMemorial = (mem: any) => {
    const solarDateStr = mem.thisYearNgayDuoiSolarDate
      ? mem.thisYearNgayDuoiSolarDate.toISOString().split('T')[0]
      : '';
    openForm(undefined, {
      title: `Đám giỗ 2 ngày — ${mem.fullName}`,
      eventType: 'MEMORIAL',
      eventDate: solarDateStr,
      description: `Kỳ đám giỗ 2 ngày tưởng niệm ${mem.fullName} (Đời thứ ${mem.person.generation || 1}):\n• Ngày 1 — Lễ Tiên Thường (Ngày dưới / Trước ngày mất): ${mem.day1LunarText} (Dương lịch: ${mem.day1SolarFormatted}).\n• Ngày 2 — Lễ Chính Kỵ (Ngày trên / Đúng ngày mất): ${mem.day2LunarText} (Dương lịch: ${mem.day2SolarFormatted}).`,
    });
  };

  const handleCopyZalo = (item: EventItem) => {
    const lunar = convertSolarToLunar(new Date(item.eventDate));
    const lunarText = formatCleanLunarDate(lunar);
    const message = generateZaloShareText(item, lunarText);
    navigator.clipboard.writeText(message);
    setCopiedZalo(true);
    toast.success('Đã sao chép tin nhắn thông báo! Bạn có thể dán vào nhóm Zalo dòng họ 📋');
    setTimeout(() => setCopiedZalo(false), 2500);
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6 text-foreground">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-amber-500/10 via-amber-500/[0.04] to-transparent p-5 rounded-2xl border border-amber-500/20 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[11px] font-bold mb-2">
            <span>🏮</span> Gìn giữ gia phong · Gắn kết muôn đời
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif flex gap-2.5 items-center text-foreground">
            <Calendar className="w-7 h-7 text-amber-600 shrink-0" /> Sự kiện &amp; Lịch giỗ dòng họ
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-2xl">
            Theo dõi ngày họp họ, cúng tế, lễ tết và lịch đám giỗ cổ truyền trọn vẹn 2 ngày (Tiên Thường &amp; Chính Kỵ) theo phong tục truyền thống gia tộc.
          </p>
        </div>
        {canManage && activeTab === 'EVENTS' && (
          <button
            onClick={() => openForm()}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-semibold inline-flex items-center gap-2 shadow transition-all cursor-pointer self-start sm:self-center shrink-0"
          >
            <Plus className="w-4 h-4" /> Thêm sự kiện mới
          </button>
        )}
      </div>

      {/* TABS CHUYỂN ĐỔI */}
      <div className="flex border-b border-border text-sm font-semibold gap-6">
        <button
          onClick={() => { setActiveTab('EVENTS'); setSearchParams({}); }}
          className={`pb-3.5 px-1 border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'EVENTS'
              ? 'border-amber-600 text-amber-800 dark:text-amber-300 font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Calendar className="w-4 h-4 text-amber-600" />
          <span>Sự kiện gia đình</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 font-bold">
            {events?.length ?? 0}
          </span>
        </button>
        <button
          onClick={() => { setActiveTab('LUNAR_MEMORIALS'); setSearchParams({ tab: 'memorials' }); }}
          className={`pb-3.5 px-1 border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'LUNAR_MEMORIALS'
              ? 'border-amber-600 text-amber-800 dark:text-amber-300 font-bold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Flame className="w-4 h-4 text-amber-600" />
          <span>Lịch Giỗ Âm Lịch (2 Ngày Cổ Truyền)</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 font-bold">
            {memorialsList.length}
          </span>
        </button>
      </div>

      {/* TAB 1: SỰ KIỆN GIA ĐÌNH */}
      {activeTab === 'EVENTS' && (
        <div className="space-y-6">
          {/* TOOLBAR TÌM KIẾM & BỘ LỌC */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3.5 rounded-2xl border shadow-sm">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                value={eventQuery}
                onChange={(e) => setEventQuery(e.target.value)}
                placeholder="Tìm kiếm sự kiện hoặc địa điểm…"
                className="w-full pl-9 pr-3 py-2 rounded-xl border bg-transparent text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>

            {/* BỘ LỌC LOẠI SỰ KIỆN */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setEventTypeFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  eventTypeFilter === 'ALL'
                    ? 'bg-amber-600 text-white'
                    : 'bg-muted/60 text-muted-foreground hover:bg-muted'
                }`}
              >
                Tất cả
              </button>
              {Object.entries(EVENT_META).map(([key, meta]) => (
                <button
                  key={key}
                  onClick={() => setEventTypeFilter(key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1 ${
                    eventTypeFilter === key
                      ? 'bg-amber-600 text-white'
                      : 'bg-muted/60 text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <meta.icon className="w-3 h-3" />
                  <span>{meta.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* SỰ KIỆN SẮP DIỄN RA */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-600" /> Sắp diễn ra ({upcoming.length})
              </h2>
            </div>
            {upcoming.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-border bg-card/50 text-xs text-muted-foreground">
                Không có sự kiện nào sắp diễn ra phù hợp với bộ lọc.
              </div>
            ) : (
              <ul className="space-y-3.5">
                {upcoming.map((e) => (
                  <HeritageEventCard
                    key={e.id}
                    e={e}
                    onClick={() => setSelected(e)}
                    canManage={canManage}
                    onEdit={() => openForm(e)}
                    onDelete={() => remove(e.id)}
                    onShareZalo={() => handleCopyZalo(e)}
                  />
                ))}
              </ul>
            )}
          </section>

          {/* SỰ KIỆN ĐÃ QUA */}
          {past.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-border">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> Đã diễn ra ({past.length})
              </h2>
              <ul className="space-y-3 opacity-80 hover:opacity-100 transition-opacity">
                {past.map((e) => (
                  <HeritageEventCard
                    key={e.id}
                    e={e}
                    onClick={() => setSelected(e)}
                    canManage={canManage}
                    onEdit={() => openForm(e)}
                    onDelete={() => remove(e.id)}
                    onShareZalo={() => handleCopyZalo(e)}
                  />
                ))}
              </ul>
            </section>
          )}

          {events?.length === 0 && (
            <div className="py-16 text-center text-muted-foreground space-y-2">
              <Calendar className="w-10 h-10 mx-auto text-amber-500/50" />
              <p className="font-semibold text-sm">Chưa có sự kiện nào trong gia phả</p>
              <p className="text-xs">Hãy thêm sự kiện họp họ hoặc tạo từ Lịch Giỗ Cổ Truyền để kết nối con cháu.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LỊCH GIỖ ÂM LỊCH 2 NGÀY */}
      {activeTab === 'LUNAR_MEMORIALS' && (
        <div className="space-y-5">
          {/* BANNER PHONG TỤC ĐÁM GIỖ 2 NGÀY */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-transparent border border-amber-500/25 text-xs text-amber-950 dark:text-amber-200 space-y-2.5 leading-relaxed shadow-sm">
            <div className="font-bold text-sm sm:text-base flex items-center gap-2 text-amber-900 dark:text-amber-300 font-serif">
              <Info className="w-4 h-4 text-amber-600 shrink-0" /> Phong tục Đám Giỗ truyền thống: Trọn vẹn 2 ngày Âm Lịch
            </div>
            <p>
              Theo nghi lễ cổ truyền người Việt (đặc biệt đậm nét ở phong vị Miền Nam), một kỳ đám giỗ trọn vẹn luôn diễn ra trong <b>2 ngày tính theo Âm lịch</b>:
            </p>
            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-white/80 dark:bg-zinc-900/80 border border-amber-600/20 shadow-sm space-y-1">
                <span className="font-bold text-amber-800 dark:text-amber-400 block text-xs">
                  🍗 1️⃣ Ngày 1: Lễ Tiên Thường (Ngày Dưới / Trước Ngày Mất)
                </span>
                <span className="text-muted-foreground text-[11px] block leading-relaxed">
                  Là <b>ngày liền trước ngày mất theo Âm lịch</b>. Con cháu họ hàng tề tựu đông đủ từ trưa hoặc chiều, cùng nhau làm mâm cỗ Tiên Thường dâng cúng, thỉnh mời tổ tiên và hương hồn người đã khuất về sum họp gia đình.
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-white/80 dark:bg-zinc-900/80 border border-amber-600/20 shadow-sm space-y-1">
                <span className="font-bold text-zinc-900 dark:text-zinc-100 block text-xs">
                  🕯️ 2️⃣ Ngày 2: Lễ Chính Kỵ (Ngày Trên / Đúng Ngày Mất)
                </span>
                <span className="text-muted-foreground text-[11px] block leading-relaxed">
                  Là <b>đúng ngày mất theo Âm lịch</b>. Sáng ngày này làm lễ cúng chính kỵ trang nghiêm, thắp hương tưởng niệm, khấn nguyện gia phong bình an và con cháu thụ lộc.
                </span>
              </div>
            </div>
            <p className="text-muted-foreground text-[11px] italic pt-1">
              *Hệ thống tự động tính toán chính xác cả 2 ngày Âm lịch (xử lý chuẩn xác các tháng thiếu, tháng đủ và năm nhuận) cùng ngày Dương lịch tương ứng hàng năm.
            </p>
          </div>

          {/* TOOLBAR LỊCH GIỖ */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3 rounded-2xl border shadow-sm">
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                value={memorialQuery}
                onChange={(e) => setMemorialQuery(e.target.value)}
                placeholder="Tìm tên người đã khuất…"
                className="w-full px-3 py-1.5 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>
            <div className="flex items-center gap-2 text-xs self-end sm:self-center">
              <span className="text-muted-foreground font-medium">Tính ngày giỗ năm:</span>
              <select
                value={memorialYear}
                onChange={(e) => setMemorialYear(Number(e.target.value))}
                className="px-3 py-1.5 rounded-xl border bg-transparent text-sm font-semibold focus:outline-none cursor-pointer"
              >
                {[-1, 0, 1, 2].map((offset) => {
                  const y = new Date().getFullYear() + offset;
                  return <option key={y} value={y}>Năm {y}</option>;
                })}
              </select>
            </div>
          </div>

          {filteredMemorials.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground text-sm bg-card rounded-2xl border p-8">
              Chưa có thông tin ngày mất của người đã khuất nào trên cây gia phả.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMemorials.map((mem) => {
                const isTodayDay1 = mem.status === 'TODAY' && mem.activeMemorialDay === 1;
                const isTodayDay2 = mem.status === 'TODAY' && mem.activeMemorialDay === 2;
                const isTomorrow = mem.status === 'TOMORROW';
                const isPassed = mem.status === 'PASSED';

                return (
                  <div
                    key={mem.personId}
                    className={`border rounded-2xl p-4 sm:p-5 transition-all bg-card shadow-sm ${
                      isTodayDay1 || isTodayDay2
                        ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-500/[0.03]'
                        : isTomorrow
                        ? 'border-amber-500 ring-1 ring-amber-500/20 bg-amber-500/[0.03]'
                        : 'border-amber-200/60 dark:border-zinc-800 hover:border-amber-400'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-base font-serif text-zinc-900 dark:text-zinc-100">{mem.fullName}</span>
                          {mem.person.generation && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                              Đời {mem.person.generation}
                            </span>
                          )}
                          <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-600/15">
                            Kỳ đám giỗ 2 ngày
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Ngày mất gốc (Dương lịch): <b>{mem.deathSolarFormatted}</b> (Âm lịch: <b>{mem.lunarDeathFormatted}</b>)
                        </div>
                      </div>
                      <div className="shrink-0">
                        {isTodayDay1 ? (
                          <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-600 text-white shadow animate-pulse inline-flex items-center gap-1">
                            🔥 Hôm nay: Ngày 1 — Cúng Tiên Thường
                          </span>
                        ) : isTodayDay2 ? (
                          <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-600 text-white shadow animate-pulse inline-flex items-center gap-1">
                            🔥 Hôm nay: Ngày 2 — Cúng Chính Kỵ
                          </span>
                        ) : isTomorrow ? (
                          <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-600 text-white shadow inline-flex items-center gap-1">
                            ⚡ Ngày mai bắt đầu đám giỗ
                          </span>
                        ) : isPassed ? (
                          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-zinc-400/20 text-zinc-500">
                            Đã qua năm {memorialYear}
                          </span>
                        ) : (
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                            {mem.statusText}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 2 NGÀY CHI TIẾT */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t text-xs">
                      <div className={`p-3.5 rounded-xl border space-y-1.5 transition-all ${isTodayDay1 ? 'bg-amber-500/20 border-amber-500 ring-2 ring-amber-500/30' : 'bg-amber-500/10 border-amber-500/20'}`}>
                        <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between">
                          <span className="flex items-center gap-1"><span>🍗</span> 1️⃣ Ngày 1: Lễ Tiên Thường</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300">Trước ngày mất</span>
                        </div>
                        <div className="text-sm font-semibold text-amber-800 dark:text-amber-300">{mem.day1LunarText}</div>
                        <div className="text-muted-foreground text-[11px]">Dương lịch năm {memorialYear}: <b className="text-foreground">{mem.day1SolarFormatted}</b></div>
                      </div>
                      <div className={`p-3.5 rounded-xl border space-y-1.5 transition-all ${isTodayDay2 ? 'bg-amber-500/20 border-amber-500 ring-2 ring-amber-500/30' : 'bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800'}`}>
                        <div className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center justify-between">
                          <span className="flex items-center gap-1"><span>🕯️</span> 2️⃣ Ngày 2: Lễ Chính Kỵ</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">Đúng ngày mất</span>
                        </div>
                        <div className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{mem.day2LunarText}</div>
                        <div className="text-muted-foreground text-[11px]">Dương lịch năm {memorialYear}: <b className="text-foreground">{mem.day2SolarFormatted}</b></div>
                      </div>
                    </div>

                    {canManage && (
                      <div className="flex justify-end mt-3">
                        <button
                          onClick={() => createEventFromMemorial(mem)}
                          className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:text-amber-800 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Tạo sự kiện gia đình cho kỳ đám giỗ này (2 ngày)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL XEM CHI TIẾT SỰ KIỆN (THIỆP BÁO TIN GIA TỘC) */}
      <AnimatePresence>
        {selected && (() => {
          const Meta = EVENT_META[selected.eventType] ?? EVENT_META.OTHER;
          const lunar = convertSolarToLunar(new Date(selected.eventDate));
          const cleanLunar = formatCleanLunarDate(lunar);
          const { dayOfWeek, solarFormatted } = getEventDateParts(selected.eventDate);
          const parsedMem = parseMemorialDescription(selected.description);

          return (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelected(null)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                onClick={(ev) => ev.stopPropagation()}
                className="bg-card w-full max-w-lg rounded-3xl border border-amber-500/30 p-6 sm:p-7 relative shadow-2xl space-y-5"
              >
                <button
                  onClick={() => setSelected(null)}
                  className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-full hover:bg-muted"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* THẺ ĐẦU THIỆP */}
                <div className="flex items-start gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${Meta.cls}`}>
                    <Meta.icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-600/20">
                      {displayType(selected)}
                    </div>
                    <h3 className="mt-1 text-xl font-bold font-serif text-foreground leading-snug">
                      {selected.title}
                    </h3>
                  </div>
                </div>

                {/* KHỐI THỜI GIAN & ĐỊA ĐIỂM */}
                <div className="p-4 rounded-2xl bg-amber-500/[0.07] border border-amber-500/20 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Dương lịch: <b>{dayOfWeek}, {solarFormatted}</b>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm shrink-0">🌙</span>
                    <span>
                      Âm lịch: <b className="text-amber-800 dark:text-amber-300">{cleanLunar}</b>
                    </span>
                  </div>
                  {selected.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                      <span>
                        Địa điểm: <b>{selected.location}</b>
                      </span>
                    </div>
                  )}
                </div>

                {/* CHI TIẾT ĐÁM GIỖ 2 NGÀY NẾU CÓ */}
                {parsedMem.is2DayMemorial && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                      <span>🏮</span> Lịch trình đám giỗ 2 ngày trọn vẹn
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1">
                        <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between">
                          <span>🍗 Ngày 1: Tiên Thường</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300">
                            Ngày dưới
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                          {parsedMem.day1?.lunarText}
                        </div>
                        {parsedMem.day1?.solarFormatted && (
                          <div className="text-[11px] text-muted-foreground">
                            Dương lịch: <b className="text-foreground">{parsedMem.day1.solarFormatted}</b>
                          </div>
                        )}
                        <p className="text-[10px] text-muted-foreground italic pt-1">
                          Con cháu sum họp, làm mâm cỗ Tiên Thường cúng thỉnh người đã khuất.
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-zinc-500/[0.07] border border-zinc-300 dark:border-zinc-800 space-y-1">
                        <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
                          <span>🕯️ Ngày 2: Chính Kỵ</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                            Ngày trên
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                          {parsedMem.day2?.lunarText}
                        </div>
                        {parsedMem.day2?.solarFormatted && (
                          <div className="text-[11px] text-muted-foreground">
                            Dương lịch: <b className="text-foreground">{parsedMem.day2.solarFormatted}</b>
                          </div>
                        )}
                        <p className="text-[10px] text-muted-foreground italic pt-1">
                          Lễ cúng chính kỵ trang nghiêm, thắp hương tưởng niệm ngày mất.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* MÔ TẢ NẾU KHÔNG PHẢI MEMORIAL HOẶC CÓ THÊM THÔNG TIN */}
                {!parsedMem.is2DayMemorial && selected.description && (
                  <div className="space-y-1 text-xs sm:text-sm">
                    <span className="font-semibold text-muted-foreground block">Mô tả sự kiện:</span>
                    <p className="whitespace-pre-line leading-relaxed bg-muted/30 p-3 rounded-xl border border-border">
                      {selected.description}
                    </p>
                  </div>
                )}

                {/* HÀNG NÚT THAO TÁC */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
                  {/* NÚT SAO CHÉP GỬI ZALO (OPTION 1) */}
                  <button
                    onClick={() => handleCopyZalo(selected)}
                    className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-600/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {copiedZalo ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span>{copiedZalo ? 'Đã chép nội dung!' : 'Sao chép tin báo giỗ gửi Zalo'}</span>
                  </button>

                  {canManage && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openForm(selected)}
                        className="px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-muted"
                      >
                        <Edit className="w-3.5 h-3.5" /> Sửa
                      </button>
                      <button
                        onClick={() => remove(selected.id)}
                        className="px-3 py-2 rounded-xl border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Xóa
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* MODAL THÊM / SỬA SỰ KIỆN */}
      <AnimatePresence>
        {formOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setFormOpen(false)}>
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(ev) => ev.stopPropagation()}
              onSubmit={handleSubmit(submit)}
              className="bg-card w-full max-w-lg mx-auto my-8 rounded-3xl border border-amber-500/30 p-6 sm:p-7 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-2 border-b">
                <h3 className="font-bold font-serif text-lg text-foreground">
                  {editing ? 'Chỉnh sửa sự kiện' : 'Thêm sự kiện gia đình mới'}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="p-1 rounded-full text-zinc-400 hover:text-zinc-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">Tiêu đề sự kiện *</label>
                <input
                  {...register('title', { required: true })}
                  placeholder="Ví dụ: Đám giỗ cụ Tổ, Họp mặt đầu năm, Tất niên dòng họ…"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">Loại sự kiện</label>
                  <select {...register('eventType')} className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm cursor-pointer focus:outline-none">
                    {Object.entries(EVENT_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">Địa điểm</label>
                  <input
                    {...register('location')}
                    placeholder="Nhà thờ họ, từ đường, nhà trưởng tộc…"
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
              </div>

              {watch('eventType') === 'OTHER' && (
                <div>
                  <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">Tên loại sự kiện khác</label>
                  <input
                    {...register('customType')}
                    placeholder="Tên loại sự kiện tùy chỉnh…"
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">
                  Ngày diễn ra (Âm lịch sẽ tự động hiển thị tương ứng) *
                </label>
                <LunarDatePicker value={dateVal} onChange={setDateVal} />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">
                  Mô tả chi tiết / Lịch trình nghi lễ
                </label>
                <textarea
                  {...register('description')}
                  rows={3}
                  placeholder="Ghi chú về chuẩn bị mâm cỗ, giờ cúng, liên hệ người phụ trách…"
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm resize-none focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border font-semibold text-sm cursor-pointer hover:bg-muted transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-semibold text-sm cursor-pointer shadow transition-all"
                >
                  Lưu sự kiện
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * THẺ SỰ KIỆN HERITAGE ĐƯỢC THIẾT KẾ LẠI THEO PHONG CÁCH WARM AMBER & GOLD
 */
function HeritageEventCard({
  e,
  onClick,
  canManage,
  onEdit,
  onDelete,
  onShareZalo,
}: {
  e: EventItem;
  onClick: () => void;
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onShareZalo: () => void;
}) {
  const Meta = EVENT_META[e.eventType] ?? EVENT_META.OTHER;
  const solarDate = new Date(e.eventDate);
  const lunar = convertSolarToLunar(solarDate);
  const cleanLunar = formatCleanLunarDate(lunar);
  const shortLunar = formatLunarShort(lunar);
  const { dayNum, monthNum, yearNum, dayOfWeek } = getEventDateParts(e.eventDate);

  // Time diff calculation
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(e.eventDate);
  targetDate.setHours(0, 0, 0, 0);
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  const isToday = diffDays === 0;
  const isTomorrow = diffDays === 1;
  const isUpcoming = diffDays > 1;

  // Smart 2-day memorial parsing
  const parsedMem = parseMemorialDescription(e.description);

  return (
    <li
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md bg-card ${
        isToday
          ? 'border-rose-500/70 ring-2 ring-rose-500/20 bg-rose-500/[0.02]'
          : isTomorrow
          ? 'border-amber-500/70 ring-1 ring-amber-500/20 bg-amber-500/[0.02]'
          : 'border-amber-200/60 dark:border-zinc-800 hover:border-amber-400/80 dark:hover:border-amber-600/60'
      }`}
    >
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row items-start gap-4">
        {/* HERITAGE DATE BLOCK */}
        <div className="shrink-0 w-full sm:w-28 flex sm:flex-col items-center justify-between sm:justify-center p-3 rounded-xl bg-gradient-to-b from-amber-500/10 via-amber-500/[0.05] to-transparent border border-amber-500/20 text-center">
          <div className="flex sm:flex-col items-center gap-1.5 sm:gap-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
              {dayOfWeek}
            </span>
            <span className="text-3xl sm:text-4xl font-black font-serif text-zinc-900 dark:text-zinc-100 leading-none sm:my-1">
              {dayNum}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              Th{monthNum} · {yearNum}
            </span>
          </div>
          <div className="mt-0 sm:mt-2 pt-0 sm:pt-2 sm:border-t sm:border-amber-500/20 w-full">
            <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-600/20 whitespace-nowrap">
              🌙 {shortLunar}
            </span>
          </div>
        </div>

        {/* MAIN BODY CONTENT */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold ${Meta.cls}`}>
                <Meta.icon className="w-3.5 h-3.5" />
                <span>{e.eventType === 'OTHER' && e.customType ? e.customType : Meta.label}</span>
              </span>
              {parsedMem.is2DayMemorial && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-600/20">
                  Lễ giỗ 2 ngày cổ truyền
                </span>
              )}
            </div>

            {/* STATUS BADGE */}
            <div>
              {isToday ? (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-600 text-white shadow-sm animate-pulse inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" /> Hôm nay
                </span>
              ) : isTomorrow ? (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-600 text-white shadow-sm inline-flex items-center gap-1">
                  ⚡ Ngày mai
                </span>
              ) : isUpcoming ? (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Còn {diffDays} ngày
                </span>
              ) : (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-500">
                  Đã diễn ra
                </span>
              )}
            </div>
          </div>

          <h3 className="font-bold text-base sm:text-lg font-serif text-foreground group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
            {e.title}
          </h3>

          {/* Lunar Date clean text */}
          <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-2">
            <span>Âm lịch: <b className="text-amber-800 dark:text-amber-300 font-semibold">{cleanLunar}</b></span>
            {e.location && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-red-500 shrink-0" />
                  <span className="font-medium text-foreground">{e.location}</span>
                </span>
              </>
            )}
          </div>

          {/* SMART 2-DAY MEMORIAL MINI-GRID */}
          {parsedMem.is2DayMemorial ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2.5 pt-2.5 border-t border-amber-500/15">
              <div className="p-2.5 rounded-xl bg-amber-500/[0.07] border border-amber-500/20 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-amber-900 dark:text-amber-200">
                  <span className="flex items-center gap-1.5">
                    <span>🍗</span> Ngày 1 — Tiên Thường
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300">
                    Ngày dưới
                  </span>
                </div>
                <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {parsedMem.day1?.lunarText}
                </div>
                {parsedMem.day1?.solarFormatted && (
                  <div className="text-[11px] text-muted-foreground">
                    Dương lịch: <b className="text-foreground">{parsedMem.day1.solarFormatted}</b>
                  </div>
                )}
              </div>

              <div className="p-2.5 rounded-xl bg-zinc-500/[0.05] border border-zinc-300 dark:border-zinc-800 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  <span className="flex items-center gap-1.5">
                    <span>🕯️</span> Ngày 2 — Chính Kỵ
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                    Ngày trên
                  </span>
                </div>
                <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  {parsedMem.day2?.lunarText}
                </div>
                {parsedMem.day2?.solarFormatted && (
                  <div className="text-[11px] text-muted-foreground">
                    Dương lịch: <b className="text-foreground">{parsedMem.day2.solarFormatted}</b>
                  </div>
                )}
              </div>
            </div>
          ) : (
            e.description && (
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                {e.description}
              </p>
            )
          )}

          {/* FOOTER ACTIONS BAR */}
          <div className="pt-2 flex items-center justify-between gap-2 text-xs">
            <button
              onClick={(ev) => {
                ev.stopPropagation();
                onShareZalo();
              }}
              className="text-amber-700 dark:text-amber-400 hover:text-amber-800 hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3 h-3" /> Chia sẻ tin nhắn Zalo
            </button>

            {canManage && (
              <div className="flex items-center gap-2" onClick={(ev) => ev.stopPropagation()}>
                <button
                  onClick={onEdit}
                  className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                  title="Sửa sự kiện"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onDelete}
                  className="p-1 text-zinc-400 hover:text-rose-600 cursor-pointer"
                  title="Xóa sự kiện"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
