import { motion } from 'framer-motion';
import { Flame, Utensils, Image as ImageIcon, MessageCircle, Moon, Anchor } from 'lucide-react';

const MEMORIES = [
  {
    icon: Flame,
    title: 'Nén nhang trầm bên bàn thờ tổ',
    snippet: 'Tiếng ông trầm ấm lâm râm khấn nguyện từng tên cụ, khói hương nghi ngút bay quyện vào mái ngói rêu phong.',
    tag: 'Tâm Linh',
  },
  {
    icon: Utensils,
    title: 'Mâm cơm ngày giỗ quây quần',
    snippet: 'Mùi cà ri thơm lừng, tiếng xào nấu rộn ràng từ sáng sớm, cô chú lâu ngày gặp lại vừa bưng đĩa vừa rôm rả kể chuyện xưa.',
    tag: 'Sum Vầy',
  },
  {
    icon: ImageIcon,
    title: 'Bức ảnh đen trắng ố vàng',
    snippet: 'Tấm hình đám cưới cha mẹ mấy mươi năm trước, nét mặt ông bà thời trẻ trang nghiêm được lồng khung kính cẩn trọng.',
    tag: 'Di Ảnh',
  },
  {
    icon: MessageCircle,
    title: 'Lời dặn dò mộc mạc',
    snippet: '“Đi đâu thì đi, giỗ chạp nhớ về nghen con.” Hay lời khuyên răn bình dị: “Sống cho ngay thẳng, đừng để mang tiếng dòng họ.”',
    tag: 'Lời Dặn',
  },
  {
    icon: Moon,
    title: 'Đêm 30 Tết canh nồi bánh tét',
    snippet: 'Ánh lửa bập bùng soi rọi những nụ cười, củ khoai nướng chia đôi giữa trời sương lạnh, thức cùng mẹ chờ bánh chín sang canh.',
    tag: 'Tết Xưa',
  },
  {
    icon: Anchor,
    title: 'Chiếc xuồng chèo qua sông',
    snippet: 'Đặc trưng sông nước miền Tây: chèo xuồng chở bà con đi viếng giỗ, câu chào rôm rả từ khúc sông đầu xóm đến bến sông sau.',
    tag: 'Hồn Quê',
  },
];

export default function SmallMemoriesSection() {
  return (
    <section className="py-16 md:py-24 relative overflow-hidden bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="max-w-2xl mx-auto text-center space-y-4 mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300 text-xs font-semibold uppercase tracking-wider">
            <span>Ký Ức Đọng Lại</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-bold font-serif text-foreground">
            Những điều tưởng như rất nhỏ...
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            ...nhưng khi thời gian trôi qua, đó lại là tất cả những gì gợi nhắc về một mái nhà, một gia tộc và một tuổi thơ không bao giờ trở lại.
          </p>
        </div>

        {/* Grid of Archival Memory Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {MEMORIES.map((m, idx) => {
            const Icon = m.icon;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="group relative p-6 rounded-2xl bg-card border border-amber-600/15 dark:border-amber-500/15 shadow-sm hover:shadow-md hover:border-amber-600/35 transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center text-amber-700 dark:text-amber-400 group-hover:scale-110 transition-transform">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-amber-500/10 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300 border border-amber-600/15">
                    {m.tag}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-bold font-serif text-foreground mb-2 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                  {m.title}
                </h3>

                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {m.snippet}
                </p>

                {/* Subtle bottom decorative accent */}
                <div className="mt-4 pt-3 border-t border-amber-600/10 flex items-center justify-between text-[11px] text-muted-foreground/80 font-mono">
                  <span>#ky-uc-xua</span>
                  <span className="text-amber-600/50 dark:text-amber-400/50">✦ ✦ ✦</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
