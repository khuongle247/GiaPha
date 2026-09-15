import { motion } from 'framer-motion';
import { Home, Sparkles, Heart } from 'lucide-react';

export default function TetConnectionSection() {
  return (
    <section className="py-16 md:py-24 relative overflow-hidden bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Narrative */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Khoảnh Khắc Thiêng Liêng</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-bold font-serif text-foreground leading-tight">
              Khi Tết về — Để biết mình đang trở về đâu
            </h2>

            <div className="space-y-4 text-sm sm:text-base text-muted-foreground leading-relaxed">
              <p>
                Với người Việt, Tết chưa bao giờ chỉ là một kỳ nghỉ ngơi sau một năm dài làm việc. Tết là tiếng gọi tha thiết của nguồn cội, là lúc ta gói ghém những bon chen ngoài phố thị để bước chân lên chuyến tàu, chuyến xe về quê.
              </p>

              <p>
                Về để đứng trước bàn thờ tổ tiên nghi ngút khói nhang, cúi đầu tạ ơn trời đất và ông bà đã phù hộ cho một năm bình an. Về để ngồi quanh mâm cơm chiều 30, chia nhau miếng bánh tét nóng hổi, nhìn nụ cười của cha và khóe mắt nhăn nheo của mẹ.
              </p>

              <p>
                Và trong những ngày đoàn viên quý giá ấy, cuốn Gia Phả giúp ta gắn kết trọn vẹn hơn: nhận mặt những đứa cháu mới sinh trong dòng họ, biết rõ tôn ti trật tự để xưng hô kính cẩn, và tự hào kể cho con nghe: <em>“Đây là nơi cội nguồn của cả gia đình mình.”</em>
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3 text-xs sm:text-sm font-medium text-amber-800 dark:text-amber-300">
              <Home className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Về nhà — Nơi bão giông dừng lại sau cánh cửa.</span>
            </div>
          </motion.div>

          {/* Right Column: Visual Artwork Frame */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="relative w-full max-w-[340px] sm:max-w-[380px]">
              <div className="heritage-arch relative overflow-hidden border-2 border-amber-600/25 bg-gradient-to-b from-amber-500/10 to-transparent p-2 sm:p-2.5 shadow-xl">
                <div className="heritage-arch relative overflow-hidden bg-card border border-amber-600/20">
                  <img
                    src="/images/heritage/heritage-woman-aodai.webp"
                    alt="Người phụ nữ Việt Nam trong tà áo dài truyền thống và nón lá"
                    loading="lazy"
                    className="w-full h-auto object-cover object-top hover:scale-105 transition-transform duration-700"
                    style={{ maxHeight: '440px' }}
                  />
                </div>
              </div>

              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 py-1 rounded-full glass-heritage shadow-md border border-amber-600/30 flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
                <Heart className="w-3.5 h-3.5 text-rose-600 fill-rose-600/30" />
                <span>Xuân Đoàn Viên · Tết Sum Vầy</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
