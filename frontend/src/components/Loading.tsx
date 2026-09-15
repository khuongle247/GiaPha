export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-foreground transition-colors duration-300 relative overflow-hidden bg-background">
      {/* Vòng sáng hào quang mờ phía sau */}
      <div className="absolute w-80 h-80 rounded-full bg-amber-500/10 blur-[120px] pointer-events-none" />

      <div className="text-center space-y-6 relative z-10">
        {/* Logo Gia Phả với vòng quay hổ phách */}
        <div className="relative mx-auto w-20 h-20">
          {/* Vòng quay ngoài viền hổ phách */}
          <div className="absolute inset-0 rounded-2xl border-2 border-amber-500/25 dark:border-amber-400/25 border-t-amber-600 dark:border-t-amber-400 animate-spin" />
          {/* Quầng sáng pulse */}
          <div className="absolute -inset-1 rounded-2xl bg-amber-500/10 animate-pulse blur-sm" />
          {/* Khung chứa logo chính thức */}
          <div className="absolute inset-1.5 rounded-xl bg-card border border-amber-500/30 overflow-hidden flex items-center justify-center shadow-md">
            <img
              src="/Logo_GiaPha.png"
              alt="Logo Gia Phả"
              className="w-full h-full object-cover animate-pulse"
            />
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-lg font-bold font-serif tracking-wider text-foreground">
            Gia Phả Dòng Họ
          </h2>
          <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
            Vẹn nguyên cội nguồn · Trường tồn ngàn năm
          </p>
          <p className="text-[11px] text-muted-foreground pt-1">
            Đang tải dữ liệu, vui lòng đợi...
          </p>
        </div>
      </div>
    </div>
  );
}