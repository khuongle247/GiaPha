import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TreePine, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../../services/authStore';

export default function HeritageCta() {
  const { isAuthenticated } = useAuthStore();

  return (
    <section className="py-14 md:py-20 relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="rounded-3xl bg-gradient-to-br from-amber-500/15 via-emerald-500/10 to-amber-500/10 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800 border-2 border-amber-600/30 dark:border-amber-400/25 p-8 sm:p-12 shadow-xl"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-600/15 text-amber-700 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
            <TreePine className="w-6 h-6" />
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-serif text-foreground leading-snug">
            Đừng để ký ức của tiền nhân phai mờ theo năm tháng
          </h2>

          <p className="mt-4 text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Hãy bắt đầu ghi chép dòng họ của bạn ngay hôm nay. Đó là món quà thiêng liêng và vô giá nhất 
            bạn có thể trao lại cho các thế hệ con cháu mai sau.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="px-7 py-3.5 rounded-xl font-bold text-white bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 dark:text-zinc-950 inline-flex items-center gap-2 shadow-lg shadow-amber-600/20 active:scale-[0.98] transition-all"
              >
                <TreePine className="w-5 h-5" /> Vào cây gia phả của bạn
                <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="px-7 py-3.5 rounded-xl font-bold text-white bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 dark:from-amber-500 dark:to-amber-600 dark:text-zinc-950 inline-flex items-center gap-2 shadow-lg shadow-amber-600/25 active:scale-[0.98] transition-all"
                >
                  <TreePine className="w-5 h-5" /> Bắt đầu tạo gia phả miễn phí
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
                <Link
                  to="/join"
                  className="px-6 py-3.5 rounded-xl font-semibold border border-amber-600/30 bg-white/80 dark:bg-zinc-800/80 hover:bg-amber-500/10 text-foreground inline-flex items-center gap-2 active:scale-[0.98] transition-all"
                >
                  Tham gia bằng mã mời
                </Link>
              </>
            )}
          </div>

          <p className="mt-5 text-xs text-muted-foreground flex items-center justify-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Chỉ mất 5 phút để khởi tạo phả hệ dòng họ · Bảo mật tuyệt đối</span>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
