import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../services/authStore';

export default function StoryFinalCta() {
  const { user } = useAuthStore();

  return (
    <section className="py-20 md:py-28 relative overflow-hidden bg-gradient-to-b from-amber-50/50 via-amber-100/40 to-amber-50/70 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 border-t border-amber-600/20">
      {/* Ambient background glow */}
      <div 
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-30 dark:opacity-15"
        aria-hidden="true"
      >
        <div className="w-[600px] h-[350px] bg-amber-500/20 rounded-full blur-3xl" />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 relative text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="p-8 sm:p-12 md:p-16 rounded-3xl bg-card/90 backdrop-blur-md border-2 border-amber-600/30 dark:border-amber-400/30 shadow-2xl space-y-6"
        >
          {/* Tag */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Thông Điệp Gửi Trao</span>
          </div>

          {/* Heading */}
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold font-serif text-foreground leading-tight">
            Đừng để ký ức về cha ông
            <span className="block mt-1 text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 dark:from-amber-400 dark:via-amber-300 dark:to-orange-400">
              chỉ còn là những mảnh ghép mơ hồ.
            </span>
          </h2>

          {/* Subtext */}
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
            Hãy bắt đầu từ ngày hôm nay — từ việc viết xuống tên một người ông, một người bà; một ngày giỗ xưa cũ; hay lưu giữ một tấm ảnh đã ngả màu thời gian.
          </p>

          {/* Buttons */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={user ? '/tree' : '/register'}
              className="px-7 py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-zinc-950 font-semibold text-sm sm:text-base inline-flex items-center gap-2 shadow-xl shadow-amber-600/25 hover:shadow-amber-600/35 transition-all duration-150 active:scale-[0.98]"
            >
              <span>{user ? 'Mở cây phả hệ gia đình' : 'Bắt đầu lưu giữ nếp nhà'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Footnote Signature */}
          <div className="pt-6 border-t border-amber-600/15 text-xs text-muted-foreground italic font-serif">
            “Cây có gốc mới trổ cành xanh ngọn · Nước có nguồn mới tủa khắp rạch sông.”
          </div>
        </motion.div>
      </div>
    </section>
  );
}
