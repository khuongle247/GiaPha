import { motion } from 'framer-motion';
import { CalendarHeart, GitFork, Share2, ShieldCheck } from 'lucide-react';

const PILLARS = [
  {
    icon: <CalendarHeart className="w-6 h-6 text-amber-600 dark:text-amber-400" />,
    badge: 'Độc bản Nam Bộ',
    title: 'Lịch Giỗ Ngày Dưới & Âm Lịch Tiên Thường',
    description: 'Phong tục miền Nam coi trọng ngày cúng dưới — họ hàng tề tựu nấu nướng, cúng Tiên Thường trước ngày chính kỵ. Hệ thống tự động tính ngày dưới và gửi thông báo nhắc nhớ chu toàn.',
    highlights: ['Tự động tính ngày Tiên Thường (Julian Day - 1)', 'Lịch âm chuẩn xác từng tháng nhuận', 'Thông báo nhắc nhở ngày mâm cỗ họ hàng']
  },
  {
    icon: <GitFork className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
    badge: 'Chính danh gia phong',
    title: 'Cây Phả Hệ Đa Thế Hệ & Tự Gán "Đây Là Tôi"',
    description: 'Rõ ràng từng chi phái, thứ bậc con ông bác con ông chú qua các thế hệ. Người thân tham gia cây gia phả chỉ cần bấm xác nhận "Đây là tôi" để gắn liền với danh tính ruột thịt.',
    highlights: ['Sắp xếp thế hệ tự động chuẩn xác', 'Không bị trùng lặp nhân vật trên cây', 'Dễ dàng liên kết tài khoản con cháu']
  },
  {
    icon: <Share2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />,
    badge: 'Kết nối tiện lợi',
    title: 'Chia Sẻ & Mời Dòng Họ 1-Click Qua Zalo',
    description: 'Không cần nhập liệu phức tạp. Trưởng họ chỉ cần sao chép liên kết gia tộc và gửi qua nhóm Zalo, Messenger dòng họ là mọi người trong gia đình có thể tham gia ngay tức thì.',
    highlights: ['1-click tham gia qua link nhóm Zalo', 'Mã mời 6 ký tự dễ nhớ cho người lớn tuổi', 'Phân quyền rõ ràng Chủ cây / Biên tập / Xem']
  },
  {
    icon: <ShieldCheck className="w-6 h-6 text-amber-700 dark:text-amber-500" />,
    badge: 'An tâm gia tộc',
    title: 'Bảo Mật Quyền Riêng Tư 3 Lớp Gia Phong',
    description: 'Thông tin dòng họ là tài sản thiêng liêng. Hệ thống hỗ trợ chế độ Riêng tư, Gia đình và Công khai. Người còn sống được tự động che thông tin nhạy cảm để giữ trọn bình an.',
    highlights: ['Che giấu ngày sinh người còn sống khi chia sẻ', 'Lưu trữ đám mây an toàn, sao lưu vĩnh cửu', 'Kiểm soát truy cập chặt chẽ từng thành viên']
  }
];

export default function FourPillarsSection() {
  return (
    <section className="py-14 md:py-24 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
          <span className="text-xs uppercase tracking-widest font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full">
            Giá trị cốt lõi
          </span>
          <h2 className="mt-3 text-2xl sm:text-4xl font-bold font-serif text-foreground tracking-tight">
            Bốn Trụ Cột Gìn Giữ &amp; Kết Nối Dòng Tộc
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
            Thiết kế riêng biệt cho nét đẹp văn hóa gia đình Việt Nam, kết hợp tinh hoa công nghệ hiện đại 
            với lòng thành kính sâu sắc hướng về tổ tiên.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid md:grid-cols-2 gap-6 sm:gap-8">
          {PILLARS.map((p, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
              whileHover={{ y: -4 }}
              className="bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm rounded-3xl border border-amber-600/15 dark:border-amber-400/15 p-6 sm:p-8 shadow-sm hover:shadow-md hover:border-amber-500/30 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center border border-amber-600/10">
                    {p.icon}
                  </div>
                  <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-full">
                    {p.badge}
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-bold font-serif text-foreground mb-2.5">
                  {p.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-5">
                  {p.description}
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                {p.highlights.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
