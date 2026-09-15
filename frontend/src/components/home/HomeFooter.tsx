import { Link } from 'react-router-dom';
import { Heart, Sparkles, BookOpen } from 'lucide-react';

export default function HomeFooter() {
  return (
    <footer className="pt-14 pb-10 border-t border-amber-600/15 dark:border-amber-400/15 bg-white/60 dark:bg-zinc-950/60 backdrop-blur-sm text-foreground">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-8 pb-10 border-b border-zinc-200 dark:border-zinc-800">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl overflow-hidden bg-amber-600/15 flex items-center justify-center border border-amber-600/30">
                <img src="/Logo_GiaPha.png" alt="Logo Gia Phả" className="w-full h-full object-cover" />
              </div>
              <span className="text-xl font-bold font-serif tracking-tight text-foreground">
                Gia Phả Dòng Họ
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-sm leading-relaxed">
              Nền tảng số gìn giữ cội nguồn &amp; gia phong Việt Nam. 
              Kết nối muôn nhánh con cháu về chung một gốc, vẹn nguyên đạo hiếu qua muôn đời.
            </p>
            <p className="text-xs italic text-amber-800 dark:text-amber-400/90 font-serif">
              “Con người có tổ có tông — Như cây có cội, như sông có nguồn.”
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 mb-3">
              Tính Năng &amp; Điều Hướng
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
              <li>
                <Link to="/register" className="hover:text-amber-600 transition-colors">
                  Khởi tạo cây gia phả mới
                </Link>
              </li>
              <li>
                <Link to="/join" className="hover:text-amber-600 transition-colors">
                  Tham gia bằng mã mời / link nhóm
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-amber-600 transition-colors">
                  Đăng nhập tài khoản thành viên
                </Link>
              </li>
            </ul>
          </div>

          {/* Cultural Standards */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 mb-3">
              Phong Tục &amp; Di Sản
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Lịch cúng giỗ Tiên Thường (ngày dưới)</span>
              </li>
              <li className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                <span>Lưu giữ hương ước &amp; cột mốc gia tộc</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-500" />
                <span>Tôn vinh đạo hiếu &amp; kết nối người già</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} GiaPhả. Giữ trọn cội nguồn — Trường tồn ngàn năm.</p>
          <p className="flex items-center gap-1">
            Được gìn giữ với tấm lòng thành kính <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
          </p>
        </div>
      </div>
    </footer>
  );
}
