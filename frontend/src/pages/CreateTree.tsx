import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { TreePine, Lock, Users2, Globe } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../services/api';

export default function CreateTree() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [privacy, setPrivacy] = useState<'PRIVATE' | 'FAMILY_ONLY' | 'PUBLIC'>('PRIVATE');
  const { register, handleSubmit } = useForm<{ name: string; surname?: string; description?: string }>();

  const onSubmit = async (d: any) => {
    setLoading(true);
    try {
      const r = await api.post('/family-trees', { ...d, privacy });
      toast.success('Gia phả đã được tạo! Bạn là chủ của nó.');
      navigate(`/f/${r.data.id}`);
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không tạo được gia phả');
    } finally {
      setLoading(false);
    }
  };

  const options = [
    { value: 'PRIVATE', icon: Lock, title: 'Riêng tư', desc: 'Chỉ thành viên được mời xem được' },
    { value: 'FAMILY_ONLY', icon: Users2, title: 'Họ hàng', desc: 'Ai có link mời cũng xem được' },
    { value: 'PUBLIC', icon: Globe, title: 'Công khai', desc: 'Hiển thị trong trang Khám phá' },
  ] as const;

  return (
    <div className="min-h-[80vh] flex items-start justify-center px-4 py-12 text-foreground">
      <motion.form initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} onSubmit={handleSubmit(onSubmit)} className="w-full max-w-xl space-y-6">
        <div className="text-center">
          <TreePine className="w-10 h-10 mx-auto text-emerald-600 mb-3" />
          <h1 className="text-2xl font-bold font-serif">Tạo gia phả cho gia đình bạn</h1>
          <p className="text-sm text-muted-foreground mt-1">Bạn sẽ trở thành <b>OWNER</b> — toàn quyền quản trị cây này.</p>
        </div>

        <div className="bg-card rounded-2xl border p-6 shadow-sm space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Tên gia phả *</label>
            <input {...register('name', { required: true, minLength: 2 })} placeholder="VD: Gia phả gia đình Lê Hà Nội" className="w-full px-4 py-3 rounded-xl border bg-transparent focus:ring-2 ring-amber-400/50 outline-none" required />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Họ (tuỳ chọn)</label>
            <input {...register('surname')} maxLength={40} placeholder="Lê" className="w-full px-4 py-3 rounded-xl border bg-transparent focus:ring-2 ring-amber-400/50 outline-none" />
            <p className="text-[11px] text-muted-foreground mt-1">Họ chỉ là thông tin mô tả — các gia phả cùng họ vẫn độc lập tuyệt đối.</p>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Mô tả</label>
            <textarea {...register('description')} rows={2} maxLength={500} placeholder="Nguồn gốc, vùng miền…" className="w-full px-4 py-3 rounded-xl border bg-transparent focus:ring-2 ring-amber-400/50 outline-none resize-none" />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Quyền riêng tư</label>
            <div className="grid grid-cols-3 gap-2">
              {options.map((o) => (
                <button type="button" key={o.value} onClick={() => setPrivacy(o.value)}
                  className={`p-3 rounded-xl border text-left transition-all ${privacy === o.value ? 'border-amber-500 bg-amber-500/10' : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'}`}>
                  <o.icon className={`w-4 h-4 mb-1 ${privacy === o.value ? 'text-amber-500' : 'text-zinc-400'}`} />
                  <div className="text-xs font-bold">{o.title}</div>
                  <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">{o.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <button disabled={loading} className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50">
          {loading ? 'Đang tạo…' : '🌱 Tạo gia phả'}
        </button>
      </motion.form>
    </div>
  );
}
