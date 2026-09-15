import { motion } from 'framer-motion';
import { Check, X, BookOpen, CloudSun } from 'lucide-react';

const COMPARISONS = [
  {
    aspect: 'Độ bền lưu trữ theo năm tháng',
    traditional: 'Dễ mục nát, ố vàng, hư hỏng do ẩm mốc, cháy nổ hoặc thiên tai',
    digital: 'Lưu trữ đám mây mã hóa, sao lưu định kỳ, trường tồn vĩnh cửu theo thời gian',
  },
  {
    aspect: 'Khoảng cách địa lý & Con cháu ở xa',
    traditional: 'Chỉ có 1-2 cuốn tại nhà từ đường, con cháu đi làm xa hay định cư hải ngoại khó xem',
    digital: 'Xem được mọi lúc mọi nơi trên điện thoại, máy tính bảng chỉ bằng một đường link',
  },
  {
    aspect: 'Tra cứu thứ bậc & Ngày cúng giỗ',
    traditional: 'Phải lật từng trang giấy, người trẻ dễ nhầm lẫn vai vế và quên ngày giỗ âm lịch',
    digital: 'Tìm kiếm tức thì 1 giây, tự động tính ngày cúng giỗ Tiên Thường và thông báo chu đáo',
  },
  {
    aspect: 'Mở rộng & Bổ sung thế hệ mới',
    traditional: 'Ghi đè hoặc viết chắp vá vào lề sách, rất khó cập nhật khi dòng họ sinh sôi nhiều nhánh',
    digital: 'Thêm con cháu, dâu rể không giới hạn, tự động cập nhật sơ đồ cây phả hệ đa thế hệ',
  },
  {
    aspect: 'Bảo mật & Quyền riêng tư',
    traditional: 'Ai mở sổ cũng đọc được toàn bộ chi tiết đời tư của cả dòng họ',
    digital: 'Phân quyền chặt chẽ: Ẩn thông tin người sống ở chế độ công khai để bảo vệ gia phong',
  },
];

export default function ComparisonSection() {
  return (
    <section className="py-14 md:py-20 bg-amber-500/5 dark:bg-zinc-950/40 border-y border-amber-600/10 dark:border-amber-400/10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <span className="text-xs uppercase tracking-widest font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full">
            Đối chiếu giá trị
          </span>
          <h2 className="mt-3 text-2xl sm:text-4xl font-bold font-serif text-foreground tracking-tight">
            Sổ Giấy Truyền Thống vs. Gia Phả Số
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
            Chuyển giao di sản tiền nhân sang kỷ nguyên số — không thay thế đạo hiếu, mà tiếp thêm sức sống 
            để cội nguồn vươn xa tới muôn đời sau.
          </p>
        </div>

        {/* Comparison Table / Cards */}
        <div className="bg-white/90 dark:bg-zinc-900/90 rounded-3xl border border-amber-600/20 dark:border-amber-400/20 shadow-md overflow-hidden">
          {/* Table Header on Desktop */}
          <div className="hidden md:grid grid-cols-12 bg-amber-500/10 dark:bg-zinc-800/80 p-5 border-b border-amber-600/15 text-sm font-bold text-foreground">
            <div className="col-span-4">Khía cạnh lưu truyền</div>
            <div className="col-span-4 text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-zinc-500" /> Sổ Gia Phả Giấy Cũ
            </div>
            <div className="col-span-4 text-amber-800 dark:text-amber-300 flex items-center gap-2 font-serif">
              <CloudSun className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Nền Tảng Gia Phả Số
            </div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {COMPARISONS.map((row, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.08 }}
                className="grid md:grid-cols-12 p-5 sm:p-6 gap-3 md:gap-4 items-center hover:bg-amber-500/5 transition-colors"
              >
                <div className="col-span-4 font-semibold text-sm sm:text-base text-foreground flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />
                  {row.aspect}
                </div>

                <div className="col-span-4 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 flex items-start gap-2 bg-zinc-50 dark:bg-zinc-800/40 p-3 rounded-xl md:bg-transparent md:p-0">
                  <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{row.traditional}</span>
                </div>

                <div className="col-span-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200 font-medium flex items-start gap-2 bg-amber-500/10 dark:bg-amber-950/20 p-3 rounded-xl md:bg-transparent md:p-0">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{row.digital}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
