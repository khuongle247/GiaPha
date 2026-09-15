import { Sparkles } from 'lucide-react';

export default function AuthVisualCanvas({
  title = "Vẹn nguyên cội nguồn — Truyền đời con cháu",
  subtitle = "Không gian số tôn nghiêm lưu giữ gia phong, phả hệ và đạo hiếu truyền đời của gia đình Việt."
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="relative h-full w-full flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden select-none">
      {/* ========================================================
          LAYER 1: BASE TINT (Warm Ivory / Charcoal Radial Glow)
          ======================================================== */}
      <div 
        className="absolute inset-0 -z-30 bg-gradient-to-br from-amber-500/10 via-amber-600/5 to-transparent dark:from-amber-950/20 dark:via-zinc-950 dark:to-zinc-950" 
        aria-hidden="true" 
      />
      <div 
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-amber-500/8 dark:bg-amber-400/8 blur-[100px] pointer-events-none -z-20"
        aria-hidden="true" 
      />

      {/* ========================================================
          LAYER 1.5: SUBTLE HERITAGE WOMAN WATERMARK (8% - 11% Opacity)
          ======================================================== */}
      <div 
        className="pointer-events-none absolute right-[-5%] bottom-[-5%] w-[340px] sm:w-[440px] h-[500px] -z-20 opacity-[0.08] dark:opacity-[0.11] overflow-hidden mask-hero-fade"
        aria-hidden="true"
      >
        <img
          src="/images/heritage/heritage-woman-aodai.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-top filter grayscale contrast-125 mix-blend-multiply dark:mix-blend-screen"
        />
      </div>

      {/* ========================================================
          LAYER 2: DECORATIVE GENEALOGY NETWORK SVG (3% - 12% Opacity)
          Pure SVG Vector, subtle stroke dash, soft pulse glow
          ======================================================== */}
      <svg
        className="absolute inset-0 w-full h-full -z-10 pointer-events-none opacity-8 sm:opacity-10 dark:opacity-12"
        viewBox="0 0 800 1000"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="networkLineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D97706" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#B45309" stopOpacity="0.4" />
          </linearGradient>
          <filter id="nodeGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" />
          </filter>
        </defs>

        {/* --- Abstract Relationship Paths --- */}
        {/* Root to Gen 2 */}
        <path
          d="M 400 240 L 400 360"
          stroke="url(#networkLineGrad)"
          strokeWidth="2.5"
          strokeDasharray="6 6"
        />
        <path
          d="M 220 440 L 400 360 L 580 440"
          stroke="url(#networkLineGrad)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Gen 2 to Gen 3 Branches */}
        <path
          d="M 220 480 L 140 600 M 220 480 L 300 600"
          stroke="url(#networkLineGrad)"
          strokeWidth="1.8"
          strokeDasharray="4 6"
        />
        <path
          d="M 580 480 L 500 600 M 580 480 L 660 600"
          stroke="url(#networkLineGrad)"
          strokeWidth="1.8"
          strokeDasharray="4 6"
        />

        {/* Gen 3 to Subtle Root extensions */}
        <path
          d="M 140 640 Q 140 750 80 820 M 300 640 Q 300 750 250 820 M 500 640 Q 500 750 450 820 M 660 640 Q 660 750 720 820"
          stroke="url(#networkLineGrad)"
          strokeWidth="1.2"
          strokeDasharray="3 5"
          opacity="0.6"
        />

        {/* --- Abstract Generation Nodes --- */}
        {/* Gen 1: Thủy Tổ */}
        <g className="genealogy-pulse">
          <circle cx="400" cy="200" r="38" fill="#D97706" fillOpacity="0.12" filter="url(#nodeGlow)" />
          <circle cx="400" cy="200" r="24" stroke="#D97706" strokeWidth="2.5" fill="none" />
          <circle cx="400" cy="200" r="8" fill="#D97706" fillOpacity="0.7" />
        </g>

        {/* Gen 2 Nodes */}
        <g>
          <circle cx="220" cy="460" r="18" stroke="#D97706" strokeWidth="2" fill="none" />
          <circle cx="220" cy="460" r="6" fill="#D97706" fillOpacity="0.6" />

          <circle cx="580" cy="460" r="18" stroke="#D97706" strokeWidth="2" fill="none" />
          <circle cx="580" cy="460" r="6" fill="#D97706" fillOpacity="0.6" />
        </g>

        {/* Gen 3 Nodes */}
        <g>
          <circle cx="140" cy="620" r="12" stroke="#D97706" strokeWidth="1.5" fill="none" />
          <circle cx="140" cy="620" r="4" fill="#D97706" fillOpacity="0.5" />

          <circle cx="300" cy="620" r="12" stroke="#D97706" strokeWidth="1.5" fill="none" />
          <circle cx="300" cy="620" r="4" fill="#D97706" fillOpacity="0.5" />

          <circle cx="500" cy="620" r="12" stroke="#D97706" strokeWidth="1.5" fill="none" />
          <circle cx="500" cy="620" r="4" fill="#D97706" fillOpacity="0.5" />

          <circle cx="660" cy="620" r="12" stroke="#D97706" strokeWidth="1.5" fill="none" />
          <circle cx="660" cy="620" r="4" fill="#D97706" fillOpacity="0.5" />
        </g>
      </svg>

      {/* ========================================================
          LAYER 3: HERITAGE MOTIF TEXTURE (Vietnamese Cloud / Geo Pattern)
          Opacity 2% - 4% for subtle tactile depth
          ======================================================== */}
      <div 
        className="absolute inset-0 -z-10 pointer-events-none opacity-[0.035] dark:opacity-[0.05]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 15 L45 30 L30 45 L15 30 Z M30 20 L40 30 L30 40 L20 30 Z' fill='none' stroke='%23D97706' stroke-width='0.8'/%3E%3C/svg%3E")`,
          backgroundSize: '40px 40px'
        }}
        aria-hidden="true"
      />

      {/* ========================================================
          LAYER 4: AMBIENT GOLDEN PARTICLES (4-6 Subtle Particles)
          Graceful degradation via reduced motion & low opacity
          ======================================================== */}
      <div className="absolute inset-0 -z-10 pointer-events-none overflow-hidden" aria-hidden="true">
        <div 
          className="floating-particle absolute top-1/6 left-1/4 w-2 h-2 rounded-full bg-amber-500/20 blur-[1px] animate-pulse" 
          style={{ animationDuration: '6s' }} 
        />
        <div 
          className="floating-particle absolute top-1/2 right-1/4 w-3 h-3 rounded-full bg-amber-400/20 blur-[1.5px] animate-pulse" 
          style={{ animationDuration: '9s' }} 
        />
        <div 
          className="floating-particle absolute bottom-1/4 left-1/3 w-2.5 h-2.5 rounded-full bg-amber-600/20 blur-[1px] animate-pulse" 
          style={{ animationDuration: '7s' }} 
        />
        <div 
          className="floating-particle absolute top-2/3 right-1/3 w-2 h-2 rounded-full bg-amber-300/20 blur-[1px] animate-pulse" 
          style={{ animationDuration: '11s' }} 
        />
      </div>

      {/* ========================================================
          FOREGROUND: BRAND HEADER & MOTTO
          ======================================================== */}
      {/* Brand Header */}
      <div className="relative z-10">
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/70 dark:bg-zinc-900/70 border border-amber-600/20 text-xs font-semibold text-amber-800 dark:text-amber-300 backdrop-blur-sm shadow-sm mb-4">
          <img src="/Logo_GiaPha.png" alt="Logo Gia Phả" className="w-5 h-5 rounded-full object-cover" />
          <span>Gia Phả Dòng Họ Việt Nam</span>
        </div>
      </div>

      {/* Core Brand Message */}
      <div className="relative z-10 my-auto max-w-md">
        <div className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400 font-semibold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Di sản cội nguồn</span>
        </div>
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif text-foreground leading-snug">
          {title}
        </h2>
        <p className="mt-4 text-sm sm:text-base text-muted-foreground leading-relaxed">
          {subtitle}
        </p>

        {/* Decorative Quote */}
        <div className="mt-8 pt-6 border-t border-amber-600/15 dark:border-amber-400/15 text-xs text-amber-800/90 dark:text-amber-300/80 font-serif italic">
          “Chim có tổ, người có tông — Như cây có cội, như sông có nguồn.”
        </div>
      </div>

      {/* Bottom Heritage Seal */}
      <div className="relative z-10 pt-6 text-xs text-muted-foreground flex items-center justify-between">
        <span>Bảo mật gia phong 3 lớp</span>
        <span className="font-serif font-bold text-amber-700 dark:text-amber-400">GiaPhả © 2026</span>
      </div>
    </div>
  );
}
