import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutDashboard, Plus, LogIn, LogOut, Menu, X, BookOpen } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../services/authStore';
import ThemeToggle from './ThemeToggle';
import { toast } from 'react-hot-toast';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, logout, user } = useAuthStore();

  const navItems = [
    { path: '/', icon: Home, label: 'Trang Chủ' },
    { path: '/story', icon: BookOpen, label: 'Về Một Nếp Nhà' },
    // { path: '/discover', icon: Compass, label: 'Khám Phá' }, // Tạm ẩn trang Khám Phá
    ...(isAuthenticated
      ? [
          { path: '/dashboard', icon: LayoutDashboard, label: 'Gia Phả Của Tôi' },
          { path: '/f/new', icon: Plus, label: 'Tạo Gia Phả' },
        ]
      : []),
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    toast.success('Đăng xuất thành công!');
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col text-foreground transition-colors duration-300 relative overflow-hidden">
      {/* ===== AMBIENT GLOWS ===== */}
      <div className="absolute top-[5%] left-[-10%] w-[65vw] h-[65vw] rounded-full bg-amber-500/5 dark:bg-amber-500/8 blur-[150px] pointer-events-none -z-10" />
      <div className="absolute top-[40%] right-[-12%] w-[50vw] h-[50vw] rounded-full bg-emerald-500/5 dark:bg-emerald-500/8 blur-[140px] pointer-events-none -z-10" />

      {/* ===== HEADER ===== */}
      <header className="sticky top-0 z-40 w-full glass-heritage border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center border border-amber-600/30 group-hover:border-amber-500 transition-all duration-300 shadow-sm">
                  <img
                    src="/Logo_GiaPha.png"
                    alt="Logo Gia Phả"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              </div>
              <div className="hidden sm:block text-left">
                <h1 className="text-base sm:text-lg font-bold leading-tight font-serif tracking-wide text-foreground group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                  Gia Phả Dòng Họ
                </h1>
                <p className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold tracking-wider">
                  Vẹn nguyên cội nguồn
                </p>
              </div>
              <div className="sm:hidden text-left">
                <h1 className="text-base font-bold font-serif">Gia Phả</h1>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      active
                        ? 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-white shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                    {active && (
                      <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-primary rounded-full" />
                    )}
                  </Link>
                );
              })}
              
              {/* Auth and Theme panel on desktop */}
              <div className="ml-4 pl-4 border-l border-zinc-300 dark:border-zinc-800 flex items-center gap-3">
                <ThemeToggle />
                
                {isAuthenticated ? (
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300">
                      {user?.role === 'SUPER_ADMIN' ? 'S.Admin' : 'Thành Viên'}
                    </span>
                    <button
                      onClick={handleLogout}
                      className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 active:scale-[0.98] transition-all"
                      title="Đăng xuất"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  !isActive('/login') && !isActive('/register') && (
                    <Link
                      to="/login"
                      className="btn-modern-primary text-xs py-2 px-4 inline-flex items-center gap-1.5"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Đăng Nhập
                    </Link>
                  )
                )}
              </div>
            </nav>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center gap-2">
              <ThemeToggle />
              <button
                className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md shadow-xl animate-fadeInDown">
            <div className="px-4 py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      active
                        ? 'bg-primary/10 text-primary dark:text-white font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/30'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'text-primary' : 'text-zinc-400 dark:text-zinc-500'}`} />
                    {item.label}
                  </Link>
                );
              })}
              
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-col gap-2">
                {isAuthenticated ? (
                  <>
                    <div className="flex items-center justify-between px-4 py-2">
                      <span className="text-xs text-muted-foreground font-semibold">Vai trò</span>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300">
                        {user?.role === 'SUPER_ADMIN' ? 'S.Admin' : 'Thành Viên'}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-red-500 bg-red-50/50 dark:bg-red-950/10 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                    >
                      <LogOut className="w-4 h-4" />
                      Đăng Xuất
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium bg-primary text-white hover:bg-primary/95 shadow-sm transition-all"
                  >
                    <LogIn className="w-4 h-4" />
                    Đăng Nhập
                  </Link>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      {/* ===== MAIN CONTENT ===== */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-amber-600/15 dark:border-amber-400/15 bg-white/80 dark:bg-zinc-950/80 text-foreground transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            {/* Brand */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl overflow-hidden bg-amber-600/15 flex items-center justify-center border border-amber-600/30">
                  <img src="/Logo_GiaPha.png" alt="Logo Gia Phả" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="text-base font-bold font-serif tracking-wider">Gia Phả Dòng Họ</h3>
                  <p className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">Vẹn nguyên cội nguồn, trường tồn ngàn năm</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
                Nền tảng số gìn giữ cội nguồn &amp; gia phong Việt Nam. Kết hợp công nghệ hiện đại với sự tôn kính sâu sắc tổ tiên và phong tục cúng giỗ truyền đời.
              </p>
            </div>

            {/* Quick Links */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-widest">
                Đường Dẫn Nhanh
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {navItems.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="hover:text-amber-600 transition-colors text-muted-foreground"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Cultural Motto */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-widest">
                Bảo Tồn Bản Sắc
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tự hào gìn giữ nếp nhà Việt Nam, tôn vinh ngày cúng giỗ Tiên Thường (ngày dưới) Nam Bộ, kết nối con cháu muôn phương hướng về gốc tổ.
              </p>
              <div className="text-xs text-amber-800 dark:text-amber-300 font-serif italic pt-1">
                “Cây có cội mới nở cành xanh ngọn — Nước có nguồn mới chảy xiết thành sông”
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-muted-foreground">
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <p>© 2026 Gia Phả Dòng Họ. Giữ trọn cội nguồn — Trường tồn ngàn năm.</p>
            </div>
            <p className="font-serif italic text-amber-800/80 dark:text-amber-400/80">
              Đạo hiếu lưu truyền — Con thảo cháu hiền muôn thuở vinh hoa
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}