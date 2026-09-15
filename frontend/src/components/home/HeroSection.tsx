import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TreePine, UserPlus, ArrowRight, ShieldCheck, CalendarHeart, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../services/authStore';
import HeritageWomanVisual from './HeritageWomanVisual';

export default function HeroSection() {
  const { isAuthenticated } = useAuthStore();

  return (
    <section className="relative overflow-hidden pt-8 pb-16 md:pt-14 md:pb-24">
      {/* ========================================================
          SUBTLE HERO BACKGROUND ACCENT (Ambient Glow & Tree Metaphor)
          ======================================================== */}
      <div 
        className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center opacity-40 dark:opacity-25"
        aria-hidden="true"
      >
        <div className="h-[460px] w-[680px] rounded-full bg-gradient-to-tr from-amber-500/15 via-orange-500/10 to-transparent blur-3xl" />
        <svg 
          className="absolute h-full w-full stroke-amber-600/10 dark:stroke-amber-400/10" 
          viewBox="0 0 1200 650" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <path 
            d="M600 580 C600 440 450 340 300 280 M600 580 C600 420 750 320 900 260 M600 480 C550 380 480 300 450 190 M600 480 C650 380 720 300 750 190" 
            strokeWidth="1.5" 
            strokeLinecap="round" 
            strokeDasharray="4 6"
          />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* ========================================================
              LEFT COLUMN (50% on Desktop): HEADLINE, STORY & SMART CTAS
              ======================================================== */}
          <div className="lg:col-span-6 text-center lg:text-left space-y-6">
            {/* Heritage Pill Badge */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 dark:bg-amber-400/10 border border-amber-600/20 text-amber-800 dark:text-amber-300 text-xs sm:text-sm font-medium shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Không gian gìn giữ cội nguồn &amp; ký ức gia tộc Việt</span>
            </motion.div>

            {/* Hero Main Headline */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="space-y-3"
            >
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.18] sm:leading-[1.15]">
                <span>Lưu giữ câu chuyện</span>
                <span className="block mt-1 text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 dark:from-amber-400 dark:via-amber-300 dark:to-orange-400">
                  gia đình qua nhiều thế hệ
                </span>
              </h1>

              {/* Supporting Cultural Proverb */}
              <p className="text-sm sm:text-base md:text-lg font-medium text-amber-800/90 dark:text-amber-300/90 italic flex items-center justify-center lg:justify-start gap-2">
                <span className="hidden sm:inline w-6 h-[1.5px] bg-amber-600/40 dark:bg-amber-400/40" />
                <span>"Cây có cội mới trổ cành xanh lá — Nước có nguồn mới chảy xiết thành sông"</span>
              </p>
            </motion.div>

            {/* Storytelling Subtitle */}
            <motion.p 
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto lg:mx-0 leading-relaxed"
            >
              Nơi lưu giữ trang sử dòng họ trang trọng, sắp xếp thứ bậc phả hệ chuẩn phong tục, 
              nhắc nhớ giỗ chạp Tiên Thường ấm cúng và gắn kết con cháu muôn phương về chung một cội.
            </motion.p>

            {/* Smart CTAs */}
            <motion.div 
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4"
            >
              {isAuthenticated ? (
                <>
                  <Link 
                    to="/dashboard" 
                    className="px-6 py-3.5 rounded-xl font-bold text-white bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 dark:from-amber-500 dark:to-amber-600 dark:text-zinc-950 inline-flex items-center gap-2 shadow-lg shadow-amber-600/20 hover:shadow-amber-600/30 transition-all duration-150 active:scale-[0.98]"
                  >
                    <TreePine className="w-5 h-5" /> Vào cây gia phả của bạn
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Link>
                </>
              ) : (
                <>
                  <Link 
                    to="/register" 
                    className="px-6 py-3.5 rounded-xl font-bold text-white bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 dark:from-amber-500 dark:to-amber-600 dark:text-zinc-950 inline-flex items-center gap-2 shadow-lg shadow-amber-600/25 hover:shadow-amber-600/35 transition-all duration-150 active:scale-[0.98]"
                  >
                    <TreePine className="w-5 h-5" /> Khởi tạo Gia phả dòng họ
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Link>
                  <Link 
                    to="/join" 
                    className="px-6 py-3.5 rounded-xl font-semibold border-2 border-amber-600/30 dark:border-amber-400/30 bg-white/80 dark:bg-zinc-900/80 hover:bg-amber-500/10 text-amber-900 dark:text-amber-200 inline-flex items-center gap-2 transition-all duration-150 active:scale-[0.98]"
                  >
                    <UserPlus className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Tham gia bằng Link / Mã mời
                  </Link>
                </>
              )}
            </motion.div>

            {/* Trust Badges */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="pt-6 border-t border-amber-600/15 dark:border-amber-400/15 flex flex-wrap items-center justify-center lg:justify-start gap-y-3 gap-x-5 text-xs sm:text-sm text-muted-foreground"
            >
              <div className="inline-flex items-center gap-1.5 font-medium">
                <CalendarHeart className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Lịch Giỗ 2 Ngày Âm Lịch (Tiên Thường &amp; Chính Kỵ)</span>
              </div>
              <span className="hidden sm:inline text-amber-600/30">•</span>
              <div className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Bảo Mật Gia Phong 3 Lớp</span>
              </div>
              <span className="hidden sm:inline text-amber-600/30">•</span>
              <div className="inline-flex items-center gap-1.5 font-medium">
                <TreePine className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Cây Phả Hệ Đa Thế Hệ Vĩnh Cửu</span>
              </div>
            </motion.div>
          </div>

          {/* ========================================================
              RIGHT COLUMN (50% on Desktop): HERITAGE FAMILY VISUAL
              ======================================================== */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end pt-4 lg:pt-0">
            <HeritageWomanVisual
              src="/images/heritage/heritage-family.webp"
              alt="Đại gia đình sum vầy đọc sổ gia phả bên bàn thờ tiên tổ"
              variant="hero"
              priority={true}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
