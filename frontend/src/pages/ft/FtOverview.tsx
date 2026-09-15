import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  GitBranch,
  Users,
  Megaphone,
  Star,
  ChevronRight,
  Calendar,
  Share2,
  BookOpen,
  MailPlus,
  HeartHandshake,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import { useAuthStore, roleIn } from '../../services/authStore';
import MilestoneTimeline from '../../components/MilestoneTimeline';
import { calculateMemorialInfo } from '../../utils/lunar';

export default function FtOverview() {
  const { ftId } = useParams();
  const user = useAuthStore((s) => s.user);
  const [tree, setTree] = useState<any>(null);
  const [news, setNews] = useState<any[]>([]);
  const [persons, setPersons] = useState<any[]>([]);
  const role = roleIn(user, ftId!);
  const canManage = role === 'ADMIN' || role === 'OWNER';

  useEffect(() => {
    if (!ftId) return;
    api
      .get(`/family-trees/${ftId}`)
      .then((r) => setTree(r.data))
      .catch(() => setTree(null));
    api
      .get(`/family-trees/${ftId}/news`)
      .then((r) => setNews(r.data))
      .catch(() => setNews([]));
    api
      .get(`/family-trees/${ftId}/persons`)
      .then((r) => setPersons(r.data))
      .catch(() => setPersons([]));
  }, [ftId]);

  // Badge "mới" theo lần đọc gần nhất (localStorage)
  const lastRead = localStorage.getItem(`giapha_news_read_${ftId}`);
  const publishedNews = news.filter((n) => n.published);
  const freshCount = lastRead
    ? publishedNews.filter((n) => new Date(n.publishedAt || n.createdAt) > new Date(lastRead)).length
    : publishedNews.length;

  // Thống kê phả hệ chuyên sâu
  const genealogyStats = useMemo(() => {
    const total = persons.length;
    let maxGen = 1;
    let male = 0;
    let female = 0;
    let deceased = 0;
    let claimed = 0;

    persons.forEach((p) => {
      if (p.generation && p.generation > maxGen) maxGen = p.generation;
      if (p.gender === 'MALE') male++;
      else if (p.gender === 'FEMALE') female++;
      if (p.isDead || p.deathDate) deceased++;
      if (p.accountStatus === 'CLAIMED') claimed++;
    });

    const living = total - deceased;
    const claimRate = total > 0 ? Math.round((claimed / total) * 100) : 0;

    return {
      total,
      maxGen,
      male,
      female,
      deceased,
      living,
      claimed,
      claimRate,
    };
  }, [persons]);

  // Upcoming memorials calculation (next 45 days)
  const upcomingMemorials = useMemo(() => {
    const deceased = persons.filter((p) => p.isDead || p.deathDate);
    const list: any[] = [];
    const currentYear = new Date().getFullYear();

    deceased.forEach((p) => {
      if (!p.deathDate) return;
      const mem = calculateMemorialInfo(p, currentYear);
      if (
        mem &&
        (mem.status === 'TODAY' ||
          mem.status === 'TOMORROW' ||
          (mem.daysRemaining >= 0 && mem.daysRemaining <= 45))
      ) {
        list.push({ ...mem, person: p });
      }
    });

    return list.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [persons]);

  // Sao chép tin báo giỗ nhanh gửi qua Zalo / Nhóm gia đình
  const copyZaloMemorial = (mem: any) => {
    const text =
      `🕯️ THÔNG BÁO LỄ GIỖ GIA TỘC (${tree?.name || 'Gia Phả'})\n` +
      `Kính báo con cháu tề tựu dâng hương tưởng niệm:\n` +
      `👤 Cụ: ${mem.fullName} (Đời thứ ${mem.person?.generation || 1})\n` +
      `🍗 Ngày 1: Tiên Thường (Ngày dưới) — ${mem.day1LunarText} (Dương lịch: ${mem.day1SolarFormatted})\n` +
      `🕯️ Ngày 2: Chính Kỵ (Ngày mất) — ${mem.day2LunarText} (Dương lịch: ${mem.day2SolarFormatted})\n` +
      `Xin kính mời toàn thể con cháu thu xếp thời gian về dâng hương tưởng nhớ tiền nhân!`;

    navigator.clipboard.writeText(text);
    toast.success('Đã sao chép tin nhắn giỗ gửi Zalo gia đình!');
  };

  // Ký tự đầu dòng họ
  const surnameInitial = (tree?.surname || tree?.name || 'G')[0]?.toUpperCase();

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-6xl mx-auto space-y-8">
      {/* 🌟 HERO BANNER DI SẢN: TÔNG ĐƯỜNG GIA TỘC */}
      <div className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-950/95 via-amber-900/80 to-zinc-950 text-amber-50 p-6 md:p-10 shadow-xl relative overflow-hidden">
        {/* Lớp ảnh bìa mờ nếu có */}
        {tree?.coverImage && (
          <img
            src={tree.coverImage}
            alt={tree.name}
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-overlay pointer-events-none"
          />
        )}

        {/* Quầng sáng trang trí */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 md:gap-6">
            {/* Huy hiệu dòng họ (Ancestral Crest) */}
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700 border-2 border-amber-300/40 text-white font-serif font-bold text-2xl md:text-3xl flex items-center justify-center shadow-lg shrink-0">
              {surnameInitial}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/25 text-amber-200 border border-amber-400/30">
                  {tree?.surname ? `Họ ${tree.surname}` : 'Gia Tộc'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/40 text-amber-200/80 border border-white/10">
                  {tree?.privacy === 'PUBLIC'
                    ? '🌍 Công khai'
                    : tree?.privacy === 'FAMILY_ONLY'
                    ? '🔒 Nội bộ dòng họ'
                    : '🛡️ Riêng tư'}
                </span>
                <span className="text-xs text-amber-200/70">
                  Vai trò của bạn: <b className="text-amber-300">{role}</b>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-serif tracking-tight text-white drop-shadow-sm">
                {tree?.name ?? 'Đang tải gia phả...'}
              </h1>

              {/* Câu đối gia huấn */}
              <p className="text-xs sm:text-sm text-amber-100/80 italic font-serif max-w-2xl">
                “Cây có cội mới trổ cành xanh lá · Nước có nguồn mới bủa khắp rạch sông”
              </p>

              {/* Mô tả hoặc nguồn gốc */}
              {tree?.description && (
                <p className="text-xs text-amber-200/70 line-clamp-2 max-w-2xl pt-1">
                  {tree.description}
                </p>
              )}
            </div>
          </div>

          {/* Nút hành động nhanh trên banner */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full md:w-auto">
            <Link
              to={`/f/${ftId}/tree`}
              className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs md:text-sm font-bold shadow-lg shadow-amber-600/30 transition-all active:scale-[0.98]"
            >
              <GitBranch className="w-4 h-4" /> Mở Cây Phả Hệ
            </Link>
            {canManage && (
              <Link
                to={`/f/${ftId}/invitations`}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 transition-colors"
                title="Mời người thân vào cây"
              >
                <MailPlus className="w-4 h-4" /> Mời Người Thân
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 📊 HỆ THỐNG 4 THẺ THỐNG KÊ PHẢ HỆ CHUYÊN SÂU */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {/* Thẻ 1: Quy mô & Độ sâu thế hệ */}
        <Link
          to={`/f/${ftId}/tree`}
          className="rounded-2xl border border-border/80 bg-card p-5 hover:border-amber-500/40 hover:shadow-md transition-all group block"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Bề dày Thế hệ</span>
            <GitBranch className="w-4 h-4 text-amber-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold font-serif mt-3 text-zinc-900 dark:text-zinc-100">
            {genealogyStats.total} <span className="text-sm font-sans font-normal text-muted-foreground">nhân vật</span>
          </div>
          <div className="text-xs text-amber-700 dark:text-amber-400 font-semibold mt-1">
            Ghi chép qua {genealogyStats.maxGen} thế hệ (Đời 1 → {genealogyStats.maxGen})
          </div>
        </Link>

        {/* Thẻ 2: Cơ cấu gia tộc */}
        <Link
          to={`/f/${ftId}/tree`}
          className="rounded-2xl border border-border/80 bg-card p-5 hover:border-sky-500/40 hover:shadow-md transition-all group block"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Cơ cấu Gia tộc</span>
            <Users className="w-4 h-4 text-sky-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold font-serif mt-3 text-zinc-900 dark:text-zinc-100">
            {genealogyStats.male} Nam <span className="text-muted-foreground font-normal text-lg">·</span> {genealogyStats.female} Nữ
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Cân đối sinh sôi và phối ngẫu trong dòng tộc
          </div>
        </Link>

        {/* Thẻ 3: Phụng thờ & Tiếp nối */}
        <Link
          to={`/f/${ftId}/events?tab=memorials`}
          className="rounded-2xl border border-border/80 bg-card p-5 hover:border-rose-500/40 hover:shadow-md transition-all group block"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Phụng thờ & Tiếp nối</span>
            <Star className="w-4 h-4 text-rose-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold font-serif mt-3 text-zinc-900 dark:text-zinc-100">
            {genealogyStats.deceased} <span className="text-sm font-sans font-normal text-muted-foreground">tiền nhân</span>
          </div>
          <div className="text-xs text-rose-700 dark:text-rose-400 font-medium mt-1">
            Hương khói phụng tự · {genealogyStats.living} con cháu tiếp nối
          </div>
        </Link>

        {/* Thẻ 4: Gắn kết con cháu */}
        <Link
          to={`/f/${ftId}/members`}
          className="rounded-2xl border border-border/80 bg-card p-5 hover:border-emerald-500/40 hover:shadow-md transition-all group block"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Kết nối Con cháu</span>
            <HeartHandshake className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold font-serif mt-3 text-zinc-900 dark:text-zinc-100">
            {genealogyStats.claimed} <span className="text-sm font-sans font-normal text-muted-foreground">nhận diện ({genealogyStats.claimRate}%)</span>
          </div>
          {/* Thanh tiến độ nhận diện */}
          <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(genealogyStats.claimRate, 100)}%` }}
            />
          </div>
        </Link>
      </div>

      {/* 🚀 BẢNG PHÍM TẮT HÀNH ĐỘNG NHANH (LAUNCHPAD) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to={`/f/${ftId}/tree`}
          className="flex items-center gap-3 p-3.5 rounded-2xl border border-border/70 bg-card hover:bg-amber-500/[0.04] hover:border-amber-500/30 transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <GitBranch className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">Cây Phả Hệ Trực Quan</div>
            <div className="text-[11px] text-muted-foreground truncate">Khám phá sơ đồ thế hệ 2D/3D</div>
          </div>
        </Link>

        <Link
          to={`/f/${ftId}/events?tab=memorials`}
          className="flex items-center gap-3 p-3.5 rounded-2xl border border-border/70 bg-card hover:bg-amber-500/[0.04] hover:border-amber-500/30 transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Calendar className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">Lịch Giỗ & Cúng Bái</div>
            <div className="text-[11px] text-muted-foreground truncate">Tra cứu Tiên Thường & Chính Kỵ</div>
          </div>
        </Link>

        <a
          href="#milestones"
          className="flex items-center gap-3 p-3.5 rounded-2xl border border-border/70 bg-card hover:bg-amber-500/[0.04] hover:border-amber-500/30 transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">Sử Ký Gia Tộc</div>
            <div className="text-[11px] text-muted-foreground truncate">Xem cột mốc son qua các đời</div>
          </div>
        </a>

        <Link
          to={`/f/${ftId}/invitations`}
          className="flex items-center gap-3 p-3.5 rounded-2xl border border-border/70 bg-card hover:bg-amber-500/[0.04] hover:border-amber-500/30 transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MailPlus className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">Mời Người Thân</div>
            <div className="text-[11px] text-muted-foreground truncate">Gửi link kết nối con cháu</div>
          </div>
        </Link>
      </div>

      {/* 🕯️ ĐÁM GIỖ SẮP TỚI: CHU KỲ 2 NGÀY ÂM LỊCH TRUYỀN THỐNG */}
      {upcomingMemorials.length > 0 && (
        <div className="rounded-3xl border border-amber-500/25 bg-amber-500/[0.04] dark:bg-amber-500/[0.06] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="font-bold text-sm uppercase tracking-wider text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-600 fill-amber-600" />
                🕯️ Đám Giỗ Sắp Tới Trong Dòng Họ (Chu Kỳ 2 Ngày Âm Lịch)
              </h2>
              <p className="text-xs text-muted-foreground">
                Phong tục cúng giỗ: Ngày 1 Tiên Thường (ngày dưới) & Ngày 2 Chính Kỵ (ngày mất)
              </p>
            </div>
            <Link
              to={`/f/${ftId}/events?tab=memorials`}
              className="text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline flex items-center gap-1 self-start sm:self-auto"
            >
              Xem toàn bộ lịch giỗ cả năm <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {upcomingMemorials.slice(0, 4).map((mem) => (
              <div
                key={mem.personId}
                className="bg-card p-4 rounded-2xl border border-amber-500/20 shadow-sm flex flex-col justify-between gap-3 hover:border-amber-500/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <span className="truncate">{mem.fullName}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold shrink-0">
                        Đời thứ {mem.person?.generation || 1}
                      </span>
                    </div>

                    {/* Chi tiết 2 ngày cúng */}
                    <div className="space-y-1.5 text-xs pt-1">
                      <div className="flex items-center gap-1.5 text-amber-900 dark:text-amber-200">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 shrink-0">
                          N1: Tiên Thường
                        </span>
                        <span className="font-medium truncate">{mem.day1LunarText}</span>
                        <span className="text-[11px] text-muted-foreground shrink-0">({mem.day1SolarFormatted})</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-rose-900 dark:text-rose-200">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-800 dark:text-rose-300 shrink-0">
                          N2: Chính Kỵ
                        </span>
                        <span className="font-medium truncate">{mem.day2LunarText}</span>
                        <span className="text-[11px] text-muted-foreground shrink-0">({mem.day2SolarFormatted})</span>
                      </div>
                    </div>
                  </div>

                  {/* Trạng thái đếm ngược */}
                  <div className="shrink-0">
                    {mem.status === 'TODAY' ? (
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-rose-600 text-white animate-pulse shadow-sm">
                        {mem.activeMemorialDay === 1 ? 'Hôm nay: Ngày 1' : 'Hôm nay: Ngày 2'}
                      </span>
                    ) : mem.status === 'TOMORROW' ? (
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-600 text-white shadow-sm">
                        Ngày mai: Ngày 1
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                        Còn {mem.daysRemaining} ngày
                      </span>
                    )}
                  </div>
                </div>

                {/* Nút sao chép tin nhắn giỗ Zalo */}
                <div className="pt-2 border-t border-border/50 flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground italic">
                    Chuẩn bị mâm cỗ dâng tổ tiên
                  </span>
                  <button
                    onClick={() => copyZaloMemorial(mem)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/15 transition-colors"
                    title="Sao chép tin báo giỗ gửi nhóm Zalo gia đình"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Báo giỗ Zalo
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 📢 BẢN TIN DÒNG TỘC & THÔNG BÁO MỚI */}
      <div className="rounded-3xl border border-border/80 bg-card p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="font-bold text-sm uppercase tracking-wider text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-amber-500" /> Bản Tin & Thông Báo Dòng Tộc
              {freshCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                  {freshCount} tin mới
                </span>
              )}
            </h2>
            <p className="text-xs text-muted-foreground">
              Cập nhật tin vui, việc họ, và các sinh hoạt chung của con cháu
            </p>
          </div>
          <Link
            to={`/f/${ftId}/news`}
            className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1"
          >
            Xem tất cả tin tức <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {publishedNews.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-xs">
            Chưa có thông báo mới nào được đăng tải.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {publishedNews.slice(0, 3).map((n) => (
              <Link
                key={n.id}
                to={`/f/${ftId}/news`}
                className="p-4 rounded-2xl border border-border/60 hover:border-amber-500/30 hover:bg-black/[0.01] dark:hover:bg-white/[0.01] transition-all flex flex-col justify-between space-y-2 group"
              >
                <div className="space-y-1.5">
                  {n.coverImage && (
                    <div className="w-full h-24 rounded-xl overflow-hidden mb-2 bg-zinc-100 dark:bg-zinc-800">
                      <img src={n.coverImage} alt={n.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    </div>
                  )}
                  <h3 className="font-semibold text-sm line-clamp-2 text-zinc-900 dark:text-zinc-100 group-hover:text-amber-600 transition-colors">
                    {n.title}
                  </h3>
                </div>
                <div className="text-[11px] text-muted-foreground flex items-center justify-between pt-2 border-t border-border/40">
                  <span>{new Date(n.publishedAt || n.createdAt).toLocaleDateString('vi-VN')}</span>
                  <span className="text-amber-600 font-medium group-hover:translate-x-0.5 transition-transform">Đọc tiếp →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* 🌟 CỘT MỐC LỊCH SỬ DÒNG HỌ (SỬ KÝ GIA TỘC) */}
      <MilestoneTimeline ftId={ftId!} canManage={canManage} />
    </div>
  );
}
