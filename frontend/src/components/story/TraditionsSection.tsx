import { motion } from 'framer-motion';
import { Sun, HeartHandshake, ShieldCheck } from 'lucide-react';

const VALUES = [
  {
    icon: Sun,
    title: 'Không khuôn mẫu, không áp đặt',
    description:
      'Mỗi vùng miền, mỗi gia tộc đều có nếp sống và phong tục riêng. Có nhà giữ lệ cúng giỗ hai ngày chu toàn, có nhà chỉ cần nén nhang thơm và đĩa quả ngọt trước bàn thờ.',
  },
  {
    icon: HeartHandshake,
    title: 'Gốc rễ là tấm lòng tri ân',
    description:
      'Hình thức có thể giản tiện theo thời đại, nhưng sự kính trọng dành cho tiên tổ và tình thương ruột thịt thì muôn đời không thay đổi.',
  },
  {
    icon: ShieldCheck,
    title: 'Tự do gìn giữ bản sắc riêng',
    description:
      'Gia Phả tôn trọng trọn vẹn sự đa dạng ấy. Nền tảng là cuốn sổ mở để từng gia đình tự tay viết nên những phong tục, lời dạy và kỷ niệm riêng của nhà mình.',
  },
];

export default function TraditionsSection() {
  return (
    <section className="py-16 md:py-24 relative overflow-hidden bg-amber-50/30 dark:bg-zinc-900/30 border-b border-amber-600/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300 text-xs font-semibold uppercase tracking-wider">
            <span>Bao Dung &amp; Tôn Trọng</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-bold font-serif text-foreground">
            Mỗi gia đình một nếp nhà
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            Chúng tôi không ở đây để định nghĩa thế nào là một gia đình chuẩn mực. Chúng tôi chỉ muốn trao cho bạn công cụ để nếp nhà ấy không bao giờ phai nhạt.
          </p>
        </div>

        {/* 3 Columns */}
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {VALUES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.12 }}
                className="p-6 sm:p-7 rounded-2xl bg-card border border-amber-600/15 dark:border-amber-500/15 shadow-sm space-y-4"
              >
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center text-amber-700 dark:text-amber-400 border border-amber-600/20">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold font-serif text-foreground">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Warm philosophical quote */}
        <div className="mt-14 max-w-2xl mx-auto text-center p-6 rounded-2xl bg-card border border-amber-600/20 shadow-sm">
          <p className="font-serif italic text-base sm:text-lg text-foreground/90">
            “Gia phong không nằm ở gia tài bạc triệu hay danh gia vọng tộc. Gia phong là cách người trong một nhà đối đãi với nhau bằng chữ Tình và chữ Nghĩa.”
          </p>
        </div>
      </div>
    </section>
  );
}
