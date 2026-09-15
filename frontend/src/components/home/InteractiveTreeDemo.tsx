import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  UserCheck, 
  CalendarHeart, 
  Sparkles, 
  Heart, 
  ShieldCheck,
  Flame
} from 'lucide-react';

interface DemoPerson {
  id: string;
  fullName: string;
  generation: number;
  generationTitle: string;
  birthYear: number;
  deathYear?: number;
  isAlive: boolean;
  lunarDeathDate?: string;
  southernMemorialDate?: string; // Tiên Thường (ngày dưới)
  gender: 'MALE' | 'FEMALE';
  role: string;
  claimedBy?: string;
  bio: string;
  spouseName?: string;
}

const DEMO_PERSONS: DemoPerson[] = [
  {
    id: 'p1',
    fullName: 'Lê Văn Khởi',
    generation: 1,
    generationTitle: 'Đời thứ 1 — Khởi Tổ',
    birthYear: 1895,
    deathYear: 1968,
    isAlive: false,
    lunarDeathDate: '18 tháng 10 Âm lịch',
    southernMemorialDate: '17 tháng 10 Âm lịch (Tiên Thường)',
    gender: 'MALE',
    role: 'Tiền hiền khai hoang mở cõi',
    bio: 'Từ miền Trung di cư vào Bến Tre lập nghiệp đầu thế kỷ 20, dựng cơ nghiệp và mở mang đất ruộng gia đình.',
    spouseName: 'Võ Thị Lụa (1898 - 1974)'
  },
  {
    id: 'p2',
    fullName: 'Lê Văn Phúc',
    generation: 2,
    generationTitle: 'Đời thứ 2 — Trưởng Phái',
    birthYear: 1926,
    deathYear: 2004,
    isAlive: false,
    lunarDeathDate: '06 tháng 03 Âm lịch',
    southernMemorialDate: '05 tháng 03 Âm lịch (Tiên Thường)',
    gender: 'MALE',
    role: 'Trưởng chi dòng họ',
    bio: 'Thầy giáo dạy chữ nho và quốc ngữ, giữ gìn nếp gia phong lễ giáo, chỉ dạy con cháu giữ đạo hiếu.',
    spouseName: 'Nguyễn Thị Lành (1930 - 2012)'
  },
  {
    id: 'p3',
    fullName: 'Lê Hoàng Minh',
    generation: 3,
    generationTitle: 'Đời thứ 3 — Trưởng Nam',
    birthYear: 1958,
    isAlive: true,
    gender: 'MALE',
    role: 'Người bảo quản từ đường',
    bio: 'Kỹ sư nông nghiệp đã về hưu, người khởi xướng việc số hóa toàn bộ tư liệu và hương ước dòng họ.',
    spouseName: 'Trần Thị Mai (1962)'
  },
  {
    id: 'p4',
    fullName: 'Lê Minh Tuấn',
    generation: 4,
    generationTitle: 'Đời thứ 4 — Hậu Duệ',
    birthYear: 1988,
    isAlive: true,
    gender: 'MALE',
    role: 'Cháu đích tôn',
    claimedBy: 'Tài khoản: tuan.le@giapha.vn',
    bio: 'Kỹ sư công nghệ tại TP.HCM, ứng dụng nền tảng GiaPhả để kết nối anh em họ hàng khắp ba miền và hải ngoại.'
  },
  {
    id: 'p5',
    fullName: 'Lê Ngọc Anh',
    generation: 4,
    generationTitle: 'Đời thứ 4 — Hậu Duệ',
    birthYear: 1993,
    isAlive: true,
    gender: 'FEMALE',
    role: 'Cháu gái',
    bio: 'Giảng viên ngữ văn, sưu tầm các câu chuyện truyền ngôn và hình ảnh tư liệu của các cụ tiền nhân.'
  }
];

