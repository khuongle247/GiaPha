import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import {
  Mail,
  KeyRound,
  Users,
  Search,
  UserCheck,
  Clock,
  AlertTriangle,
  X,
  Send,
  Eye,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { useAuthStore } from '../services/authStore';

interface ClaimablePersonPreview {
  id: string;
  displayName: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null;
  generation: number | null;
  birthOrder: number | null;
  birthYear: number | null;
  claimable: boolean;
  isClaimed: boolean;
}

interface IndividualInvitePreview {
  familyTree: { name: string; slug: string };
  inviter?: { fullName?: string | null; email: string };
  role: string;
  person: { firstName: string; lastName: string | null; gender?: string; generation?: number; deathDate?: string | null } | null;
}

interface GroupInvitePreview {
  type: 'GROUP_INVITE';
  code: string;
  familyTree: { id: string; name: string; slug?: string; description: string | null; coverImage?: string | null };
  owner: { id: string; fullName: string | null } | null;
  memberCount: number;
  role: string;
  claimablePersons?: ClaimablePersonPreview[];
}

export default function JoinTree() {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const user = useAuthStore((state) => state.user);

  const [individualPreview, setIndividualPreview] = useState<IndividualInvitePreview | null>(null);
  const [groupPreview, setGroupPreview] = useState<GroupInvitePreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [joining, setJoining] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Claim state
  const [selectedPerson, setSelectedPerson] = useState<ClaimablePersonPreview | null>(null);
  const [claimNote, setClaimNote] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [pendingClaim, setPendingClaim] = useState<any | null>(null);
  const [cancellingClaim, setCancellingClaim] = useState(false);

  const { register, handleSubmit, getValues, setValue } = useForm<{ token: string }>();

  // Kiểm tra yêu cầu PENDING hiện tại của user trong gia phả
  const fetchMyPending = async (ftId: string) => {
    if (!user) return;
    try {
      const res = await api.get(`/family-trees/${ftId}/claim-requests/my-pending`);
      setPendingClaim(res.data || null);
    } catch {
      setPendingClaim(null);
    }
  };

  const lookUp = async (inputStr: string) => {
    const code = inputStr?.trim();
    if (!code) return;
    setLoading(true);
    setIndividualPreview(null);
    setGroupPreview(null);

    // Try group invite lookup first
    try {
      const groupRes = await api.get(`/invitations/group/${code}`);
      if (groupRes.data?.type === 'GROUP_INVITE') {
        setGroupPreview(groupRes.data);
        if (groupRes.data.familyTree?.id && user) {
          fetchMyPending(groupRes.data.familyTree.id);
        }
        setLoading(false);
        return;
      }
    } catch {
      // If group lookup fails, try individual invite lookup
    }

    try {
      const indRes = await api.get(`/invitations/${code}`);
      setIndividualPreview(indRes.data);
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Mã mời không hợp lệ hoặc link đã hết hạn');
    } finally {
      setLoading(false);
    }
  };

  // Tự điền & tra mã nếu vào bằng link mời ?group=... hoặc ?token=...
  useEffect(() => {
    const groupCode = sp.get('group');
    const token = sp.get('token');

    if (groupCode) {
      setValue('token', groupCode);
      lookUp(groupCode);
    } else if (token) {
      setValue('token', token);
      lookUp(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nếu URL có ?person=... và groupPreview đã load
  useEffect(() => {
    const targetPersonId = sp.get('person');
    if (targetPersonId && groupPreview?.claimablePersons && !selectedPerson && !pendingClaim) {
      const matched = groupPreview.claimablePersons.find((p) => p.id === targetPersonId);
      if (matched && matched.claimable) {
        if (user) {
          setSelectedPerson(matched);
        }
      }
    }
  }, [groupPreview, sp, user, selectedPerson, pendingClaim]);

  // Nhận diện người trùng tên để cảnh báo
  const duplicateNameSet = useMemo(() => {
    const set = new Set<string>();
    const counts = new Map<string, number>();
    (groupPreview?.claimablePersons || []).forEach((p) => {
      const key = `${p.displayName.toLowerCase().trim()}|${p.generation ?? 0}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    counts.forEach((count, key) => {
      if (count > 1) set.add(key);
    });
    return set;
  }, [groupPreview?.claimablePersons]);

  // Lọc danh sách theo từ khóa tìm kiếm
  const filteredPersons = useMemo(() => {
    const list = groupPreview?.claimablePersons || [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter((p) => p.displayName.toLowerCase().includes(q));
  }, [groupPreview?.claimablePersons, searchQuery]);

  // Chấp nhận lời mời cá nhân
  const acceptIndividual = async () => {
    if (!individualPreview) return;
    setJoining(true);
    try {
      await api.post(`/invitations/${getValues('token').trim()}/accept`);
      toast.success('Chào mừng bạn đã tham gia dòng họ!');
      navigate('/dashboard');
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không thể chấp nhận lời mời');
    } finally {
      setJoining(false);
    }
  };

  // Từ chối lời mời cá nhân
  const rejectIndividual = async () => {
    try {
      await api.post(`/invitations/${getValues('token').trim()}/reject`);
      toast.success('Đã từ chối lời mời');
      navigate('/');
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không thể từ chối');
    }
  };

  // OPTION A — Tham gia với tư cách người xem
  const acceptGroupAsViewer = async () => {
    if (!groupPreview) return;
    if (!user) {
      const continuePath = `/join?group=${groupPreview.code}`;
      navigate(`/login?continue=${encodeURIComponent(continuePath)}`);
      return;
    }

    setJoining(true);
    try {
      const res = await api.post(`/invitations/group/${groupPreview.code}/accept`);
      toast.success(res.data.message || 'Chào mừng bạn đã gia nhập dòng họ!');
      if (res.data.familyTreeId) {
        navigate(`/f/${res.data.familyTreeId}/tree`);
      } else {
        navigate('/dashboard');
      }
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không thể tham gia dòng họ bằng link nhóm');
    } finally {
      setJoining(false);
    }
  };

  // Xử lý bấm "Đây là tôi"
  const handleClaimClick = (person: ClaimablePersonPreview) => {
    if (!user) {
      const continuePath = `/join?group=${groupPreview?.code || ''}&person=${person.id}`;
      navigate(`/login?continue=${encodeURIComponent(continuePath)}`);
      return;
    }
    setSelectedPerson(person);
  };

  // Gửi ClaimRequest lên server
  const submitClaimRequest = async () => {
    if (!selectedPerson || !groupPreview) return;
    setSubmittingClaim(true);
    try {
      await api.post(`/family-trees/${groupPreview.familyTree.id}/claim-requests`, {
        personId: selectedPerson.id,
        note: claimNote.trim() || undefined,
        inviteCode: groupPreview.code,
      });
      toast.success('Đã gửi yêu cầu xác nhận! Ban Quản Trị sẽ sớm phê duyệt 🌱');
      setSelectedPerson(null);
      setClaimNote('');
      fetchMyPending(groupPreview.familyTree.id);
    } catch (err: any) {
      const status = err.response?.status;
      const msg = err.response?.data?.message;
      if (status === 409) {
        toast.error(msg || 'Nhân vật này vừa được người khác xác nhận hoặc tài khoản của bạn đã liên kết với nhân vật khác.');
      } else if (status === 403) {
        toast.error(msg || 'Bạn không có quyền gửi yêu cầu xác nhận vào gia phả này.');
      } else {
        toast.error(msg || 'Không thể gửi yêu cầu xác nhận.');
      }
    } finally {
      setSubmittingClaim(false);
    }
  };

  // Hủy yêu cầu đang PENDING
  const cancelClaimRequest = async () => {
    if (!pendingClaim || !groupPreview) return;
    setCancellingClaim(true);
    try {
      await api.post(`/family-trees/${groupPreview.familyTree.id}/claim-requests/${pendingClaim.id}/cancel`);
      toast.success('Đã hủy yêu cầu xác nhận.');
      setPendingClaim(null);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể hủy yêu cầu.');
    } finally {
      setCancellingClaim(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-start justify-center px-4 py-12 text-foreground">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl space-y-6">
        <div className="text-center">
          <Mail className="w-10 h-10 mx-auto text-amber-500 mb-3" />
          <h1 className="text-2xl font-bold font-serif">Tham gia gia phả dòng họ</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gắn kết nguồn cội, định danh vị trí của bạn trong cây phả hệ gia đình.
          </p>
        </div>

        {/* Ô NHẬP MÃ NẾU CHƯA CÓ LINK */}
        {!groupPreview && !individualPreview && (
          <form onSubmit={handleSubmit((d) => lookUp(d.token))} className="bg-card rounded-2xl border p-6 shadow-sm space-y-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Mã mời hoặc mã nhóm
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                {...register('token', { required: true })}
                placeholder="Dán mã mời hoặc mã nhóm…"
                className="w-full pl-10 pr-3 py-3 rounded-xl border bg-transparent focus:ring-2 ring-amber-400/50 outline-none text-sm"
              />
            </div>
            <button
              disabled={loading}
              className="w-full py-3 rounded-xl bg-amber-600 text-white font-semibold hover:bg-amber-700 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {loading ? 'Đang kiểm tra lời mời…' : 'Kiểm tra lời mời'}
            </button>
          </form>
        )}

        {/* PREVIEW LỜI MỜI NHÓM DÒNG HỌ */}
        {groupPreview && (
          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
            {/* THÔNG TIN TÓM TẮT GIA PHẢ */}
            <div className="bg-card rounded-2xl border p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 flex items-center justify-center text-amber-600">
                  <Users className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    Link mời tham gia nhóm dòng họ
                  </span>
                  <h2 className="font-bold text-xl font-serif truncate mt-1">{groupPreview.familyTree.name}</h2>
                </div>
              </div>

              {groupPreview.familyTree.description && (
                <p className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-xl">
                  {groupPreview.familyTree.description}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs bg-zinc-50 dark:bg-zinc-900/50 p-3 rounded-xl border">
                <div>
                  <span className="text-muted-foreground block">Người tạo / Quản lý:</span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    {groupPreview.owner?.fullName || 'Chủ họ'}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Thành viên tham gia:</span>
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                    {groupPreview.memberCount} người
                  </span>
                </div>
              </div>

              {/* THÔNG BÁO NẾU ĐANG CÓ CLAIM PENDING */}
              {pendingClaim && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200 text-xs space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                    <span>Yêu cầu xác nhận danh tính đang chờ duyệt</span>
                  </div>
                  <p>
                    Bạn đã gửi yêu cầu nhận diện nhân vật:{' '}
                    <b>
                      {pendingClaim.person?.lastName ? `${pendingClaim.person.lastName} ` : ''}
                      {pendingClaim.person?.firstName}
                    </b>
                    . Quản trị viên dòng họ sẽ sớm xem xét.
                  </p>
                  <button
                    onClick={cancelClaimRequest}
                    disabled={cancellingClaim}
                    className="text-xs font-semibold text-red-600 hover:text-red-700 dark:text-red-400 underline cursor-pointer disabled:opacity-50"
                  >
                    {cancellingClaim ? 'Đang hủy…' : 'Hủy yêu cầu này'}
                  </button>
                </div>
              )}
            </div>

            {/* KHU VỰC: "BẠN LÀ AI TRONG GIA PHẢ?" */}
            <div className="bg-card rounded-2xl border p-6 shadow-sm space-y-5">
              <div>
                <h3 className="font-bold text-lg font-serif flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-amber-600" />
                  Bạn là ai trong gia phả?
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Chọn tên của bạn trong danh sách dưới đây để Ban Quản Trị phê duyệt liên kết tài khoản.
                </p>
              </div>

              {/* Ô TÌM KIẾM TÊN */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm theo tên người thân…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border bg-transparent focus:ring-2 ring-amber-400/50 outline-none text-sm"
                />
              </div>

              {/* DANH SÁCH THẺ NHÂN VẬT */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                {filteredPersons.length === 0 ? (
                  <div className="col-span-full py-8 text-center text-xs text-muted-foreground">
                    Không tìm thấy nhân vật phù hợp với từ khóa "{searchQuery}"
                  </div>
                ) : (
                  filteredPersons.map((p) => {
                    const isDup = duplicateNameSet.has(`${p.displayName.toLowerCase().trim()}|${p.generation ?? 0}`);
                    return (
                      <div
                        key={p.id}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between transition-all ${
                          p.isClaimed
                            ? 'bg-zinc-50 dark:bg-zinc-900/30 opacity-60 border-zinc-200 dark:border-zinc-800'
                            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-amber-400/50'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-foreground">{p.displayName}</div>
                          <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-1.5">
                            {p.generation && <span>Đời {p.generation}</span>}
                            {p.birthOrder && <span>· Thứ {p.birthOrder}</span>}
                            {p.birthYear && <span>· Sinh {p.birthYear}</span>}
                          </div>
                          {isDup && (
                            <div className="flex items-center gap-1 text-[10px] text-amber-700 dark:text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>Cần Ban Quản Trị xác minh thêm khi duyệt</span>
                            </div>
                          )}
                        </div>

                        <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
                          {p.isClaimed ? (
                            <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 block text-center py-1">
                              Đã có người liên kết
                            </span>
                          ) : (
                            <button
                              onClick={() => handleClaimClick(p)}
                              className="w-full py-1.5 rounded-lg bg-amber-600/15 hover:bg-amber-600 text-amber-700 hover:text-white dark:text-amber-300 dark:hover:text-white font-semibold text-xs transition-colors cursor-pointer"
                            >
                              Đây là tôi
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* NÚT THAM GIA VỚI TƯ CÁCH NGƯỜI XEM (OPTION A) */}
              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Chưa muốn nhận diện? Bạn có thể vào xem phả hệ trước.</span>
                </div>
                <button
                  onClick={acceptGroupAsViewer}
                  disabled={joining}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 font-semibold text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {joining ? 'Đang tham gia…' : 'Tham gia với tư cách người xem'}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* MODAL XÁC NHẬN "ĐÂY LÀ TÔI" */}
        <AnimatePresence>
          {selectedPerson && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-card w-full max-w-md rounded-2xl border p-6 shadow-xl space-y-4 text-foreground"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base font-serif flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-amber-600" />
                    Xác nhận nhận diện nhân vật
                  </h3>
                  <button
                    onClick={() => setSelectedPerson(null)}
                    className="text-zinc-400 hover:text-foreground cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-3 bg-amber-500/10 rounded-xl space-y-1 text-xs">
                  <div className="font-bold text-sm text-foreground">{selectedPerson.displayName}</div>
                  <div className="text-muted-foreground flex gap-2">
                    {selectedPerson.generation && <span>Đời {selectedPerson.generation}</span>}
                    {selectedPerson.birthOrder && <span>· Thứ {selectedPerson.birthOrder}</span>}
                    {selectedPerson.birthYear && <span>· Sinh {selectedPerson.birthYear}</span>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Lời nhắn gửi Ban Quản Trị (tùy chọn)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Ví dụ: Tôi là con trai của ông Nguyễn Văn A..."
                    value={claimNote}
                    onChange={(e) => setClaimNote(e.target.value)}
                    className="w-full p-3 rounded-xl border bg-transparent text-xs focus:ring-2 ring-amber-400/50 outline-none resize-none"
                  />
                </div>

                <p className="text-[11px] text-muted-foreground">
                  Yêu cầu này sẽ được gửi tới Chủ họ hoặc Admin để phê duyệt. Sau khi được duyệt, hệ thống sẽ hiển thị
                  vai vế xưng hô tự động phù hợp với vị trí của bạn trong gia đình.
                </p>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPerson(null)}
                    className="flex-1 py-2.5 rounded-xl border font-semibold text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="button"
                    onClick={submitClaimRequest}
                    disabled={submittingClaim}
                    className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-md transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submittingClaim ? 'Đang gửi…' : 'Gửi yêu cầu'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* PREVIEW LỜI MỜI CÁ NHÂN LIÊN KẾT NHÂN VẬT */}
        {individualPreview && (
          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="bg-card rounded-2xl border p-6 shadow-sm">
            <h2 className="font-bold mb-1">Lời mời vào: {individualPreview.familyTree.name}</h2>
            {individualPreview.inviter && (
              <p className="text-sm text-muted-foreground">Người mời: {individualPreview.inviter.fullName || individualPreview.inviter.email}</p>
            )}
            <div className="my-4 p-4 rounded-xl bg-amber-500/10 dark:bg-amber-400/10 text-sm">
              Bạn được định danh là:
              <div className="mt-1 font-bold text-base">
                {individualPreview.person
                  ? `${individualPreview.person.lastName || ''} ${individualPreview.person.firstName}`
                  : '(nhân vật chung)'}
              </div>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-white dark:bg-zinc-800 text-[11px] font-bold uppercase tracking-wide">
                Vai trò: {individualPreview.role}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Xác nhận “Đây là tôi” sẽ liên kết tài khoản của bạn với nhân vật này trên cây — không tạo bản sao người.
            </p>
            <div className="flex gap-3">
              <button
                onClick={acceptIndividual}
                disabled={joining}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
              >
                {joining ? 'Đang tham gia…' : '✔ Đây là tôi'}
              </button>
              <button
                onClick={rejectIndividual}
                disabled={joining}
                className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                Không phải tôi
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
