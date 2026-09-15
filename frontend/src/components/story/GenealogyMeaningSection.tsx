import { motion } from 'framer-motion';
import { TreePine, Sparkles, Sprout, HeartHandshake } from 'lucide-react';

const METAPHOR_LEVELS = [
  {
    step: 'Gốc Rễ',
    role: 'Tiên Tổ & Cội Nguồn',
    description: 'Nền móng đạo đức, công lao khai hoang mở đất, những giá trị nhân nghĩa truyền đời.',
    icon: Sprout,
    badgeColor: 'bg-amber-700/10 text-amber-800 dark:text-amber-300 border-amber-700/30',
  },
  {
    step: 'Thân Cành',
    role: 'Ông Bà & Cha Mẹ',
    description: 'Những trụ cột vững chãi, một đời tần tảo nhọc nhằn che mưa chắn gió để nuôi nấng đàn con lớn khôn.',
    icon: HeartHandshake,
    badgeColor: 'bg-amber-600/10 text-amber-700 dark:text-amber-300 border-amber-600/30',
  },
  {
    step: 'Lá Hoa',
    role: 'Con Cháu Hôm Nay',
    description: 'Tự do bay cao và vươn xa ra biển lớn cuộc đời, nhưng luôn biết sau lưng mình có một điểm tựa bình yên.',
    icon: Sparkles,
    badgeColor: 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border-emerald-600/30',
  },
];

export default function GenealogyMeaningSection() {
  return (
    <section className="py-16 md:py-24 relative overflow-hidden bg-amber-50/40 dark:bg-zinc-900/40 border-b border-amber-600/10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4 mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold uppercase tracking-wider">
            <TreePine className="w-3.5 h-3.5" />
            <span>Biểu Tượng Triết Lý</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-bold font-serif text-foreground">
            Cây cho biết ta từ đâu đến.
            <span className="block text-amber-700 dark:text-amber-400">
              Câu chuyện cho biết ta là ai.
            </span>
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            Một cuốn gia phả không phải là một danh sách lạnh lẽo của những người đã khuất. Đó là dòng chảy tiếp nối bất tận của sinh mệnh và tình yêu thương.
          </p>
        </div>

        {/* Tree Metaphor Steps */}
        <div className="grid md:grid-cols-3 gap-6 relative">
          {METAPHOR_LEVELS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.15 }}
                className="relative p-6 sm:p-7 rounded-2xl bg-card border border-amber-600/20 shadow-sm space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${item.badgeColor}`}>
                      {item.step}
                    </span>
                    <Icon className="w-5 h-5 text-amber-700 dark:text-amber-400" />
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold font-serif text-foreground">
                    {item.role}
                  </h3>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-amber-600/10 text-right">
                  <span className="text-[11px] font-mono text-amber-600/60 dark:text-amber-400/60">
                    Tầng {idx + 1} / 3
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Quote */}
        <div className="mt-12 text-center">
          <blockquote className="text-xs sm:text-sm text-muted-foreground italic max-w-xl mx-auto">
            “Biết mình có một gốc rễ vững vàng, con người ta khi bước ra đời sẽ bớt chông chênh, bớt lạc lõng giữa những sóng gió vô thường.”
          </blockquote>
        </div>
      </div>
    </section>
  );
}
