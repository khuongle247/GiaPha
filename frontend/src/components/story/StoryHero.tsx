import { motion } from 'framer-motion';
import { Sparkles, Heart } from 'lucide-react';

export default function StoryHero({ onOpenMyStory }: { onOpenMyStory: () => void }) {
  return (
    <section className="relative overflow-hidden pt-10 pb-16 md:pt-16 md:pb-24">
      {/* Background Ambient Glow */}
      <div 
        className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center opacity-40 dark:opacity-20"
        aria-hidden="true"
      >
        <div className="h-[460px] w-[640px] rounded-full bg-gradient-to-tr from-amber-500/15 via-orange-500/10 to-transparent blur-3xl" />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Reflective Narrative */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 space-y-6 text-center lg:text-left"
          >
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 dark:bg-amber-400/10 border border-amber-600/20 text-amber-800 dark:text-amber-300 text-xs sm:text-sm font-medium shadow-sm">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Tản mạn về cội nguồn · Về một nếp nhà</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold font-serif tracking-tight text-foreground leading-[1.18] sm:leading-[1.15]">
              Một ngày nào đó,
              <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 dark:from-amber-400 dark:via-amber-300 dark:to-orange-400">
                liệu chúng ta có còn nhớ?
              </span>
            </h1>

            {/* Poetic Subheadline */}
            <div className="space-y-2 text-base sm:text-lg text-muted-foreground leading-relaxed max-w-xl mx-auto lg:mx-0">
              <p className="flex items-center gap-2 justify-center lg:justify-start">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0" />
                <span>Nhớ tên những người đã đi trước.</span>
              </p>
              <p className="flex items-center gap-2 justify-center lg:justify-start">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0" />
                <span>Nhớ ngày cả nhà từng quây quần bên mâm cơm ấm.</span>
              </p>
              <p className="flex items-center gap-2 justify-center lg:justify-start">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0" />
                <span>Nhớ những nếp nhà mà ông bà đã gìn giữ cả một đời.</span>
              </p>
            </div>

            {/* Story Hook Quote */}
            <blockquote className="p-4 rounded-2xl bg-amber-500/5 border-l-4 border-amber-600 dark:border-amber-400 text-xs sm:text-sm text-amber-900 dark:text-amber-200 italic">
              “Có những thứ nếu hôm nay không được lưu lại, một ngày nào đó chúng ta sẽ chỉ còn biết chúng qua lời kể mơ hồ của người khác.”
            </blockquote>

            {/* Quick Action */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <button
                onClick={onOpenMyStory}
                className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-zinc-950 text-sm font-semibold inline-flex items-center gap-2 shadow-lg shadow-amber-600/20 hover:shadow-amber-600/30 transition-all duration-150 active:scale-[0.98] cursor-pointer"
              >
                <span>Đọc chia sẻ của tôi</span>
                <span className="text-xs bg-black/15 dark:bg-white/20 px-2 py-0.5 rounded-full">Miền Tây · Tiền Giang</span>
              </button>
              <a
                href="#cau-chuyen"
                className="px-5 py-3 rounded-xl border border-amber-600/30 text-sm font-medium hover:bg-amber-500/10 text-foreground transition-colors"
              >
                Lắng nghe câu chuyện ↓
              </a>
            </div>
          </motion.div>

          {/* Right Column: Visual Artwork */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.2 }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="ambient-float relative w-full max-w-[340px] sm:max-w-[380px]">
              {/* Heritage Arch Frame */}
              <div className="heritage-arch relative overflow-hidden border-2 border-amber-600/25 dark:border-amber-400/25 bg-gradient-to-b from-amber-500/10 via-amber-500/5 to-transparent p-2 sm:p-2.5 shadow-[0_16px_40px_-12px_rgba(217,119,6,0.18)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.6)]">
                <div className="heritage-arch relative overflow-hidden bg-[#FAF7F2] dark:bg-zinc-900 border border-amber-600/20">
                  <img
                    src="/images/heritage/heritage-woman-lotus.webp"
                    alt="Người phụ nữ Việt Nam trong tà áo dài bên hoa sen và ngôi nhà xưa"
                    loading="eager"
                    decoding="async"
                    className="mask-hero-fade h-auto w-full object-cover object-top transition-transform duration-700 hover:scale-[1.02]"
                    style={{ maxHeight: '460px' }}
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-amber-950/20 via-transparent to-transparent opacity-60"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Bottom Tag */}
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 py-1.5 rounded-full glass-heritage shadow-md border border-amber-600/30 flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
                <Heart className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 fill-rose-600/30" />
                <span>Gìn Giữ Hồn Quê &amp; Ký Ức Gia Đình</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
