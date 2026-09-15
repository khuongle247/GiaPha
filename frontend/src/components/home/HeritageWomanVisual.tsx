import { motion } from 'framer-motion';
import { Sparkles, Heart } from 'lucide-react';

interface HeritageWomanVisualProps {
  src?: string;
  alt?: string;
  variant?: 'hero' | 'story' | 'auth';
  priority?: boolean;
  className?: string;
}

export default function HeritageWomanVisual({
  src = '/images/heritage/heritage-family.webp',
  alt = 'Đại gia đình sum vầy đọc sổ gia phả bên bàn thờ tiên tổ',
  variant = 'hero',
  priority = true,
  className = '',
}: HeritageWomanVisualProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      className={`relative flex items-center justify-center w-full ${className}`}
    >
      {/* ========================================================
          BACKGROUND LAYER 1: WARM GOLDEN AMBIENT GLOW
          ======================================================== */}
      <div
        className="pointer-events-none absolute -inset-4 sm:-inset-8 -z-20 flex items-center justify-center opacity-60 dark:opacity-40"
        aria-hidden="true"
      >
        <div className="h-72 w-72 sm:h-96 sm:w-96 rounded-full bg-gradient-to-tr from-amber-500/20 via-orange-500/15 to-transparent blur-3xl" />
        <div className="absolute h-64 w-64 rounded-full bg-amber-400/10 dark:bg-amber-300/5 blur-2xl" />
      </div>

      {/* ========================================================
          BACKGROUND LAYER 2: METAPHORICAL SVG GENEALOGY NETWORK
          ======================================================== */}
      <svg
        className="pointer-events-none absolute -inset-6 sm:-inset-10 -z-10 h-[115%] w-[115%] stroke-amber-700/15 dark:stroke-amber-400/15 opacity-70"
        viewBox="0 0 600 700"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M 300 80 L 300 200 M 300 200 L 160 290 M 300 200 L 440 290 M 160 320 L 90 420 M 160 320 L 220 420 M 440 320 L 380 420 M 440 320 L 510 420"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
        <circle cx="300" cy="80" r="14" strokeWidth="1.5" className="fill-amber-500/10" />
        <circle cx="300" cy="80" r="4" className="fill-amber-600/50 dark:fill-amber-400/50" />
        <circle cx="160" cy="290" r="10" strokeWidth="1.2" className="fill-amber-500/10" />
        <circle cx="440" cy="290" r="10" strokeWidth="1.2" className="fill-amber-500/10" />
      </svg>

      {/* ========================================================
          HERITAGE FRAME CONTAINER & ARTWORK
          ======================================================== */}
      <div className={`ambient-float relative w-full ${variant === 'hero' ? 'max-w-[500px] sm:max-w-[580px] lg:max-w-[620px]' : 'max-w-[420px]'}`}>
        {/* Outer Golden Border & Soft Shadow */}
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-amber-600/25 dark:border-amber-400/25 bg-gradient-to-b from-amber-500/10 via-amber-500/5 to-transparent p-1.5 sm:p-2.5 shadow-[0_16px_45px_-12px_rgba(217,119,6,0.2)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.7)] backdrop-blur-[2px]">
          {/* Inner Frame */}
          <div className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-amber-600/20 dark:border-amber-400/20 bg-[#FAF7F2] dark:bg-zinc-900">
            {/* Artwork Image */}
            <img
              src={src}
              alt={alt}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              className="h-auto w-full object-cover transition-transform duration-700 hover:scale-[1.015]"
            />

            {/* Subtle Inner Paper Texture & Light Vignette */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-amber-950/15 via-transparent to-transparent opacity-50 dark:opacity-70"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* ========================================================
            FLOATING BADGE: Kết Nối Muôn Thế Hệ
            ======================================================== */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="absolute -bottom-3 sm:-bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 py-1.5 sm:py-2 rounded-full glass-heritage shadow-md border border-amber-600/30 flex items-center gap-2 text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200"
        >
          <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Kết Nối Muôn Thế Hệ · Kính Nhớ Tiên Tổ</span>
          <Heart className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 fill-rose-600/30 shrink-0" />
        </motion.div>
      </div>
    </motion.div>
  );
}
