import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Landmark, Scroll, HeartHandshake, History, Compass, BookOpen, ArrowRight } from 'lucide-react';

const STORIES = [
  {
    icon: <Compass className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
    title: 'Hành trình khai hoang mở cõi',
    subtitle: 'Năm 1905 — Dấu chân đầu tiên',
    desc: 'Các cụ vượt sông Tiền, khai khẩn đất hoang, dựng nhà lá mái tranh, lấy sự cần cù lập nên cơ nghiệp cho dòng họ truyền đời sinh sống.'
  },
  {
    icon: <Landmark className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
    title: 'Xây dựng ngôi từ đường trăm năm',
    subtitle: 'Năm 1952 — Nơi hội tụ khói hương',
    desc: 'Cả dòng tộc cùng góp công góp của dựng nên ngôi từ đường gỗ lim, nơi lưu giữ gia phả chữ Nho và bài vị của các bậc tiền bối.'
  },
  {
    icon: <Scroll className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
    title: 'Gia phong hiếu học & Đỗ đạt',
    subtitle: 'Năm 1980 — Khuyến học truyền thống',
    desc: 'Quỹ khuyến học dòng họ được thành lập, nâng bước cho hàng chục người con cháu thi đỗ đại học, thành danh phụng sự đất nước.'
  },
  {
    icon: <HeartHandshake className="w-5 h-5 text-rose-600 dark:text-rose-400" />,
    title: 'Hội ngộ con cháu muôn phương',
    subtitle: 'Thời đại số — Chung một mái nhà',
    desc: 'Dù ở Sài Gòn, Hà Nội hay phương trời Tây, chỉ cần mở ứng dụng là con cháu biết được ngày giỗ cụ, nhắn tin chúc thọ người lớn tuổi.'
  }
];

export default function CulturalStorySection() {
  return (
    <section className="py-14 md:py-24 relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
          <span className="text-xs uppercase tracking-widest font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full">
            Dòng chảy ký ức
          </span>
          <h2 className="mt-3 text-2xl sm:text-4xl font-bold font-serif text-foreground tracking-tight">
            Chuyện Xưa Tích Cũ Của Tiền Nhân
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
            Mỗi dòng họ là một bản trường ca đầy tự hào. Ghi lại những cột mốc lịch sử không chỉ để hoài niệm, 
            mà để con cháu soi mình vào truyền thống tốt đẹp của cha ông.
          </p>
        </div>

        {/* Story Timeline Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STORIES.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
              whileHover={{ y: -4 }}
              className="bg-white/80 dark:bg-zinc-900/80 rounded-3xl border border-amber-600/15 dark:border-amber-400/15 p-6 shadow-sm hover:shadow-md hover:border-amber-500/30 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center mb-4">
                  {item.icon}
                </div>
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 block mb-1">
                  {item.subtitle}
                </span>
                <h3 className="font-bold text-base text-foreground mb-2 font-serif">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {item.desc}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                <History className="w-3.5 h-3.5" />
                <span>Cột mốc lịch sử gia tộc</span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Link to /story: Về Một Nếp Nhà */}
        <div className="mt-12 text-center">
          <Link
            to="/story"
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 dark:bg-amber-400/10 dark:hover:bg-amber-400/20 border border-amber-600/25 text-amber-900 dark:text-amber-200 text-sm font-semibold transition-all hover:scale-[1.02] shadow-sm"
          >
            <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Lắng nghe tâm sự người sáng lập: Về Một Nếp Nhà</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
