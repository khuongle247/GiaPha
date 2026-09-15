import { motion } from 'framer-motion';
import { GitBranch, CalendarCheck, Image, Lock } from 'lucide-react';

const FEATURES = [
  {
    icon: GitBranch,
    title: 'Cây phả hệ trực quan trên di động',
    desc: 'Bất kỳ thành viên nào, từ người già đến trẻ nhỏ, đều có thể mở điện thoại để tra cứu xưng hô và quan hệ họ hàng.',
  },
  {
    icon: CalendarCheck,
    title: 'Lịch giỗ Âm - Dương tự động',
    desc: 'Nhắc nhở chu toàn cả ngày Tiên Thường và ngày Chánh Giỗ, để con cháu dù ở xa cũng kịp sắp xếp về sum họp.',
  },
  {
    icon: Image,
    title: 'Kho lưu giữ di ảnh & ký ức',
    desc: 'Lưu trữ những bức ảnh tư liệu quý giá, những câu chuyện truyền khẩu và lời răn dạy của tiền nhân không sợ thất lạc.',
  },
  {
    icon: Lock,
    title: 'Bảo mật tuyệt đối cho dòng tộc',
    desc: 'Không gian riêng tư của dòng họ. Chỉ những thành viên được mời mới có quyền xem và cùng nhau vun đắp.',
  },
];

export default function FromIdeaToRealitySection() {
  return (
    <section className="py-16 md:py-24 relative overflow-hidden bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Visual Family Heritage Artwork */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 flex justify-center order-2 lg:order-1"
          >
            <div className="relative w-full max-w-[400px]">
              <div className="rounded-3xl overflow-hidden border-2 border-amber-600/25 shadow-xl bg-card">
                <img
                  src="/images/heritage/heritage-family.webp"
                  alt="Đại gia đình sum vầy xem gia phả bên bàn thờ gia tiên"
                  loading="lazy"
                  className="w-full h-auto object-cover object-center transition-transform duration-500 hover:scale-105"
                  style={{ maxHeight: '480px' }}
                />
                <div className="p-4 bg-amber-500/5 border-t border-amber-600/15 text-center">
                  <p className="text-xs font-serif italic text-amber-900 dark:text-amber-200">
                    “Dòng họ sum vầy, cháu con ghi lòng tạc dạ công đức tổ tiên.”
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Story & Functional Highlights */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 space-y-6 order-1 lg:order-2"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold uppercase tracking-wider">
              <span>Hành Trình Kiến Tạo</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-bold font-serif text-foreground leading-tight">
              Từ một trăn trở cá nhân đến nơi lưu giữ cho muôn nhà
            </h2>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Ban đầu, tôi chỉ bắt tay làm một sơ đồ đơn giản cho riêng gia đình mình ở Tiền Giang để con cháu không bị nhầm lẫn vai vế. Nhưng khi đưa cho cha mẹ và các bác xem thử, câu nói của người lớn khiến tôi trăn trở mãi:
            </p>

            <blockquote className="p-4 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 border-l-4 border-amber-600 italic text-sm text-amber-950 dark:text-amber-200">
              “Ước gì gia đình nào cũng có một cuốn sổ phả hệ tiện lợi như vầy. Chứ sổ giấy để vài chục năm là mối mọt rách nát hết, mà người ở xa đâu có xem được.”
            </blockquote>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Lời nói ấy thôi thúc tôi phát triển Gia Phả thành một nền tảng trọn vẹn, kết hợp công nghệ hiện đại với sự trang nghiêm của văn hóa Việt Nam.
            </p>

            {/* Feature Mini Grid */}
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              {FEATURES.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-card border border-amber-600/15 shadow-sm space-y-2"
                  >
                    <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-semibold text-sm">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{feat.title}</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
