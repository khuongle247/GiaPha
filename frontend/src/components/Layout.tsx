import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, Users, GitBranch, Newspaper, Calendar, LogIn, LogOut, Menu, X, Palmtree } from 'lucide-react';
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
    { path: '/family-tree', icon: GitBranch, label: 'Gia Phả' },
    { path: '/members', icon: Users, label: 'Thành Viên' },
    { path: '/news', icon: Newspaper, label: 'Tin Tức' },
    { path: '/events', icon: Calendar, label: 'Sự Kiện' },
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
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-300 relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute top-[10%] left-[-15%] w-[60vw] h-[60vw] rounded-full bg-blue-500/5 dark:bg-blue-500/10 blur-[130px] pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute top-[45%] right-[-15%] w-[55vw] h-[55vw] rounded-full bg-rose-500/5 dark:bg-rose-500/8 blur-[130px] pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '10s' }} />
      <div className="absolute top-[80%] left-[10%] w-[60vw] h-[60vw] rounded-full bg-amber-500/3 dark:bg-amber-500/6 blur-[130px] pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '12s' }} />

      {/* ===== HEADER ===== */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="w-10 h-10 sm:w-11 sm:h-11 bg-primary/10 dark:bg-zinc-800 rounded-xl flex items-center justify-center border border-primary/20 group-hover:bg-primary/20 transition-all duration-300">
                  <Palmtree className="w-5 h-5 sm:w-6 sm:h-6 text-primary dark:text-zinc-300" />
                </div>
              </div>
              <div className="hidden sm:block text-left">
                <h1 className="text-base sm:text-lg font-bold leading-tight font-serif tracking-wide">
                  Gia Phả Dòng Họ
                </h1>
                <p className="text-[10px] text-muted-foreground font-semibold tracking-widest uppercase">
                  Miền Tây Nam Bộ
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
                      {user?.role === 'SUPER_ADMIN' ? 'S.Admin' : user?.role === 'ADMIN' ? 'Admin' : 'Thành Viên'}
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
                        {user?.role === 'SUPER_ADMIN' ? 'S.Admin' : user?.role === 'ADMIN' ? 'Admin' : 'Thành Viên'}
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
      <footer className="border-t border-zinc-200/60 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/80 text-zinc-650 dark:text-zinc-400 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            {/* Brand */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary/10 dark:bg-zinc-800 rounded-lg flex items-center justify-center">
                  <Palmtree className="w-4 h-4 text-primary dark:text-zinc-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold font-serif tracking-wider">Gia Phả Dòng Họ</h3>
                  <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest">Sông nước, muôn đời</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
                Hệ thống quản lý phả hệ hiện đại được thiết kế riêng cho các dòng tộc miền Tây Nam Bộ, giúp kết nối, lưu giữ và tôn vinh nguồn cội gia đình qua các thế hệ.
              </p>
            </div>

            {/* Quick Links */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-200 uppercase tracking-widest">
                Đường Dẫn Nhanh
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {navItems.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="hover:text-primary transition-colors text-muted-foreground"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Cultural Motto */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-200 uppercase tracking-widest">
                Bảo Tồn Bản Sắc
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tự hào gìn giữ nếp nhà Việt Nam, mang tinh thần phóng khoáng sông nước Mekong, kết nối con cháu gần xa hướng về gốc tổ.
              </p>
              <div className="flex items-center gap-2">
                {['🌴', '🌾', '⛵'].map((emoji, i) => (
                  <span key={i} className="w-7 h-7 rounded-lg bg-zinc-200/50 dark:bg-zinc-800/50 flex items-center justify-center text-xs shadow-inner">
                    {emoji}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-8 pt-6 border-t border-zinc-200/50 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-muted-foreground">
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <p>© 2026 Gia Phả Miền Nam. Tất cả quyền được bảo lưu.</p>
              <span className="hidden sm:inline text-zinc-300 dark:text-zinc-800">•</span>
              <p className="font-medium text-zinc-700 dark:text-zinc-300">
                Created by <span className="text-primary">Kyro</span>
              </p>
            </div>
            <p className="font-serif italic text-zinc-400 dark:text-zinc-650">
              "Nước chảy xuôi dòng, con cháu đồng tâm" — Kết nối nguồn cội
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}