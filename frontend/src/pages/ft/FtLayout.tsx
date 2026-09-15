import { Outlet, NavLink, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import {
  LayoutDashboard, GitBranch, UserSquare2, Users,
  MailPlus, CalendarDays, Settings, ChevronLeft, ChevronDown, Newspaper,
  Pencil, Camera, X, Upload, Link2Off,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import { useAuthStore, roleIn } from '../../services/authStore';

export default function FtLayout() {
  const { ftId } = useParams();
  const navigate = useNavigate();
  const { user, updateUser, updateTreeCover } = useAuthStore();
  const role = roleIn(user, ftId!);
  const membership = user?.memberships?.find((m) => m.familyTree.id === ftId);
  const tree = membership?.familyTree;

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [showTreeCoverModal, setShowTreeCoverModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Tree cover editing state
  const [treeCoverPreview, setTreeCoverPreview] = useState<string | null>(null);
  const [savingCover, setSavingCover] = useState(false);
  const treeCoverFileInputRef = useRef<HTMLInputElement>(null);

  // Profile editing state
  const [profileFullName, setProfileFullName] = useState('');
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null);
  const [profileOccupation, setProfileOccupation] = useState('');
  const [profileResidence, setProfileResidence] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const profileFileInputRef = useRef<HTMLInputElement>(null);

  // Person linking & claim state in profile modal
  const [linkedPersonData, setLinkedPersonData] = useState<any | null>(null);
  const [unclaimedPersons, setUnclaimedPersons] = useState<any[]>([]);
  const [selectedClaimPersonId, setSelectedClaimPersonId] = useState('');
  const [claiming, setClaiming] = useState(false);

  // Refresh memberships khi vào trực tiếp qua URL
  useEffect(() => {
    if (!user?.memberships?.length) {
      api.post('/auth/me').then((r: any) => {
        useAuthStore.getState().setMemberships(r.data.memberships ?? []);
      }).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Sau 1 nhịp nếu vẫn không có quyền thì đá về dashboard
    const t = setTimeout(() => {
      if (!roleIn(useAuthStore.getState().user, ftId!)) {
        toast.error('Bạn không phải thành viên của gia phả này');
        navigate('/dashboard');
      }
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ftId]);

  // Thứ tự menu: Tổng quan -> Tin tức -> Sự kiện -> Cây gia phả -> Thành viên -> Nhân vật (OWNER) -> Lời mời -> Cài đặt (OWNER)
  const nav = [
    { to: '', icon: LayoutDashboard, label: 'Tổng quan', end: true },
    { to: 'news', icon: Newspaper, label: 'Tin tức' },
    { to: 'events', icon: CalendarDays, label: 'Sự kiện' },
    { to: 'tree', icon: GitBranch, label: 'Cây gia phả' },
    { to: 'members', icon: Users, label: 'Thành viên' },
    { to: 'persons', icon: UserSquare2, label: 'Nhân vật', ownerOnly: true },
    { to: 'invitations', icon: MailPlus, label: 'Lời mời', adminOnly: true },
    { to: 'settings', icon: Settings, label: 'Cài đặt', ownerOnly: true },
  ].filter((n) => !n.adminOnly || role === 'ADMIN' || role === 'OWNER')
   .filter((n) => !n.ownerOnly || role === 'OWNER');

  // Open Tree Cover Modal
  const handleOpenCoverModal = () => {
    if (role !== 'OWNER') return;
    setTreeCoverPreview(tree?.coverImage || null);
    setShowTreeCoverModal(true);
  };

  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Kích thước ảnh tối đa 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setTreeCoverPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveTreeCover = async () => {
    if (role !== 'OWNER') return;
    setSavingCover(true);
    try {
      await api.patch(`/family-trees/${ftId}`, { coverImage: treeCoverPreview });
      updateTreeCover(ftId!, treeCoverPreview);
      toast.success('Đã cập nhật ảnh đại diện gia phả');
      setShowTreeCoverModal(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không lưu được ảnh gia phả');
    } finally {
      setSavingCover(false);
    }
  };

  // Open Self Profile Modal
  const handleOpenProfileModal = async () => {
    setProfileFullName(user?.fullName || '');
    setProfileAvatar(user?.avatar || null);
    setProfileOccupation('');
    setProfileResidence('');
    setProfilePhone('');
    setProfileBio('');

    // Pre-populate if member has linked Person node
    if (membership?.personId) {
      try {
        const res = await api.get(`/family-trees/${ftId}/persons/${membership.personId}`);
        const p = res.data;
        if (p) {
          setLinkedPersonData(p);
          if (p.avatar && !user?.avatar) setProfileAvatar(p.avatar);
          if (p.bio) {
            const rawBio = p.bio as string;
            const occMatch = rawBio.match(/^Nghề nghiệp:\s*(.*)$/m);
            const resMatch = rawBio.match(/^Nơi ở:\s*(.*)$/m);
            const phoneMatch = rawBio.match(/^Điện thoại:\s*(.*)$/m);

            if (occMatch) setProfileOccupation(occMatch[1]);
            if (resMatch) setProfileResidence(resMatch[1]);
            if (phoneMatch) setProfilePhone(phoneMatch[1]);

            // Clean lines for bio
            const cleanLines = rawBio
              .split('\n')
              .filter((l) => !l.startsWith('Nghề nghiệp:') && !l.startsWith('Nơi ở:') && !l.startsWith('Điện thoại:'))
              .join('\n')
              .trim();
            setProfileBio(cleanLines);
          }
        }
      } catch {
        // Fallback to basic
      }
    } else {
      setLinkedPersonData(null);
      setSelectedClaimPersonId('');
      try {
        const res = await api.get(`/family-trees/${ftId}/persons`);
        setUnclaimedPersons((res.data || []).filter((x: any) => x.accountStatus !== 'CLAIMED'));
      } catch {
        setUnclaimedPersons([]);
      }
    }

    setShowProfileModal(true);
  };

  const handleClaimPerson = async () => {
    if (!selectedClaimPersonId) {
      toast.error('Vui lòng chọn nhân vật để liên kết');
      return;
    }
    setClaiming(true);
    try {
      const res = await api.post(`/family-trees/${ftId}/members/claim`, { personId: selectedClaimPersonId });
      toast.success('Đã liên kết tài khoản với nhân vật trên cây gia phả!');
      useAuthStore.getState().updateMemberPerson(ftId!, selectedClaimPersonId, res.data?.person);
      setLinkedPersonData(res.data?.person);
      setSelectedClaimPersonId('');
      // Đồng bộ lại memberships qua /auth/me
      api.post('/auth/me').then((r: any) => {
        useAuthStore.getState().setMemberships(r.data.memberships ?? []);
      }).catch(() => {});
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể liên kết nhân vật');
    } finally {
      setClaiming(false);
    }
  };

  const handleUnlinkMyPerson = async () => {
    if (!membership?.id) return;
    if (!confirm('Bạn có chắc muốn hủy liên kết nhân vật này khỏi tài khoản của bạn?')) return;
    try {
      await api.patch(`/family-trees/${ftId}/members/${membership.id}/link-person`, { personId: null });
      toast.success('Đã hủy liên kết nhân vật khỏi tài khoản');
      useAuthStore.getState().updateMemberPerson(ftId!, null);
      setLinkedPersonData(null);
      api.post('/auth/me').then((r: any) => {
        useAuthStore.getState().setMemberships(r.data.memberships ?? []);
      }).catch(() => {});
      api.get(`/family-trees/${ftId}/persons`).then((res) => {
        setUnclaimedPersons((res.data || []).filter((x: any) => x.accountStatus !== 'CLAIMED'));
      }).catch(() => {});
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể hủy liên kết nhân vật');
    }
  };

  const handleProfileFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Kích thước ảnh tối đa 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfileAvatar(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      const res = await api.patch('/users/me', {
        fullName: profileFullName,
        avatar: profileAvatar,
        bio: profileBio,
        occupation: profileOccupation,
        currentResidence: profileResidence,
        phone: profilePhone,
        familyTreeId: ftId,
      });

      updateUser({
        fullName: res.data.fullName,
        avatar: res.data.avatar,
      });

      toast.success('Cập nhật hồ sơ cá nhân thành công!');
      setShowProfileModal(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không cập nhật được hồ sơ');
    } finally {
      setSavingProfile(false);
    }
  };

  const treeInitial = (tree?.surname || tree?.name || 'GP')[0]?.toUpperCase();

  return (
    <div className="min-h-screen flex bg-zinc-50/60 dark:bg-zinc-950 text-foreground">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 border-r border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur sticky top-0 h-screen z-30">
        
        {/* Top-Left: Tree Thumbnail & Name Switcher */}
        <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 relative shrink-0">
          <div className="w-full flex items-start gap-2.5 rounded-xl p-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
            
            {/* Tree Avatar / Cover Image with hover edit badge for OWNER */}
            <div className="relative group shrink-0">
              {tree?.coverImage ? (
                <img
                  src={tree.coverImage}
                  alt={tree.name}
                  className="w-11 h-11 rounded-xl object-cover border border-amber-500/20 shadow-sm"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-600 via-amber-700 to-amber-900 text-amber-100 flex items-center justify-center font-serif font-bold text-lg shadow-sm border border-amber-500/30">
                  {treeInitial}
                </div>
              )}

              {/* Owner edit trigger on Tree Avatar */}
              {role === 'OWNER' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenCoverModal();
                  }}
                  title="Đổi ảnh gia phả (Chỉ người tạo cây)"
                  className="absolute -bottom-1 -right-1 p-1 rounded-full bg-amber-600 text-white shadow-md hover:bg-amber-700 opacity-90 group-hover:opacity-100 transition-opacity"
                >
                  <Camera className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Tree Title and Switcher Trigger */}
            <button
              onClick={() => setSwitcherOpen((v) => !v)}
              className="flex-1 min-w-0 text-left flex items-start justify-between gap-1 group/btn"
            >
              <div className="min-w-0 pr-1">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Gia phả</div>
                {/* Tên cây xuống dòng tự nhiên, không bị cắt ... */}
                <div className="font-bold text-sm leading-snug break-words line-clamp-2 text-zinc-900 dark:text-zinc-100">
                  {tree?.name ?? '…'}
                </div>
                <span className="inline-block mt-1 px-1.5 py-0.2 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[10px] font-bold">
                  {role}
                </span>
              </div>
              <ChevronDown className={`w-4 h-4 mt-1 text-muted-foreground shrink-0 transition-transform ${switcherOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Switcher Dropdown */}
          {switcherOpen && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
              className="absolute left-3 right-3 top-full mt-1 z-30 bg-card border rounded-xl shadow-xl overflow-hidden divide-y">
              <div className="max-h-56 overflow-y-auto divide-y">
                {(user?.memberships ?? []).map((m) => (
                  <button key={m.familyTree.id} onClick={() => { setSwitcherOpen(false); navigate(`/f/${m.familyTree.id}`); }}
                    className={`w-full text-left px-3 py-2.5 text-sm hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between ${m.familyTree.id === ftId ? 'font-bold text-primary bg-amber-500/5' : ''}`}>
                    <span className="truncate">{m.familyTree.name}</span>
                    <span className="ml-1 text-[10px] opacity-60 shrink-0">{m.role}</span>
                  </button>
                ))}
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-900/50">
                <button onClick={() => { setSwitcherOpen(false); navigate('/f/new'); }} className="w-full text-left px-3 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/5 font-medium text-emerald-600 dark:text-emerald-400">＋ Tạo gia phả mới</button>
                <button onClick={() => navigate('/dashboard')} className="w-full text-left px-3 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground">↩ Về trang chủ</button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto min-h-0">
          {nav.map((n) => (
            <NavLink key={n.to} to={`/f/${ftId}${n.to ? '/' + n.to : ''}`} end={(n as any).end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${isActive ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 font-semibold' : 'hover:bg-black/5 dark:hover:bg-white/5 text-zinc-700 dark:text-zinc-300'}`}
            >
              <n.icon className="w-4.5 h-4.5 w-[18px] h-[18px] shrink-0" /> {n.label}
            </NavLink>
          ))}
        </nav>

        {/* Bottom-Left: Self-Profile Section */}
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-black/[0.01] dark:bg-white/[0.01] shrink-0">
          <div className="flex items-center gap-2.5 p-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/70 shadow-sm">
            <div className="relative shrink-0">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.fullName || 'User'}
                  className="w-9 h-9 rounded-full object-cover border border-zinc-200 dark:border-zinc-700"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500 to-amber-700 text-white font-bold flex items-center justify-center text-xs shadow-inner">
                  {(user?.fullName || user?.email || 'U')[0]?.toUpperCase()}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold truncate text-zinc-900 dark:text-zinc-100">
                {user?.fullName || user?.email?.split('@')[0] || 'Chưa đặt tên'}
              </div>
              <div className="text-[10px] text-muted-foreground truncate">
                {membership?.person ? (
                  <span className="text-amber-700 dark:text-amber-400 font-medium">
                    {membership.person.lastName || ''} {membership.person.firstName} (Đời {membership.person.generation})
                  </span>
                ) : (
                  user?.email
                )}
              </div>
            </div>

            <button
              onClick={handleOpenProfileModal}
              title="Chỉnh sửa hồ sơ cá nhân"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>

          <button onClick={() => navigate('/dashboard')} className="w-full mt-2 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
            <ChevronLeft className="w-3.5 h-3.5" /> Trở về Dashboard
          </button>
        </div>
      </aside>

      {/* Mobile nav */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-card border-t flex justify-around py-1.5">
        {nav.slice(0, 5).map((n) => (
          <NavLink key={n.to} to={`/f/${ftId}${n.to ? '/' + n.to : ''}`} end={(n as any).end}
            className={({ isActive }) => `flex flex-col items-center px-2 py-1 text-[10px] ${isActive ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-muted-foreground'}`}>
            <n.icon className="w-5 h-5" />{n.label.split(' ')[0]}
          </NavLink>
        ))}
      </div>

      <main className="flex-1 min-w-0 pb-20 md:pb-0">
        <Outlet />
      </main>

      {/* MODAL: Đổi ảnh đại diện cây gia phả (Chỉ OWNER) */}
      <AnimatePresence>
        {showTreeCoverModal && role === 'OWNER' && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card w-full max-w-md rounded-2xl border shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold font-serif flex items-center gap-2">
                  <Camera className="w-5 h-5 text-amber-600" /> Ảnh đại diện gia phả
                </h3>
                <button onClick={() => setShowTreeCoverModal(false)} className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-muted-foreground">
                Ảnh này sẽ xuất hiện ở góc trên menu và thẻ gia phả tại Dashboard. Chỉ người tạo cây mới có quyền thay đổi.
              </p>

              <div className="flex flex-col items-center justify-center gap-3 py-2">
                {treeCoverPreview ? (
                  <div className="relative w-28 h-28 rounded-2xl overflow-hidden border shadow-inner">
                    <img src={treeCoverPreview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setTreeCoverPreview(null)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white hover:bg-black"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-amber-600 via-amber-700 to-amber-900 text-amber-100 flex items-center justify-center font-serif font-bold text-3xl shadow-inner">
                    {treeInitial}
                  </div>
                )}

                <input
                  type="file"
                  ref={treeCoverFileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverFileChange}
                />

                <button
                  type="button"
                  onClick={() => treeCoverFileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Upload className="w-3.5 h-3.5" /> Chọn ảnh từ máy…
                </button>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTreeCoverModal(false)}
                  className="flex-1 py-2 rounded-xl border text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={savingCover}
                  onClick={handleSaveTreeCover}
                  className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {savingCover ? 'Đang lưu…' : 'Lưu ảnh gia phả'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Chỉnh sửa hồ sơ bản thân */}
      <AnimatePresence>
        {showProfileModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card w-full max-w-lg rounded-2xl border shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold font-serif flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-amber-600" /> Hồ sơ cá nhân của bạn
                </h3>
                <button onClick={() => setShowProfileModal(false)} className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-muted-foreground">
                Cập nhật thông tin bản thân. Nếu bạn đã được liên kết với một người trên cây gia phả, thông tin tiểu sử và ảnh sẽ được đồng bộ hiển thị trên cây.
              </p>

              {/* Avatar Section */}
              <div className="flex items-center gap-4 py-1">
                <div className="relative shrink-0">
                  {profileAvatar ? (
                    <img
                      src={profileAvatar}
                      alt="Avatar"
                      className="w-16 h-16 rounded-full object-cover border-2 border-amber-500/30 shadow-md"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 to-amber-700 text-white font-bold flex items-center justify-center text-xl shadow-md">
                      {(profileFullName || user?.email || 'U')[0]?.toUpperCase()}
                    </div>
                  )}
                  {profileAvatar && (
                    <button
                      type="button"
                      onClick={() => setProfileAvatar(null)}
                      title="Gỡ ảnh"
                      className="absolute -top-1 -right-1 p-0.5 rounded-full bg-black/70 text-white hover:bg-black"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div>
                  <input
                    type="file"
                    ref={profileFileInputRef}
                    accept="image/*"
                    className="hidden"
                    onChange={handleProfileFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => profileFileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <Upload className="w-3.5 h-3.5" /> Đổi ảnh đại diện…
                  </button>
                  <p className="text-[11px] text-muted-foreground mt-1">Định dạng JPG, PNG, WEBP (Tối đa 2MB)</p>
                </div>
              </div>

              {/* Form fields */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Họ và tên hiển thị</label>
                  <input
                    type="text"
                    value={profileFullName}
                    onChange={(e) => setProfileFullName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Văn An"
                    className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Nghề nghiệp</label>
                    <input
                      type="text"
                      value={profileOccupation}
                      onChange={(e) => setProfileOccupation(e.target.value)}
                      placeholder="Ví dụ: Kỹ sư, Bác sĩ, Kinh doanh…"
                      className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Số điện thoại</label>
                    <input
                      type="text"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="Ví dụ: 0912 345 678"
                      className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Nơi ở hiện tại</label>
                  <input
                    type="text"
                    value={profileResidence}
                    onChange={(e) => setProfileResidence(e.target.value)}
                    placeholder="Ví dụ: Quận 1, TP. Hồ Chí Minh"
                    className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Giới thiệu bản thân / Tiểu sử</label>
                  <textarea
                    rows={3}
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                    placeholder="Đôi lời chia sẻ về bản thân, kỷ niệm hoặc ghi chú trong dòng họ…"
                    className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm resize-none focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>

                {/* Vị trí trên cây gia phả & Liên kết tài khoản */}
                <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                    🌳 Vị trí của bạn trên cây gia phả
                  </div>

                  {membership?.personId || linkedPersonData ? (
                    <div className="text-xs space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {(linkedPersonData?.lastName ?? membership?.person?.lastName ?? '') +
                            ' ' +
                            (linkedPersonData?.firstName ?? membership?.person?.firstName ?? 'Nhân vật')}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold text-[10px]">
                          Đời {linkedPersonData?.generation ?? membership?.person?.generation ?? '–'}
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px] flex items-center gap-0.5">
                          ✔ Đã liên kết
                        </span>
                      </div>
                      {linkedPersonData?.parents && linkedPersonData.parents.length > 0 && (
                        <p className="text-[11px] text-muted-foreground">
                          Con của:{' '}
                          <span className="font-medium text-foreground">
                            {linkedPersonData.parents
                              .map((p: any) => `${p.lastName || ''} ${p.firstName}`.trim())
                              .join(' & ')}
                          </span>
                        </p>
                      )}

                      {/* Nút gỡ gán cho OWNER hoặc ghi chú cho thành viên khác */}
                      {role === 'OWNER' && membership?.id ? (
                        <div className="pt-2 border-t border-amber-500/20 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-muted-foreground">Bạn có quyền gỡ gán nhân vật:</span>
                          <button
                            type="button"
                            onClick={handleUnlinkMyPerson}
                            className="px-2.5 py-1 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Gỡ gán nhân vật này khỏi tài khoản của bạn"
                          >
                            <Link2Off className="w-3.5 h-3.5" /> Gỡ gán nhân vật
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] text-muted-foreground pt-1.5 border-t border-amber-500/10">
                          ℹ️ Để gỡ gán hoặc đổi vị trí nhân vật, vui lòng liên hệ Trưởng họ / Chủ cây gia phả (OWNER).
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        ⚠️ Tài khoản của bạn chưa được liên kết với nhân vật nào trên cây gia phả dòng họ này.
                      </p>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <select
                          value={selectedClaimPersonId}
                          onChange={(e) => setSelectedClaimPersonId(e.target.value)}
                          className="flex-1 px-2.5 py-1.5 rounded-xl border bg-transparent text-xs"
                        >
                          <option value="">— Chọn tôi là ai trên cây gia phả —</option>
                          {unclaimedPersons.map((p) => (
                            <option key={p.id} value={p.id}>
                              {(p.lastName || '') + ' ' + p.firstName} (Đời {p.generation})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={claiming || !selectedClaimPersonId}
                          onClick={handleClaimPerson}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs disabled:opacity-40 shadow-xs transition"
                        >
                          {claiming ? 'Đang liên kết…' : 'Xác nhận liên kết'}
                        </button>
                      </div>

                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setShowProfileModal(false);
                            navigate(`/f/${ftId}/tree`);
                          }}
                          className="text-xs text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-1"
                        >
                          + Tạo mới nhân vật trên cây gia phả và gán cho tôi
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="flex-1 py-2 rounded-xl border text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={handleSaveProfile}
                  className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {savingProfile ? 'Đang lưu…' : 'Lưu hồ sơ'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}