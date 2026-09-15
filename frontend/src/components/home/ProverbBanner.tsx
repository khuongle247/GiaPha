import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export default function ProverbBanner() {
  return (
    <section className="py-12 md:py-16 relative overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative rounded-3xl bg-gradient-to-r from-amber-900/90 via-amber-950/95 to-amber-900/90 text-amber-100 p-8 sm:p-12 text-center border-2 border-amber-500/40 shadow-xl overflow-hidden"
        >
          {/* Subtle Decorative Traditional Corner Motifs (Vector) */}
          <div className="absolute top-3 left-3 w-8 h-8 border-t-2 border-l-2 border-amber-500/40" />
          <div className="absolute top-3 right-3 w-8 h-8 border-t-2 border-r-2 border-amber-500/40" />
          <div className="absolute bottom-3 left-3 w-8 h-8 border-b-2 border-l-2 border-amber-500/40" />
          <div className="absolute bottom-3 right-3 w-8 h-8 border-b-2 border-r-2 border-amber-500/40" />

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hoành Phi Gia Phong</span>
          </div>

          <h3 className="text-xl sm:text-3xl md:text-4xl font-serif font-bold text-amber-200 tracking-wide leading-relaxed">
            “Tổ tông công đức thiên niên thịnh
            <span className="block mt-2">Tử hiếu tôn hiền vạn đại vinh”</span>
          </h3>

          <p className="mt-4 text-xs sm:text-sm text-amber-200/80 max-w-lg mx-auto leading-relaxed italic">
            Công đức tổ tiên ngàn năm rạng rỡ — Con thảo cháu hiền muôn thuở vinh hoa. 
            Mỗi dòng tên được ghi lại là một nén tâm hương kính dâng nguồn cội.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