export default function InteractiveTreeDemo() {
  const [selectedPerson, setSelectedPerson] = useState<DemoPerson>(DEMO_PERSONS[3]); // Mặc định mở người cháu claim
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <section className="py-12 md:py-20 relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-600/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Mô phỏng trải nghiệm thực tế</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-bold font-serif text-foreground tracking-tight">
            Cây Phả Hệ Trực Tuyến Đa Thế Hệ
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
            Trực quan hóa cội rễ huyết thống qua 4 thế hệ. Bấm vào từng nhân vật để khám phá danh phận, 
            lịch cúng giỗ Tiên Thường và huy hiệu tự nhận vị trí <span className="font-semibold text-amber-700 dark:text-amber-400">“Đây là tôi”</span>.
          </p>
        </div>

        {/* Interactive Showcase Container */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Tree Visualization Canvas (7 Cols) */}
          <div className="lg:col-span-7 bg-white/70 dark:bg-zinc-900/60 backdrop-blur-md rounded-3xl border border-amber-600/20 dark:border-amber-400/15 p-5 sm:p-8 shadow-md relative overflow-hidden">
            {/* Minimalist Watermark / Header of Tree */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-amber-600/10 dark:border-amber-400/10 text-xs text-muted-foreground">
              <span className="font-serif italic font-semibold text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Dòng họ Lê — Chi nhánh Bến Tre
              </span>
              <span className="text-zinc-500">Chạm nhân vật để xem chi tiết</span>
            </div>

            {/* Tree Nodes Flow */}
            <div className="flex flex-col items-center gap-6 relative">
              {/* Đời 1: Cụ Khởi Tổ */}
              <div className="flex flex-col items-center">
                <NodeCard 
                  person={DEMO_PERSONS[0]} 
                  isSelected={selectedPerson.id === DEMO_PERSONS[0].id}
                  isHovered={hoveredId === DEMO_PERSONS[0].id}
                  onSelect={() => setSelectedPerson(DEMO_PERSONS[0])}
                  onHover={setHoveredId}
                />
              </div>

              {/* Connecting Line 1 -> 2 */}
              <div className="h-6 w-0.5 bg-gradient-to-b from-amber-600/40 to-amber-600/20" />

              {/* Đời 2: Cụ Phúc */}
              <div className="flex flex-col items-center">
                <NodeCard 
                  person={DEMO_PERSONS[1]} 
                  isSelected={selectedPerson.id === DEMO_PERSONS[1].id}
                  isHovered={hoveredId === DEMO_PERSONS[1].id}
                  onSelect={() => setSelectedPerson(DEMO_PERSONS[1])}
                  onHover={setHoveredId}
                />
              </div>

              {/* Connecting Line 2 -> 3 */}
              <div className="h-6 w-0.5 bg-gradient-to-b from-amber-600/40 to-amber-600/20" />

              {/* Đời 3: Ông Minh */}
              <div className="flex flex-col items-center">
                <NodeCard 
                  person={DEMO_PERSONS[2]} 
                  isSelected={selectedPerson.id === DEMO_PERSONS[2].id}
                  isHovered={hoveredId === DEMO_PERSONS[2].id}
                  onSelect={() => setSelectedPerson(DEMO_PERSONS[2])}
                  onHover={setHoveredId}
                />
              </div>

              {/* Connecting Branch 3 -> 4 (Splits into 2 children) */}
              <div className="w-full flex flex-col items-center">
                <div className="h-4 w-0.5 bg-amber-600/30" />
                {/* Horizontal branch bar */}
                <div className="w-[70%] sm:w-[60%] h-0.5 bg-amber-600/30 relative">
                  <div className="absolute left-0 top-0 h-3 w-0.5 bg-amber-600/30" />
                  <div className="absolute right-0 top-0 h-3 w-0.5 bg-amber-600/30" />
                </div>
              </div>

              {/* Đời 4: Con Cháu */}
              <div className="w-full grid grid-cols-2 gap-3 sm:gap-4 pt-1">
                <NodeCard 
                  person={DEMO_PERSONS[3]} 
                  isSelected={selectedPerson.id === DEMO_PERSONS[3].id}
                  isHovered={hoveredId === DEMO_PERSONS[3].id}
                  onSelect={() => setSelectedPerson(DEMO_PERSONS[3])}
                  onHover={setHoveredId}
                />
                <NodeCard 
                  person={DEMO_PERSONS[4]} 
                  isSelected={selectedPerson.id === DEMO_PERSONS[4].id}
                  isHovered={hoveredId === DEMO_PERSONS[4].id}
                  onSelect={() => setSelectedPerson(DEMO_PERSONS[4])}
                  onHover={setHoveredId}
                />
              </div>
            </div>
          </div>

          {/* Person Detail Inspection Panel (5 Cols) */}
          <div className="lg:col-span-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedPerson.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.25 }}
                className="bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md rounded-3xl border border-amber-600/25 dark:border-amber-400/20 p-6 sm:p-7 shadow-lg relative"
              >
                {/* Header with Generation Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full mb-2">
                      {selectedPerson.generationTitle}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold font-serif text-foreground">
                      {selectedPerson.fullName}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                      {selectedPerson.role}
                    </p>
                  </div>
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm ${
                    selectedPerson.gender === 'MALE' 
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' 
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                  }`}>
                    {selectedPerson.gender === 'MALE' ? 'Nam' : 'Nữ'}
                  </div>
                </div>

                {/* Years & Status */}
                <div className="mt-5 grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-amber-500/5 dark:bg-zinc-800/40 border border-amber-600/10 text-xs sm:text-sm">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Năm sinh:</span>
                    <span className="font-semibold text-foreground">{selectedPerson.birthYear}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Trạng thái:</span>
                    {selectedPerson.isAlive ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Còn sống
                      </span>
                    ) : (
                      <span className="font-semibold text-foreground">
                        Đã mất ({selectedPerson.deathYear})
                      </span>
                    )}
                  </div>
                </div>

                {/* 2-Day Traditional Memorial Cycle (Tiên Thường & Chính Kỵ) */}
                {selectedPerson.southernMemorialDate && (
                  <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 to-orange-500/10 border border-amber-500/30">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-xs sm:text-sm">
                      <CalendarHeart className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>Chu Kỳ Đám Giỗ Truyền Thống (2 Ngày Âm Lịch)</span>
                    </div>
                    <div className="mt-2.5 text-xs space-y-1.5 text-zinc-700 dark:text-zinc-300">
                      <p className="flex justify-between items-center">
                        <strong className="text-amber-800 dark:text-amber-300">1️⃣ Tiên Thường (Ngày dưới):</strong>
                        <span className="font-semibold text-amber-900 dark:text-amber-200">{selectedPerson.southernMemorialDate}</span>
                      </p>
                      <p className="flex justify-between items-center">
                        <strong className="text-rose-800 dark:text-rose-300">2️⃣ Chính Kỵ (Đúng ngày mất):</strong>
                        <span className="font-semibold text-rose-900 dark:text-rose-200">{selectedPerson.lunarDeathDate}</span>
                      </p>
                      <p className="text-[11px] italic text-amber-800/80 dark:text-amber-300/80 pt-1 border-t border-amber-500/20">
                        *Phong tục cổ truyền: Chiều ngày trước (Tiên Thường) nấu nướng dâng cúng thỉnh tổ tiên về sum họp; Sáng hôm sau (Chính Kỵ) tiến hành đại lễ giỗ trang nghiêm.
                      </p>
                    </div>
                  </div>
                )}

                {/* Claimed Status Highlight ("Đây Là Tôi") */}
                {selectedPerson.claimedBy && (
                  <div className="mt-4 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div className="text-xs">
                      <span className="font-bold text-emerald-700 dark:text-emerald-300 block">
                        Đã liên kết vị trí ("Đây là tôi")
                      </span>
                      <span className="text-muted-foreground">{selectedPerson.claimedBy}</span>
                    </div>
                  </div>
                )}

                {/* Spouse Info */}
                {selectedPerson.spouseName && (
                  <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                    <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>Hôn phối: <strong className="text-foreground">{selectedPerson.spouseName}</strong></span>
                  </div>
                )}

                {/* Bio / Story */}
                <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  <span className="font-semibold text-foreground block mb-1">Ghi chép truyền nhân:</span>
                  {selectedPerson.bio}
                </div>

                <div className="mt-5 pt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Bảo mật chuẩn gia phong
                  </span>
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    Hệ thống lưu giữ vĩnh viễn
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

// Sub-component: Individual Person Node Card
function NodeCard({
  person,
  isSelected,
  isHovered,
  onSelect,
  onHover
}: {
  person: DemoPerson;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: () => void;
  onHover: (id: string | null) => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      onMouseEnter={() => onHover(person.id)}
      onMouseLeave={() => onHover(null)}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      className={`relative w-full max-w-[260px] text-left rounded-2xl p-3 sm:p-3.5 transition-all duration-200 border ${
        isSelected
          ? 'bg-amber-500/15 dark:bg-amber-400/15 border-amber-600 dark:border-amber-400 shadow-md ring-2 ring-amber-500/30'
          : isHovered
          ? 'bg-white dark:bg-zinc-800 border-amber-500/40 shadow-sm'
          : 'bg-white/80 dark:bg-zinc-800/80 border-zinc-200/80 dark:border-zinc-700/60 hover:border-amber-500/30'
      }`}
    >
      {/* Mini generation indicator */}
      <div className="flex items-center justify-between gap-1 mb-1">
        <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
          Đời {person.generation}
        </span>
        {person.claimedBy ? (
          <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
            <UserCheck className="w-2.5 h-2.5" /> Tôi
          </span>
        ) : !person.isAlive ? (
          <span className="text-[9px] text-muted-foreground">
            † {person.deathYear}
          </span>
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Còn sống" />
        )}
      </div>

      {/* Name */}
      <h4 className="font-bold text-xs sm:text-sm text-foreground truncate">
        {person.fullName}
      </h4>

      {/* Role */}
      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
        {person.role}
      </p>
    </motion.button>
  );
}
