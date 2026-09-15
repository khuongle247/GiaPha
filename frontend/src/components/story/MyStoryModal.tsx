import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Heart, MapPin, Calendar, Sparkles } from 'lucide-react';

interface MyStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MyStoryModal({ isOpen, onClose }: MyStoryModalProps) {
  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6">
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm cursor-pointer"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-[#FAF7F2] dark:bg-zinc-900 border-2 border-amber-600/30 dark:border-amber-400/30 shadow-2xl overflow-hidden z-10"
            role="dialog"
            aria-modal="true"
            aria-label="Tâm sự người sáng lập"
          >
            {/* Header Sticky */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-amber-600/15 bg-[#FAF7F2]/90 dark:bg-zinc-900/90 backdrop-blur-md shrink-0">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-300">
                <MapPin className="w-4 h-4 text-amber-600" />
                <span>Người con miền Tây · Tiền Giang</span>
              </div>
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-amber-500/10 hover:bg-amber-500/20 text-foreground flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Đóng tâm sự"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Story Body */}
            <div className="overflow-y-auto px-6 sm:px-10 py-8 space-y-6 text-foreground/90 font-sans text-sm sm:text-base leading-relaxed selection:bg-amber-500/30">
              {/* Title & Sub */}
              <div className="space-y-2 border-b border-amber-600/15 pb-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Lời Tự Sự Chân Thành</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold font-serif text-foreground">
                  Vì sao tôi bắt đầu xây dựng Gia Phả?
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground italic">
                  Gửi những ai luôn đau đáu nhớ về một nếp nhà xưa...
                </p>
              </div>

              {/* Story Content */}
              <div className="space-y-5 text-justify sm:text-left">
                <p>
                  Tôi sinh ra và lớn lên ở Tiền Giang — mảnh đất hiền hòa bên dòng sông Tiền mênh mang sóng nước. Tuổi thơ của tôi gắn liền với những buổi trưa trốn ngủ ra bờ mương câu cá, những mùa nước nổi xuồng ghe rộn rã, và đặc biệt là những dịp gia đình sum họp.
                </p>

                <p>
                  Ở quê tôi, đám giỗ luôn là một ngày hội thiêng liêng. Phong tục miền Tây từ xưa đến nay luôn làm giỗ <strong>hai ngày</strong>: ngày trước mất gọi là <em>Tiên Thường</em> (hay cúng tiên) để rước tiên linh và làm mâm cỗ chuẩn bị; ngày hôm sau là ngày <em>Chánh Giỗ</em>. Từ tờ mờ sáng ngày Tiên Thường, tiếng các bà, các mẹ xúm xít nhóm bếp, mùi cà ri thơm nồng, tiếng dao thớt rộn ràng khắp gian bếp sau. Ngoài sân, các chú các bác kê bàn tròn, nhấp chén trà, chén rượu sen và rôm rả kể lại chuyện ông cha đi khai hoang, khẩn đất thuở trước.
                </p>

                <div className="p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-400/10 border-l-4 border-amber-600 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Nếp Nhà Truyền Lại</span>
                  </div>
                  <p className="italic text-xs sm:text-sm text-amber-950 dark:text-amber-100">
                    “Dù làm ăn xa xôi cỡ nào, tới ngày giỗ ông bà hay ba mươi Tết, cả nhà cũng ráng sắp xếp về quây quần. Ngồi ăn một chén cơm cúng, nhìn mặt bà con chòm xóm cho ấm lòng.”
                  </p>
                </div>

                <p>
                  Rồi năm tháng trôi qua. Tôi rời quê lên thành phố học tập và làm việc. Giữa vòng xoáy của công việc, deadline và nhịp sống số hối hả, những chuyến xe về quê thưa dần. Một năm chỉ về được vài ba bận chớp nhoáng. Mỗi lần về, tôi chợt thắt lòng khi nhận ra tóc cha mẹ đã bạc thêm nhiều sợi, những cụ già trong xóm từng bẹo má tôi ngày nhỏ nay đã thành người thiên cổ, và trên bàn thờ lại có thêm di ảnh mới.
                </p>

                <p>
                  Một ngày nọ, tôi hỏi đứa cháu nhỏ trong nhà: <em>“Con có biết ông cố, bà cố tên gì không?”</em>. Đứa nhỏ ngơ ngác lắc đầu. Câu trả lời hồn nhiên ấy như một gáo nước lạnh tạt vào tâm can tôi. 
                </p>

                <p>
                  Tôi nhận ra: <strong>Nếu thế hệ chúng ta không chủ động ghi chép lại, chỉ qua một hoặc hai thế hệ nữa, con cháu sẽ hoàn toàn không biết cội nguồn mình bắt đầu từ đâu.</strong> Cuốn sổ gia phả bằng giấy cũ kỹ ở quê thì mối mọt, mục nát theo thời gian; họ hàng thì phân tán khắp các tỉnh thành, thậm chí định cư ở nước ngoài, không mấy khi có dịp liên lạc.
                </p>

                <blockquote className="border-l-2 border-amber-600/40 pl-4 py-1 italic text-muted-foreground text-sm">
                  “Cây có cội mới trổ cành xanh lá, nước có nguồn mới bủa khắp rạch sông. Con người ta sinh ra ai cũng có tổ tiên nguồn cội. Giữ gia phả không phải để phô trương dòng dõi, mà là để con cháu biết sống cho xứng đáng và biết nhớ về nơi chôn nhau cắt rốn.”
                </blockquote>

                <p>
                  Đó là lý do nền tảng <strong>Gia Phả</strong> này ra đời. Tôi không xây dựng nó như một công cụ thương mại khô khan. Tôi muốn tạo nên một <strong>“ngôi nhà chung số”</strong> trang trọng, ấm áp và dễ dùng cho mọi gia đình Việt Nam. Nơi mà một bác nông dân ở quê hay một bạn trẻ làm công nghệ đều có thể dễ dàng tra cứu xem mình gọi một người bà con là gì, xem ngày giỗ của tổ tiên để không bao giờ quên thắp nén nhang tri ân, và lưu lại từng tấm ảnh, từng câu chuyện gia đình cho trăm năm sau.
                </p>
              </div>

              {/* Footer Note */}
              <div className="pt-6 border-t border-amber-600/15 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Heart className="w-4 h-4 text-rose-600 fill-rose-600/30" />
                  <span>Viết từ đáy lòng của một người con Tiền Giang</span>
                </div>
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-zinc-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Khép lại tâm sự
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
