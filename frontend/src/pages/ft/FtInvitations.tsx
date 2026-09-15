import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import {
  Plus,
  MailPlus,
  Trash2,
  Copy,
  Users,
  RefreshCw,
  Power,
  Share2,
  UserCheck,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
} from 'lucide-react';
import api from '../../services/api';

export default function FtInvitations() {
  const { ftId } = useParams();
  const [invites, setInvites] = useState<any[]>([]);
  const [persons, setPersons] = useState<any[]>([]);
  const [groupInvite, setGroupInvite] = useState<{
    enabled: boolean;
    code: string;
    url: string;
    role: string;
  } | null>(null);
  const [loadingGroup, setLoadingGroup] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Claim Requests State
  const [claimRequests, setClaimRequests] = useState<any[]>([]);
  const [claimTab, setClaimTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING');
  const [processingClaimId, setProcessingClaimId] = useState<string | null>(null);

  const { register, handleSubmit, reset } = useForm<{ personId?: string; role: string; targetEmail?: string }>();

  const load = () => {
    api.get(`/family-trees/${ftId}/invitations`).then((r) => setInvites(r.data)).catch(() => {});
    api.get(`/family-trees/${ftId}/persons`).then((r) => setPersons(r.data)).catch(() => {});
    api.get(`/family-trees/${ftId}/group-invite`).then((r) => setGroupInvite(r.data)).catch(() => {});
    loadClaimRequests();
  };

  const loadClaimRequests = () => {
    api
      .get(`/family-trees/${ftId}/claim-requests`)
      .then((r) => setClaimRequests(r.data || []))
      .catch(() => {});
  };

  useEffect(load, [ftId]);

  const claimable = useMemo(() => persons.filter((p) => p.accountStatus !== 'CLAIMED'), [persons]);

  // Tạo lời mời cá nhân
  const create = async (d: any) => {
    try {
      const body: any = { role: d.role };
      if (d.personId) body.personId = d.personId;
      if (d.targetEmail) body.targetEmail = d.targetEmail;
      await api.post(`/family-trees/${ftId}/invitations`, body);
      toast.success('Đã tạo lời mời cá nhân');
      reset();
      setShowForm(false);
      load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi khi tạo lời mời');
    }
  };

  const copyIndividualLink = (token: string) => {
    navigator.clipboard.writeText(`${location.origin}/join?token=${token}`);
    toast.success('Đã sao chép link mời cá nhân');
  };

  const copyGroupLink = () => {
    if (!groupInvite?.url) return;
    navigator.clipboard.writeText(groupInvite.url);
    toast.success('Đã sao chép link mời nhóm dòng họ! Bạn có thể gửi qua Zalo/Messenger.');
  };

  const shareGroupLink = async () => {
    if (!groupInvite?.url) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Mời tham gia Gia Phả Dòng Họ',
          text: 'Tham gia gia phả dòng họ và xác nhận vị trí của bạn trong cây phả hệ:',
          url: groupInvite.url,
        });
      } catch {
        // Fallback to copy if user cancelled or failed
      }
    } else {
      copyGroupLink();
    }
  };

  const toggleGroupInvite = async () => {
    if (!groupInvite) return;
    setLoadingGroup(true);
    try {
      const res = await api.patch(`/family-trees/${ftId}/group-invite/toggle`, {
        enabled: !groupInvite.enabled,
      });
      setGroupInvite(res.data);
      toast.success(res.data.enabled ? 'Đã bật link mời nhóm' : 'Đã tắt link mời nhóm');
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi khi thay đổi trạng thái');
    } finally {
      setLoadingGroup(false);
    }
  };

  const regenerateGroupInvite = async () => {
    if (!window.confirm('Tạo link mới sẽ làm vô hiệu hóa đường link cũ. Bạn có chắc muốn tạo mã mới?')) return;
    setLoadingGroup(true);
    try {
      const res = await api.post(`/family-trees/${ftId}/group-invite/regenerate`);
      setGroupInvite(res.data);
      toast.success('Đã tạo đường link mời nhóm mới!');
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi khi đổi mã mời nhóm');
    } finally {
      setLoadingGroup(false);
    }
  };

  const cancel = async (id: string) => {
    try {
      await api.delete(`/family-trees/${ftId}/invitations/${id}`);
      toast.success('Đã thu hồi lời mời');
      load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi khi thu hồi lời mời');
    }
  };

  // Duyệt ClaimRequest
  const approveClaim = async (claimId: string) => {
    setProcessingClaimId(claimId);
    try {
      await api.post(`/family-trees/${ftId}/claim-requests/${claimId}/approve`);
      toast.success('Phê duyệt thành công! Nhân vật đã được liên kết với tài khoản thành viên.');
      loadClaimRequests();
      api.get(`/family-trees/${ftId}/persons`).then((r) => setPersons(r.data)).catch(() => {});
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Lỗi khi phê duyệt yêu cầu';
      toast.error(msg);
    } finally {
      setProcessingClaimId(null);
    }
  };

  // Từ chối ClaimRequest
  const rejectClaim = async (claimId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn từ chối yêu cầu nhận diện nhân vật này?')) return;
    setProcessingClaimId(claimId);
    try {
      await api.post(`/family-trees/${ftId}/claim-requests/${claimId}/reject`);
      toast.success('Đã từ chối yêu cầu.');
      loadClaimRequests();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi khi từ chối yêu cầu');
    } finally {
      setProcessingClaimId(null);
    }
  };

  // Lọc claim requests theo tab
  const filteredClaims = useMemo(() => {
    if (claimTab === 'ALL') return claimRequests;
    return claimRequests.filter((c) => c.status === claimTab);
  }, [claimRequests, claimTab]);

  const pendingCount = useMemo(() => {
    return claimRequests.filter((c) => c.status === 'PENDING').length;
  }, [claimRequests]);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8 text-foreground">
      {/* ===== CARD 1: LINK THAM GIA NHÓM DÒNG HỌ (GROUP JOIN LINK) ===== */}
      <div className="border rounded-2xl bg-card p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg font-serif flex items-center gap-2">
                Link tham gia nhóm dòng họ
                {groupInvite?.enabled ? (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                    Đang hoạt động
                  </span>
                ) : (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-zinc-500/15 text-zinc-600 border border-zinc-500/30">
                    Đã tắt
                  </span>
                )}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Gửi vào nhóm Zalo / Messenger của dòng họ. Người thân click vào có thể xem gia phả và chọn "Đây là tôi".
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              onClick={toggleGroupInvite}
              disabled={loadingGroup}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                groupInvite?.enabled
                  ? 'border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30'
                  : 'border-emerald-300 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {groupInvite?.enabled ? 'Tắt link' : 'Bật link'}
            </button>
            <button
              onClick={regenerateGroupInvite}
              disabled={loadingGroup}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-zinc-300 dark:border-zinc-700 hover:bg-muted inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Đổi link mới nếu link cũ bị lộ ra ngoài"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Đổi link mới
            </button>
          </div>
        </div>

        {groupInvite?.enabled ? (
          <div className="space-y-2 pt-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={groupInvite.url}
                className="flex-1 px-3.5 py-2.5 rounded-xl border bg-muted/30 text-xs font-mono select-all focus:outline-none"
              />
              <button
                onClick={copyGroupLink}
                className="px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                Sao chép link
              </button>
              <button
                onClick={shareGroupLink}
                className="px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
                title="Chia sẻ qua ứng dụng"
              >
                <Share2 className="w-3.5 h-3.5" />
                Chia sẻ
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              🛡️ Khi tham gia, người thân có thể vào xem phả hệ ngay với quyền <b>Thành viên xem (VIEWER)</b> hoặc gửi yêu cầu
              nhận diện nhân vật tương ứng trên cây.
            </p>
          </div>
        ) : (
          <div className="p-3 bg-zinc-100 dark:bg-zinc-800/50 rounded-xl text-xs text-muted-foreground">
            Link mời nhóm hiện đang tắt. Nhấn nút "Bật link" để cho phép người thân gia nhập qua đường link.
          </div>
        )}
      </div>

      {/* ===== CARD 2: YÊU CẦU XÁC NHẬN NHÂN VẬT ("ĐÂY LÀ TÔI") ===== */}
      <div className="border rounded-2xl bg-card p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold font-serif flex gap-2 items-center">
              <UserCheck className="w-5 h-5 text-amber-600" />
              Yêu cầu xác nhận nhân vật ("Đây là tôi")
              {pendingCount > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500 text-white font-bold">
                  {pendingCount} chờ duyệt
                </span>
              )}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Phê duyệt liên kết tài khoản của người thân với vị trí của họ trong sơ đồ phả hệ.
            </p>
          </div>

          {/* TABS LỌC TRẠNG THÁI */}
          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-800/60 rounded-xl text-xs font-semibold self-start sm:self-center">
            <button
              onClick={() => setClaimTab('PENDING')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                claimTab === 'PENDING' ? 'bg-white dark:bg-zinc-900 shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Chờ duyệt {pendingCount > 0 && `(${pendingCount})`}
            </button>
            <button
              onClick={() => setClaimTab('APPROVED')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                claimTab === 'APPROVED' ? 'bg-white dark:bg-zinc-900 shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Đã duyệt
            </button>
            <button
              onClick={() => setClaimTab('REJECTED')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                claimTab === 'REJECTED' ? 'bg-white dark:bg-zinc-900 shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Đã từ chối
            </button>
            <button
              onClick={() => setClaimTab('ALL')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                claimTab === 'ALL' ? 'bg-white dark:bg-zinc-900 shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Tất cả
            </button>
          </div>
        </div>

        {/* DANH SÁCH CLAIM REQUESTS */}
        <div className="space-y-3">
          {filteredClaims.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Không có yêu cầu nào trong mục này.
            </div>
          ) : (
            filteredClaims.map((claim) => (
              <div
                key={claim.id}
                className="p-4 rounded-xl border bg-card hover:border-amber-400/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-foreground">
                      {claim.user?.fullName || 'Người dùng'}
                    </span>
                    <span className="text-xs text-muted-foreground">({claim.user?.email})</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        claim.status === 'PENDING'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : claim.status === 'APPROVED'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : claim.status === 'REJECTED'
                          ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                          : 'bg-zinc-400/15 text-zinc-500'
                      }`}
                    >
                      {claim.status === 'PENDING'
                        ? 'Chờ duyệt'
                        : claim.status === 'APPROVED'
                        ? 'Đã duyệt'
                        : claim.status === 'REJECTED'
                        ? 'Đã từ chối'
                        : 'Đã hủy'}
                    </span>
                  </div>

                  <div className="text-xs text-foreground flex flex-wrap items-center gap-2">
                    <span>Muốn nhận diện nhân vật:</span>
                    <b className="text-amber-700 dark:text-amber-400">
                      {claim.person?.lastName ? `${claim.person.lastName} ` : ''}
                      {claim.person?.firstName}
                    </b>
                    {claim.person?.generation && (
                      <span className="text-muted-foreground">(Đời {claim.person.generation})</span>
                    )}
                    {claim.person?.birthOrder && (
                      <span className="text-muted-foreground">· Thứ {claim.person.birthOrder}</span>
                    )}
                  </div>

                  {claim.note && (
                    <div className="text-xs bg-muted/40 p-2 rounded-lg flex items-start gap-1.5 text-muted-foreground">
                      <MessageSquare className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>"{claim.note}"</span>
                    </div>
                  )}

                  <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Gửi lúc: {new Date(claim.createdAt).toLocaleString('vi-VN')}</span>
                  </div>
                </div>

                {claim.status === 'PENDING' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => approveClaim(claim.id)}
                      disabled={processingClaimId === claim.id}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" />
                      {processingClaimId === claim.id ? 'Đang xử lý…' : 'Phê duyệt'}
                    </button>
                    <button
                      onClick={() => rejectClaim(claim.id)}
                      disabled={processingClaimId === claim.id}
                      className="px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      Từ chối
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* ===== CARD 3: LỜI MỜI CÁ NHÂN (GẮN LIÊN KẾT NHÂN VẬT) ===== */}
      <div className="border rounded-2xl bg-card p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold font-serif flex gap-2 items-center">
              <MailPlus className="w-5 h-5 text-amber-600" /> Lời mời cá nhân (Mã dùng 1 lần)
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Gửi riêng cho từng người để chỉ định sẵn vai trò hoặc nhân vật tương ứng.
            </p>
          </div>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-primary dark:bg-amber-500 dark:text-zinc-900 text-white text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo lời mời cá nhân
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit(create)} className="border rounded-2xl p-5 space-y-4 bg-muted/20">
            <div>
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Gắn với nhân vật trên cây (Tránh trùng lặp nhân vật)
              </label>
              <select {...register('personId')} className="mt-1 w-full px-3 py-2.5 rounded-xl border bg-transparent text-sm">
                <option value="">— Nhân vật chung (không gắn node) —</option>
                {claimable.map((p) => (
                  <option key={p.id} value={p.id}>
                    {(p.lastName || '') + ' ' + p.firstName} · Đời {p.generation} [{p.accountStatus}]
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Vai trò khi vào</label>
                <select {...register('role', { required: true })} defaultValue="VIEWER" className="mt-1 w-full px-3 py-2.5 rounded-xl border bg-transparent text-sm">
                  {['ADMIN', 'EDITOR', 'VIEWER'].map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">Email nhận mời (tuỳ chọn)</label>
                <input
                  {...register('targetEmail')}
                  type="email"
                  placeholder="ten@email.com"
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border bg-transparent text-sm"
                />
              </div>
            </div>
            <button className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm cursor-pointer hover:bg-emerald-700">
              Tạo mã & Link mời cá nhân
            </button>
          </form>
        )}

        <ul className="space-y-3">
          {invites.map((i) => (
            <li key={i.id} className="border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              <div>
                <b>{i.person ? `${i.person.lastName || ''} ${i.person.firstName}` : i.targetEmail || '(link chung)'}</b>
                <span
                  className={`ml-2 text-[11px] px-2 py-0.5 rounded-full font-bold ${
                    i.status === 'PENDING'
                      ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      : i.status === 'ACCEPTED'
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : 'bg-zinc-400/20'
                  } `}
                >
                  {i.status}
                </span>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Vai trò: {i.role}
                  {i.expiresAt ? ` · Hết hạn ${new Date(i.expiresAt).toLocaleDateString('vi-VN')}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <code className="text-[10px] bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded max-w-[220px] truncate">
                  {i.token.slice(0, 24)}…
                </code>
                {i.status === 'PENDING' && (
                  <>
                    <button
                      onClick={() => copyIndividualLink(i.token)}
                      title="Sao chép link"
                      className="p-1.5 rounded-lg hover:bg-muted text-sky-600 cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => cancel(i.id)}
                      title="Thu hồi"
                      className="p-1.5 rounded-lg hover:bg-muted text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
          {invites.length === 0 && <p className="text-sm text-muted-foreground py-8 text-center">Chưa có lời mời cá nhân nào.</p>}
        </ul>
      </div>
    </div>
  );
}