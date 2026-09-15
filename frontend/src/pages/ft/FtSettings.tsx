import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Settings as SettingsIcon, Crown, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore, roleIn } from '../../services/authStore';

export default function FtSettings() {
  const { ftId } = useParams();
  const navigate = useNavigate();
  const me = useAuthStore((s) => s.user);
  const role = roleIn(me, ftId!) ?? '';
  const [tree, setTree] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const { register, handleSubmit, reset } = useForm<any>();

  useEffect(() => {
    api.get(`/family-trees/${ftId}`).then((r) => {
      setTree(r.data);
      reset({ name: r.data.name, surname: r.data.surname || '', description: r.data.description || '' });
    }).catch(() => {});
    api.get(`/family-trees/${ftId}/members`).then((r) => setMembers(r.data)).catch(() => {});
  }, [ftId, reset]);

  if (role !== 'OWNER') {
    return <div className="p-10 text-center text-muted-foreground">Chỉ chủ gia phả (OWNER) mới truy cập được trang này.</div>;
  }

  const saveGeneral = async (d: any) => {
    try {
      await api.patch(`/family-trees/${ftId}`, { ...d, privacy: tree.privacy });
      toast.success('Đã lưu thông tin');
    } catch (e: any) { toast.error(e.response?.data?.message || 'Lỗi'); }
  };

  const changePrivacy = async (privacy: string) => {
    try {
      await api.patch(`/family-trees/${ftId}`, { privacy });
      setTree({ ...tree, privacy });
      const me2 = await api.post('/auth/me');
      useAuthStore.getState().setMemberships(me2.data.memberships ?? []);
      toast.success('Đã đổi chế độ riêng tư');
    } catch (e: any) { toast.error(e.response?.data?.message || 'Lỗi'); }
  };

  const changeSetting = async (key: string, value: boolean) => {
    try {
      await api.patch(`/family-trees/${ftId}/settings`, { [key]: value });
      setTree({ ...tree, settings: { ...tree.settings, [key]: value } });
      toast.success('Đã cập nhật cài đặt');
    } catch (e: any) { toast.error(e.response?.data?.message || 'Lỗi'); }
  };

  const transfer = async (userId: string) => {
    if (!confirm('Chuyển quyền OWNER cho người này? Bạn sẽ trở thành ADMIN.')) return;
    try {
      await api.post(`/family-trees/${ftId}/transfer-ownership`, { newOwnerUserId: userId });
      toast.success('Đã chuyển quyền sở hữu');
      const me2 = await api.post('/auth/me');
      useAuthStore.getState().setMemberships(me2.data.memberships ?? []);
      navigate('/dashboard');
    } catch (e: any) { toast.error(e.response?.data?.message || 'Lỗi'); }
  };

  const deleteTree = async () => {
    if (!confirm('XÓA TOÀN BỘ gia phả này?')) return;
    try {
      await api.delete(`/family-trees/${ftId}`);
      toast.success('Đã xóa gia phả');
      const me2 = await api.post('/auth/me');
      useAuthStore.getState().setMemberships(me2.data.memberships ?? []);
      navigate('/dashboard');
    } catch (e: any) { toast.error(e.response?.data?.message || 'Lỗi'); }
  };

  const adminCandidates = members.filter((m) => m.role === 'ADMIN' || m.role === 'EDITOR');

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-xl font-bold font-serif flex items-center gap-2"><SettingsIcon className="w-5 h-5" /> Cài đặt gia phả</h1>

      <form onSubmit={handleSubmit(saveGeneral)} className="bg-card border rounded-2xl p-5 space-y-3">
        <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">Thông tin chung</h2>
        <input {...register('name', { required: true })} className="w-full px-3 py-2.5 rounded-xl border bg-transparent text-sm" />
        <input {...register('surname')} placeholder="Họ" className="w-full px-3 py-2.5 rounded-xl border bg-transparent text-sm" />
        <textarea {...register('description')} rows={2} className="w-full px-3 py-2.5 rounded-xl border bg-transparent text-sm resize-none" />
        <button className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold">Lưu</button>
      </form>

      <div className="bg-card border rounded-2xl p-5 space-y-3">
        <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">Quyền riêng tư</h2>
        <div className="grid grid-cols-3 gap-2">
          {['PRIVATE', 'FAMILY_ONLY', 'PUBLIC'].map((p) => (
            <button key={p} type="button" onClick={() => changePrivacy(p)}
              className={`p-2.5 rounded-xl border text-xs font-bold ${tree?.privacy === p ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400' : 'border-zinc-200 dark:border-zinc-800'}`}>
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-card border rounded-2xl p-5 space-y-3">
        <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">Cấu hình nâng cao</h2>
        {([
          ['hideLivingDetails', 'Ẩn thông tin nhạy cảm của người còn sống ở chế độ công khai'],
          ['editorScopeOwnBranch', 'EDITOR chỉ được sửa nhân vật do chính mình tạo'],
        ] as const).map(([k, label]) => (
          <label key={k} className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={!!tree?.settings?.[k]} onChange={(e) => changeSetting(k, e.target.checked)} className="w-4 h-4 accent-amber-500" />
            {label}
          </label>
        ))}
      </div>

      <div className="bg-card border rounded-2xl p-5 space-y-3">
        <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2"><Crown className="w-4 h-4 text-amber-500" /> Chuyển quyền sở hữu</h2>
        {adminCandidates.length === 0 ? (
          <p className="text-xs text-muted-foreground">Chưa có ADMIN/EDITOR nào để chuyển quyền.</p>
        ) : (
          <div className="space-y-2">
            {adminCandidates.map((m) => (
              <div key={m.id} className="flex items-center justify-between text-sm">
                <span>{m.user.fullName || m.user.email} <span className="text-xs text-muted-foreground">({m.role})</span></span>
                <button onClick={() => transfer(m.userId)} className="text-xs px-3 py-1.5 rounded-lg border border-amber-400 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950">Chuyển quyền</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border border-red-200 dark:border-red-900 rounded-2xl p-5 space-y-3">
        <h2 className="font-bold text-sm uppercase tracking-wider text-red-600 flex items-center gap-2"><Trash2 className="w-4 h-4" /> Vùng nguy hiểm</h2>
        <p className="text-xs text-muted-foreground">Xóa gia phả sẽ ẩn toàn bộ dữ liệu (soft-delete).</p>
        <button onClick={deleteTree} className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700">Xóa gia phả này</button>
      </div>
    </div>
  );
}