import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { UserPlus, Mail, Lock, Eye, EyeOff, User } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../services/api';
import { useAuthStore } from '../services/authStore';
import AuthSplitLayout from '../components/auth/AuthSplitLayout';
import { getSafeContinueUrl } from '../utils/safeContinue';

interface RegisterForm {
  fullName: string;
  email: string;
  password: string;
}

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const loginStore = useAuthStore((state) => state.login);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<RegisterForm>();

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true);
    try {
      await api.post('/auth/register', data);
      // Tự động đăng nhập sau khi đăng ký thành công
      const res = await api.post('/auth/login', { email: data.email, password: data.password });
      loginStore(res.data.user, res.data.access_token);
      toast.success('Khởi tạo tài khoản thành công! Hãy tạo gia phả đầu tiên của bạn 🌱');
      const continueParam = searchParams.get('continue');
      navigate(getSafeContinueUrl(continueParam));
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại.';
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      visualTitle="Khởi tạo di sản cho con cháu ngàn đời"
      visualSubtitle="Mỗi gia đình là một nhánh cây đại thụ. Hãy bắt đầu ghi lại câu chuyện của ông bà, cha mẹ hôm nay để lưu giữ trường tồn."
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full"
      >
        {/* Mobile-only Top Brand Header */}
        <div className="lg:hidden text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-amber-600/15 flex items-center justify-center border border-amber-600/30">
              <img src="/Logo_GiaPha.png" alt="Logo Gia Phả" className="w-full h-full object-cover" />
            </div>
            <span className="font-serif font-bold text-lg text-foreground">Gia Phả Dòng Họ</span>
          </Link>
        </div>

        {/* Form Card */}
        <div className="bg-white/95 dark:bg-zinc-900/95 border border-amber-600/20 dark:border-amber-400/15 rounded-3xl p-6 sm:p-8 shadow-lg">
          <div className="text-center mb-7">
            <h2 className="text-2xl font-bold font-serif text-foreground">Tạo Tài Khoản Mới</h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Miễn phí — khởi tạo cây gia phả dòng họ chỉ mất vài phút
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-5">
            {/* Họ và tên */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                Họ và tên của bạn
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Nguyễn Văn A"
                  autoComplete="name"
                  {...register('fullName', {
                    required: 'Vui lòng nhập họ tên',
                    minLength: { value: 2, message: 'Họ tên quá ngắn' }
                  })}
                  className={`input-modern pl-11 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 ${
                    errors.fullName ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500' : ''
                  }`}
                />
              </div>
              {errors.fullName && (
                <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-500 rounded-full" />
                  {errors.fullName.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="email"
                  placeholder="ten@domain.com"
                  autoComplete="email"
                  {...register('email', {
                    required: 'Email là bắt buộc',
                    pattern: { value: /^\S+@\S+\.\S+$/, message: 'Email không hợp lệ' }
                  })}
                  className={`input-modern pl-11 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 ${
                    errors.email ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500' : ''
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-500 rounded-full" />
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Mật khẩu */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Tối thiểu 6 ký tự"
                  autoComplete="new-password"
                  {...register('password', {
                    required: 'Mật khẩu là bắt buộc',
                    minLength: { value: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' }
                  })}
                  className={`input-modern pl-11 pr-11 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 ${
                    errors.password ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors p-1"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">
                  <span className="w-1 h-1 bg-red-500 rounded-full" />
                  {errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl font-bold text-white bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 dark:text-zinc-950 shadow-md shadow-amber-600/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin w-4 h-4 text-white dark:text-zinc-950" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Đang khởi tạo...
                </span>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Tạo Tài Khoản
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-zinc-200 dark:border-zinc-800 text-center text-xs text-muted-foreground">
            Đã có tài khoản?{' '}
            <Link
              to={searchParams.get('continue') ? `/login?continue=${encodeURIComponent(searchParams.get('continue')!)}` : '/login'}
              className="text-amber-600 dark:text-amber-400 font-semibold hover:underline"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </motion.div>
    </AuthSplitLayout>
  );
}