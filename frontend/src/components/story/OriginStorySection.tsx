import { motion } from 'framer-motion';
import { BookOpen, MapPin, Quote, ArrowRight } from 'lucide-react';

export default function OriginStorySection({ onOpenMyStory }: { onOpenMyStory: () => void }) {
  return (
    <section className="py-16 md:py-24 relative overflow-hidden bg-gradient-to-b from-amber-50/50 via-amber-100/30 to-amber-50/50 dark:from-zinc-950 dark:via-zinc-900/60 dark:to-zinc-950 border-y border-amber-600/15">
      {/* Background Subtle Heritage Motif */}
      <div 
        className="pointer-events-none absolute -right-20 -bottom-20 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl"
        aria-hidden="true" 
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative rounded-3xl bg-card border-2 border-amber-600/25 dark:border-amber-400/25 p-7 sm:p-10 lg:p-12 shadow-xl shadow-amber-900/5 dark:shadow-black/40"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-6 border-b border-amber-600/15">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-300">
              <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Góc nhỏ ký ức · Tiền Giang, Miền Tây Nam Bộ</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
              <Quote className="w-3.5 h-3.5 text-amber-600/60" />
              <span>Tâm sự người sáng lập</span>
            </div>
          </div>

          {/* Body Content */}
          <div className="grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-8 space-y-5 text-sm sm:text-base text-foreground/90 leading-relaxed font-sans">
              <h2 className="text-2xl sm:text-3xl font-bold font-serif text-foreground">
                Từ một nỗi lo rất đỗi bình dị...
              </h2>
              
              <p>
                Tôi sinh ra và lớn lên ở Tiền Giang — vùng đất chín nhánh sông hiền hòa, nơi mỗi mùa giỗ Tiên Thường hay ngày 30 Tết đều ngập tràn tiếng cười, mùi khói nhang và hương bánh tét chín tới.
              </p>
              
              <p>
                Nhưng khi trưởng thành, rời quê lên thành phố lập nghiệp, nhìn bạn bè và chính bản thân mình quay cuồng trong nhịp sống hối hả, tôi chợt giật mình:
              </p>

              <blockquote className="p-4 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 border-l-4 border-amber-600 text-amber-950 dark:text-amber-200 italic text-sm">
                “Có những cụ đời thứ ba, thứ tư ta chỉ nhớ mang máng tên; có những người họ hàng gặp mặt mà ngập ngừng không biết xưng hô sao cho đúng bậc; và những câu chuyện xưa ông nội từng say sưa kể... giờ chẳng còn ai ghi chép trọn vẹn.”
              </blockquote>

              <p>
                Nỗi sợ lớn nhất không phải là thời gian trôi đi, mà là một ngày nào đó con cháu chúng ta sẽ không còn biết mình thuộc về cội nguồn nào.
              </p>
            </div>

            {/* Right Action Card */}
            <div className="md:col-span-4 flex flex-col items-center justify-center p-6 rounded-2xl bg-amber-500/5 dark:bg-zinc-900 border border-amber-600/20 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-600/10 dark:bg-amber-400/10 flex items-center justify-center text-amber-700 dark:text-amber-400">
                <BookOpen className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                  Câu Chuyện Cá Nhân
                </p>
                <h3 className="font-serif font-bold text-foreground">
                  Vì Sao Tôi Làm Gia Phả?
                </h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Mời bạn dành vài phút lắng nghe tâm sự mộc mạc của một người con miền Tây.
              </p>
              <button
                onClick={onOpenMyStory}
                className="w-full py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-zinc-950 text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-amber-600/20 transition-all duration-150 active:scale-95 cursor-pointer"
              >
                <span>Đọc chia sẻ của tôi</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
