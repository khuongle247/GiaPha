import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import {
  UserSquare2,
  Pencil,
  Trash2,
  Plus,
  Search as SearchIcon,
  ShieldCheck,
  Lock,
  Users as UsersIcon,
  Link2Off,
} from 'lucide-react';
import api from '../../services/api';
import { useAuthStore, roleIn } from '../../services/authStore';
import PersonSelectPicker from '../../components/family-tree/PersonSelectPicker';

const ROLE_STYLE: Record<string, string> = {
  OWNER: 'bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30',
  ADMIN: 'bg-sky-500/20 text-sky-700 dark:text-sky-400 border-sky-500/30',
  EDITOR: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
  VIEWER: 'bg-zinc-500/20 text-zinc-600 dark:text-zinc-300 border-zinc-500/30',
};

export default function FtPersons() {
  const { ftId } = useParams();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const focusId = sp.get('focus');
  const me = useAuthStore((s) => s.user);
  const updateMemberPerson = useAuthStore((s) => s.updateMemberPerson);
  const role = roleIn(me, ftId!) ?? '';
  const currentMembership = me?.memberships?.find((m) => m.familyTree?.id === ftId);
  const hasLinkedPerson = !!currentMembership?.personId;

  // Tab: 'persons' (Nhân vật trên cây) | 'members' (Quản lý tài khoản & phân quyền)
  const [activeTab, setActiveTab] = useState<'persons' | 'members'>('persons');

  // Persons state
  const [persons, setPersons] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<any | null>(null);
  const { register, handleSubmit, reset, setValue } = useForm<any>();
  const [isDeceased, setIsDeceased] = useState(false);
  const [customGen, setCustomGen] = useState<number>(1);
  const [birthOrder, setBirthOrder] = useState<string>('');

  // Positioning & Claim state for new person
  const [fatherId, setFatherId] = useState('');
  const [motherId, setMotherId] = useState('');
  const [spouseId, setSpouseId] = useState('');
  const [spouseStatus, setSpouseStatus] = useState('MARRIED');
  const [claimForMe, setClaimForMe] = useState(false);

  // Members state (chức năng chuyển từ FtMembers sang cho OWNER)
  const [members, setMembers] = useState<any[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [memberLinkSelections, setMemberLinkSelections] = useState<Record<string, string>>({});

  const loadPersons = () => {
    api.get(`/family-trees/${ftId}/persons`).then((r) => setPersons(r.data)).catch(() => setPersons([]));
  };

  const loadMembers = () => {
    setLoadingMembers(true);
    api.get(`/family-trees/${ftId}/members`).then((r) => setMembers(r.data)).catch(() => setMembers([])).finally(() => setLoadingMembers(false));
  };

  useEffect(() => {
    if (role === 'OWNER') {
      loadPersons();
      loadMembers();
    }
  }, [ftId, role]);

  useEffect(() => {
    if (focusId && persons.length) {
      const p = persons.find((x) => x.id === focusId);
      if (p) {
        setActiveTab('persons');
        setEditing(p);
      }
    }
  }, [focusId, persons.length]);

  // Guard: Chỉ người tạo cây (OWNER) mới được truy cập
  if (role !== 'OWNER') {
    return (
      <div className="p-12 text-center max-w-md mx-auto space-y-4">
        <div className="w-14 h-14 mx-auto rounded-3xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold text-2xl shadow-inner">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold font-serif">Khu vực dành cho Người tạo cây</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Chỉ người tạo gia phả (OWNER) mới có quyền quản lý danh sách nhân vật và phân quyền tài khoản thành viên.
        </p>
        <button
          onClick={() => navigate(`/f/${ftId}/members`)}
          className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors shadow-sm inline-flex items-center gap-1.5"
        >
          <UsersIcon className="w-4 h-4" /> Xem Danh bạ thành viên
        </button>
      </div>
    );
  }

  const filteredPersons = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return persons;
    return persons.filter((p) => `${p.lastName || ''} ${p.firstName}`.toLowerCase().includes(t));
  }, [persons, q]);

  const openEdit = (p: any) => {
    setEditing(p);
    setIsDeceased(Boolean(p.deathDate));
    const rels = p.relationshipsAsChild || [];
    const fRel = rels.find((r: any) => r.parentKind === 'FATHER') || rels[0];
    const mRel = rels.find((r: any) => r.parentKind === 'MOTHER');
    setFatherId(fRel ? fRel.parentId : '');
    setMotherId(mRel ? mRel.parentId : (rels.length > 1 && rels[1].parentId !== fRel?.parentId ? rels[1].parentId : ''));
    setCustomGen(p.generation || 1);
    setBirthOrder(p.birthOrder != null ? String(p.birthOrder) : '');
    setSpouseId('');
    reset({
      firstName: p.firstName,
      lastName: p.lastName || '',
      gender: p.gender || '',
      birthDate: p.birthDate ? p.birthDate.slice(0, 10) : '',
      deathDate: p.deathDate ? p.deathDate.slice(0, 10) : '',
      bio: p.bio || '',
    });
  };

  const unclaimedPersons = useMemo(() => {
    return persons.filter((p) => p.accountStatus !== 'CLAIMED');
  }, [persons]);

  const maleOrAllCandidates = useMemo(() => {
    const pool = editing?.id ? persons.filter((p) => p.id !== editing.id) : persons;
    const males = pool.filter((p) => p.gender === 'MALE');
    return males.length > 0 ? males : pool;
  }, [persons, editing]);

  const femaleOrAllCandidates = useMemo(() => {
    const pool = editing?.id ? persons.filter((p) => p.id !== editing.id) : persons;
    const females = pool.filter((p) => p.gender === 'FEMALE');
    return females.length > 0 ? females : pool;
  }, [persons, editing]);

  const openAdd = () => {
    setEditing({});
    setFatherId('');
    setMotherId('');
    setSpouseId('');
    setSpouseStatus('MARRIED');
    setClaimForMe(!hasLinkedPerson);
    setIsDeceased(false);
    setCustomGen(1);
    setBirthOrder('');
    reset({ firstName: '', lastName: '', gender: '', birthDate: '', deathDate: '', bio: '' });
  };

  const savePerson = async (d: any) => {
    let birthOrderVal: number | null = null;
    if (birthOrder.trim() !== '') {
      const parsed = parseInt(birthOrder, 10);
      if (isNaN(parsed) || parsed < 1 || parsed > 100 || String(parsed) !== birthOrder.trim()) {
        toast.error('Thứ tự sinh phải là số nguyên từ 1 đến 100');
        return;
      }
      birthOrderVal = parsed;
    }

    const payload: any = {
      firstName: d.firstName,
      lastName: d.lastName || null,
      gender: d.gender || undefined,
      generation: customGen ? Number(customGen) : undefined,
      birthOrder: birthOrderVal,
      birthDate: d.birthDate || null,
      deathDate: isDeceased ? (d.deathDate || null) : null,
      bio: d.bio || null,
      parentIds: [fatherId, motherId].filter(Boolean),
    };
    try {
      if (editing?.id) {
        await api.put(`/family-trees/${ftId}/persons/${editing.id}`, payload);
        toast.success('Đã cập nhật nhân vật');
      } else {
        if (spouseId) {
          payload.spouseId = spouseId;
          payload.spouseStatus = spouseStatus;
        }
        if (claimForMe) {
          payload.claimForMe = true;
        }
        const res = await api.post(`/family-trees/${ftId}/persons`, payload);
        toast.success('Đã thêm nhân vật mới');
        if (claimForMe && res.data?.id) {
          updateMemberPerson(ftId!, res.data.id, res.data);
        }
      }
      setEditing(null);
      loadPersons();
      loadMembers();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi lưu thông tin');
    }
  };

  const handleLinkPerson = async (memberId: string, personId: string) => {
    if (!personId) {
      toast.error('Vui lòng chọn nhân vật để gán');
      return;
    }
    try {
      await api.patch(`/family-trees/${ftId}/members/${memberId}/link-person`, { personId });
      toast.success('Đã gán nhân vật cho tài khoản thành viên');
      loadMembers();
      loadPersons();
      const targetMember = members.find((m) => m.id === memberId);
      if (targetMember && targetMember.userId === me?.id) {
        const targetPerson = persons.find((p) => p.id === personId);
        updateMemberPerson(ftId!, personId, targetPerson);
      }
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi gán nhân vật');
    }
  };

  const handleUnlinkPerson = async (memberId: string) => {
    if (!confirm('Hủy liên kết tài khoản này với node nhân vật trên cây gia phả?')) return;
    try {
      await api.patch(`/family-trees/${ftId}/members/${memberId}/link-person`, { personId: null });
      toast.success('Đã hủy liên kết nhân vật');
      loadMembers();
      loadPersons();
      const targetMember = members.find((m) => m.id === memberId);
      if (targetMember && targetMember.userId === me?.id) {
        updateMemberPerson(ftId!, null);
      }
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi hủy liên kết');
    }
  };

  const removePerson = async (p: any) => {
    if (!confirm(`Xóa nhân vật "${p.lastName || ''} ${p.firstName}" khỏi gia phả? Hành động không thể hoàn tác.`)) return;
    try {
      await api.delete(`/family-trees/${ftId}/persons/${p.id}`);
      toast.success('Đã xóa nhân vật');
      loadPersons();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi khi xóa');
    }
  };

  // Quản lý thành viên (chuyển từ FtMembers sang đây cho OWNER)
  const changeRole = async (memberId: string, newRole: string) => {
    try {
      await api.patch(`/family-trees/${ftId}/members/${memberId}`, { role: newRole });
      toast.success('Đã đổi vai trò thành viên');
      loadMembers();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không đổi được vai trò');
    }
  };

  const kickMember = async (memberId: string, memberName: string) => {
    if (!confirm(`Xóa thành viên "${memberName}" khỏi gia phả?`)) return;
    try {
      await api.delete(`/family-trees/${ftId}/members/${memberId}`);
      toast.success('Đã xóa thành viên khỏi gia phả');
      loadMembers();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi khi xóa thành viên');
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-serif flex items-center gap-2.5">
            <UserSquare2 className="w-6 h-6 text-amber-600" /> Quản trị Nhân vật & Phân quyền
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Khu vực đặc quyền của Người tạo cây: Quản lý toàn bộ nhân vật trên cây gia phả và phân quyền tài khoản thành viên.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'persons' && (
            <button
              onClick={openAdd}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" /> Thêm nhân vật
            </button>
          )}
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b pb-1">
        <button
          onClick={() => setActiveTab('persons')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-all ${
            activeTab === 'persons'
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/20'
              : 'hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground'
          }`}
        >
          <UserSquare2 className="w-4 h-4" />
          Nhân vật trên cây ({persons.length})
        </button>
        <button
          onClick={() => setActiveTab('members')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-all ${
            activeTab === 'members'
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/20'
              : 'hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Gán nhân vật & Phân quyền ({members.length})
        </button>
      </div>

      {/* TAB 1: Danh sách nhân vật trên cây */}
      {activeTab === 'persons' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative w-full max-w-xs">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm nhân vật theo tên…"
                className="w-full pl-9 pr-3 py-2 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>
            <div className="text-xs text-muted-foreground hidden sm:block">
              Hiển thị {filteredPersons.length} / {persons.length} nhân vật
            </div>
          </div>

          <div className="border rounded-2xl bg-card overflow-hidden divide-y shadow-sm">
            {filteredPersons.length === 0 && (
              <p className="py-16 text-center text-sm text-muted-foreground">Không có nhân vật phù hợp.</p>
            )}
            {filteredPersons.map((p) => (
              <div
                key={p.id}
                className={`flex items-center gap-3.5 px-4 py-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors ${
                  focusId === p.id ? 'bg-amber-500/10' : ''
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-inner ${
                    p.gender === 'FEMALE' ? 'bg-pink-100 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                  }`}
                >
                  {p.firstName[0]}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm break-words text-zinc-900 dark:text-zinc-100">
                    {(p.lastName || '') + ' ' + p.firstName}
                  </div>
                  <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span className="font-medium text-amber-700 dark:text-amber-400">Đời {p.generation}</span>
                    {p.birthOrder != null ? (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                        Thứ {p.birthOrder}
                      </span>
                    ) : (
                      <span className="text-[10px] italic text-muted-foreground">
                        Thứ: Chưa xác định
                      </span>
                    )}
                    {p.birthDate && <span>· Sinh: {new Date(p.birthDate).getFullYear()}</span>}
                    {p.deathDate && <span>– Mất: † {new Date(p.deathDate).getFullYear()}</span>}
                    {p.accountStatus === 'CLAIMED' && (() => {
                      const linkedMem = members.find((m) => m.personId === p.id);
                      return (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            ✔ Đã gán: {linkedMem?.user?.fullName || linkedMem?.user?.email || 'Tài khoản'}
                          </span>
                          {linkedMem && (
                            <button
                              type="button"
                              onClick={() => handleUnlinkPerson(linkedMem.id)}
                              className="text-[10px] px-2 py-0.5 rounded border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                              title="Gỡ gán tài khoản khỏi nhân vật này"
                            >
                              <Link2Off className="w-3 h-3" /> Gỡ gán
                            </button>
                          )}
                        </div>
                      );
                    })()}
                    {p.accountStatus === 'INVITED' && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400">
                        ⏳ Đã gửi lời mời
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(p)}
                    className="p-2 rounded-lg text-zinc-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                    title="Sửa nhân vật"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removePerson(p)}
                    className="p-2 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    title="Xóa nhân vật"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Quản lý tài khoản & Phân quyền thành viên (Chuyển từ FtMembers sang đây) */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-3 text-xs text-muted-foreground">
            💡 Với tư cách là <b>Chủ cây gia phả (OWNER)</b>, bạn có thể <b>gán nhân vật</b> hoặc <b>gỡ gán nhân vật</b>, thay đổi vai trò (ADMIN, EDITOR, VIEWER) hoặc xóa thành viên khỏi cây tại đây.
          </div>

          <div className="border rounded-2xl bg-card overflow-hidden divide-y shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground bg-black/[.02] dark:bg-white/[.02]">
                  <th className="px-4 py-3">Tài khoản thành viên</th>
                  <th className="px-4 py-3">Node liên kết trên cây</th>
                  <th className="px-4 py-3">Vai trò phân quyền</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loadingMembers ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-muted-foreground">
                      Đang tải danh sách thành viên…
                    </td>
                  </tr>
                ) : members.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-muted-foreground">
                      Chưa có thành viên nào.
                    </td>
                  </tr>
                ) : (
                  members.map((m) => {
                  const isOwner = m.role === 'OWNER';
                  const isSelf = m.userId === me?.id;
                  const memberDisplayName = m.user.fullName || m.user.email;

                  return (
                    <tr key={m.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.01]">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-zinc-900 dark:text-zinc-100">{memberDisplayName}</div>
                        <div className="text-xs text-muted-foreground">{m.user.email}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        {m.person ? (
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-amber-700 dark:text-amber-400">
                              {m.person.lastName || ''} {m.person.firstName} (Đời {m.person.generation})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUnlinkPerson(m.id)}
                              title="Hủy liên kết node với tài khoản này"
                              className="text-[10px] px-2.5 py-1 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Link2Off className="w-3 h-3" /> Gỡ gán
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={memberLinkSelections[m.id] || ''}
                              onChange={(e) =>
                                setMemberLinkSelections((prev) => ({
                                  ...prev,
                                  [m.id]: e.target.value,
                                }))
                              }
                              className="text-xs px-2 py-1 rounded-lg border bg-transparent max-w-[170px]"
                            >
                              <option value="">— Chọn node chưa gán —</option>
                              {unclaimedPersons.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {(p.lastName || '') + ' ' + p.firstName} (Đời {p.generation})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!memberLinkSelections[m.id]}
                              onClick={() => handleLinkPerson(m.id, memberLinkSelections[m.id])}
                              className="text-xs px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-40 transition shadow-xs"
                            >
                              Gán
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {!isOwner && !isSelf ? (
                          <select
                            value={m.role}
                            onChange={(e) => changeRole(m.id, e.target.value)}
                            className={`text-xs font-bold rounded-lg px-2.5 py-1.5 border bg-transparent cursor-pointer ${
                              ROLE_STYLE[m.role] || ROLE_STYLE.VIEWER
                            }`}
                          >
                            <option value="ADMIN">ADMIN (Quản trị viên)</option>
                            <option value="EDITOR">EDITOR (Chỉnh sửa)</option>
                            <option value="VIEWER">VIEWER (Chỉ xem)</option>
                          </select>
                        ) : (
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${ROLE_STYLE[m.role]}`}>
                            {m.role}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {!isOwner && !isSelf && (
                          <button
                            onClick={() => kickMember(m.id, memberDisplayName)}
                            className="text-xs px-2.5 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors font-medium"
                          >
                            Xóa khỏi cây
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Sửa/Thêm nhân vật */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit(savePerson)}
            className="bg-card w-full max-w-lg rounded-3xl border shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-bold font-serif text-lg flex items-center gap-2">
              <UserSquare2 className="w-5 h-5 text-amber-600" />
              {editing.id ? 'Chỉnh sửa nhân vật' : 'Thêm nhân vật mới'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Tên đệm & tên *</label>
                <input
                  {...register('firstName', { required: true })}
                  placeholder="Ví dụ: Văn An"
                  required
                  className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Họ</label>
                <input
                  {...register('lastName')}
                  placeholder="Ví dụ: Nguyễn (để trống sẽ theo họ gia phả)"
                  className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Giới tính</label>
                  <select {...register('gender')} className="w-full px-2.5 py-2 rounded-xl border bg-transparent text-sm">
                    <option value="">Chọn…</option>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Ngày tháng năm sinh</label>
                  <input {...register('birthDate')} type="date" className="w-full px-2.5 py-2 rounded-xl border bg-transparent text-xs" />
                </div>
              </div>

              {/* Tình trạng mất / còn sống */}
              <div className="p-3 rounded-xl bg-muted/40 border space-y-2">
                <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-foreground/80 hover:text-foreground">
                  <input
                    type="checkbox"
                    checked={isDeceased}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsDeceased(checked);
                      if (!checked) {
                        setValue('deathDate', '');
                      }
                    }}
                    className="w-4 h-4 rounded border-border text-amber-600 focus:ring-amber-500 cursor-pointer"
                  />
                  <span>Đã mất</span>
                </label>

                {isDeceased && (
                  <div className="pt-2 border-t border-border/50">
                    <label className="block text-xs font-semibold mb-1 text-muted-foreground">Ngày tháng năm mất</label>
                    <input {...register('deathDate')} type="date" className="w-full px-2.5 py-2 rounded-xl border bg-transparent text-xs" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Tiểu sử / Ghi chú</label>
                <textarea
                  {...register('bio')}
                  rows={2}
                  placeholder="Ghi chú về nghề nghiệp, nơi an nghỉ, kỷ niệm…"
                  className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm resize-none focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              {/* Vị trí trong gia phả (Hiển thị cả khi thêm mới và chỉnh sửa) */}
              <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">🌳 Vị trí trong gia phả</span>
                  <span className="text-[11px] font-normal normal-case text-muted-foreground">
                    {editing.id ? '(Chỉnh sửa quan hệ & thế hệ)' : '(Thiết lập ban đầu)'}
                  </span>
                </div>

                {/* Đời thứ mấy */}
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Đời thứ mấy (Thế hệ) *
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={customGen}
                      onChange={(e) => setCustomGen(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-28 px-2.5 py-1.5 rounded-xl border bg-transparent text-xs font-bold text-amber-800 dark:text-amber-300"
                      required
                    />
                    <span className="text-[11px] text-muted-foreground">
                      (Thế hệ trong dòng họ, con sẽ lớn hơn cha mẹ 1 đời)
                    </span>
                  </div>
                </div>

                {/* Thứ tự sinh */}
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Thứ tự sinh (trong anh chị em)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      value={birthOrder}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '') {
                          setBirthOrder('');
                        } else {
                          const num = parseInt(val, 10);
                          if (!isNaN(num)) setBirthOrder(String(num));
                        }
                      }}
                      placeholder="Chưa xác định (để trống)"
                      className="w-40 px-2.5 py-1.5 rounded-xl border bg-transparent text-xs"
                    />
                    <span className="text-[11px] text-muted-foreground">
                      (1..100, ví dụ: 1 là con đầu. Để trống = Chưa xác định)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <PersonSelectPicker
                    label="Cha (Thế hệ trước)"
                    value={fatherId}
                    onChange={(val, p) => {
                      setFatherId(val);
                      if (p?.generation) setCustomGen(p.generation + 1);
                    }}
                    candidates={maleOrAllCandidates}
                    targetGen={customGen}
                    placeholder="— Không chọn / Gốc phả —"
                    emptyLabel="— Không chọn / Gốc phả —"
                  />

                  <PersonSelectPicker
                    label="Mẹ (Thế hệ trước)"
                    value={motherId}
                    onChange={(val, p) => {
                      setMotherId(val);
                      if (p?.generation && (!fatherId || p.generation >= customGen - 1)) {
                        setCustomGen(p.generation + 1);
                      }
                    }}
                    candidates={femaleOrAllCandidates}
                    targetGen={customGen}
                    placeholder="— Không chọn —"
                    emptyLabel="— Không chọn —"
                  />
                </div>

                {/* Người phối ngẫu (chỉ khi thêm mới) */}
                {!editing.id && (
                  <div className="border-t border-amber-500/10 pt-2.5 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <PersonSelectPicker
                          label="Vợ / Chồng (Phối ngẫu)"
                          value={spouseId}
                          onChange={(val, sp) => {
                            setSpouseId(val);
                            if (sp?.generation && !fatherId && !motherId) {
                              setCustomGen(sp.generation);
                            }
                          }}
                          candidates={persons}
                          targetGen={customGen}
                          placeholder="— Không chọn phối ngẫu —"
                          emptyLabel="— Không chọn phối ngẫu —"
                        />
                      </div>

                      {spouseId && (
                        <div>
                          <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                            Tình trạng hôn nhân
                          </label>
                          <select
                            value={spouseStatus}
                            onChange={(e) => setSpouseStatus(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-xl border bg-transparent text-xs"
                          >
                            <option value="MARRIED">Đã kết hôn</option>
                            <option value="DIVORCED">Ly hôn</option>
                            <option value="WIDOWED">Góa</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Tùy chọn gán cho bản thân nếu tài khoản chưa có node */}
                {!editing.id && !hasLinkedPerson && (
                  <div className="border-t border-amber-500/10 pt-2.5">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={claimForMe}
                        onChange={(e) => setClaimForMe(e.target.checked)}
                        className="rounded text-amber-600 focus:ring-amber-500"
                      />
                      <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        Gán nhân vật này là hồ sơ của tôi (Tôi là nhân vật này)
                      </span>
                    </label>
                    <p className="text-[11px] text-muted-foreground ml-6 mt-0.5">
                      Tài khoản của bạn sẽ được liên kết trực tiếp với node này trên cây gia phả.
                    </p>
                  </div>
                )}
              </div>

              {editing.id && (
                <p className="text-[11px] text-muted-foreground italic">
                  💡 Để thay đổi quan hệ cha con hoặc vợ chồng, bạn có thể thực hiện trực tiếp trên trang Cây gia phả.
                </p>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  navigate('?');
                }}
                className="flex-1 py-2.5 rounded-xl border font-semibold text-sm hover:bg-black/5 dark:hover:bg-white/5"
              >
                Hủy
              </button>
              <button className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm shadow-sm transition-colors">
                Lưu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}