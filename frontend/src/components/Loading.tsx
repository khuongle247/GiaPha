import { Palmtree } from 'lucide-react';

export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground transition-colors duration-300">
      <div className="text-center space-y-6 animate-pulse">
        {/* Animated logo */}
        <div className="relative mx-auto w-16 h-16">
          {/* Outer ring */}
          <div className="absolute inset-0 rounded-full border-2 border-zinc-200 dark:border-zinc-800 border-t-primary animate-spin" />
          {/* Inner circle */}
          <div className="absolute inset-1.5 rounded-full bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
            <Palmtree className="w-6 h-6 text-primary" />
          </div>
        </div>

        <div>
          <h2 className="text-base font-bold font-serif tracking-wider">Gia Phả Dòng Họ</h2>
          <p className="text-xs text-muted-foreground mt-1.5">
            Đang tải dữ liệu, vui lòng đợi...
          </p>
        </div>
      </div>
    </div>
  );
}