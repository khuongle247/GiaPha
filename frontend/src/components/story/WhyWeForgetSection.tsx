import { motion } from 'framer-motion';
import { Compass, Clock, Users, ArrowUpRight } from 'lucide-react';

const REASONS = [
  {
    icon: Compass,
    title: 'Rời quê lập nghiệp',
    description:
      'Những chuyến xe rời làng quê lên phố thị, bắt đầu cuộc sống bận rộn giữa công sở, tăng ca và những lo toan cơm áo thường nhật.',
    highlight: 'Khi nơi ở đổi thay, những câu chuyện quê xưa cũng thưa dần.',
  },
  {
    icon: Users,
    title: 'Khoảng cách hai thế hệ',
    description:
      'Thế hệ trẻ lớn lên cùng màn hình điện thoại và nhịp sống số, trong khi ông bà cha mẹ vẫn quen nếp sống cũ, nói ít hiểu nhiều, ngại mở lời.',
    highlight: 'Đôi khi ta thương nhưng chẳng biết bắt đầu câu chuyện từ đâu.',
  },
  {
    icon: Clock,
    title: 'Quy luật của thời gian',
    description:
      'Người già tóc bạc dần, những người nhớ rõ lai lịch tổ tiên lần lượt ra đi. Ký ức không được viết xuống sẽ theo họ tan biến mãi mãi.',
    highlight: 'Chỉ một thế hệ không chép lại, ba đời sau sẽ lạc mất nguồn cội.',
  },
];

export default function WhyWeForgetSection() {
  return (
    <section id="cau-chuyen" className="py-16 md:py-24 relative overflow-hidden bg-amber-50/40 dark:bg-zinc-900/40 border-y border-amber-600/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Heading */}
        <div className="max-w-2xl mx-auto text-center space-y-4 mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300 text-xs font-semibold uppercase tracking-wider">
            <span>Thực Tế Đời Thường</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-bold font-serif text-foreground">
            Vì sao chúng ta đang dần lãng quên?
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            Không phải vì chúng ta vô tâm hay không thương gia đình. Mà bởi nhịp sống cuồn cuộn vô tình cuốn trôi những điều thầm lặng nhất.
          </p>
        </div>

        {/* 3 Reflection Cards */}
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {REASONS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.15 }}
                className="relative flex flex-col justify-between p-6 sm:p-7 rounded-2xl bg-card border border-amber-600/15 dark:border-amber-500/15 shadow-sm hover:shadow-md hover:border-amber-600/30 transition-all duration-200"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center text-amber-700 dark:text-amber-400 border border-amber-600/20">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold font-serif text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-5 mt-5 border-t border-amber-600/10 flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300 italic">
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{item.highlight}</span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Quiet Footnote */}
        <div className="mt-12 text-center">
          <p className="text-xs sm:text-sm text-muted-foreground italic max-w-lg mx-auto">
            “Đến một ngày giật mình nhìn lại, ta nhận ra ta biết rất nhiều về thế giới rộng lớn ngoài kia, nhưng lại biết quá ít về chính những người ruột thịt của mình.”
          </p>
        </div>
      </div>
    </section>
  );
}
