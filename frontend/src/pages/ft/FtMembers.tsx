import { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Users as UsersIcon,
  Search as SearchIcon,
  Filter,
  User,
  Heart,
  MapPin,
  Briefcase,
  Phone,
  BookOpen,
  X,
  ChevronRight,
  GitFork,
  Share2,
  Link2Off,
  LayoutGrid,
  List as ListIcon,
  Download,
  Printer,
  TreePine,
  Shield,
  UserPlus,
  Trash2,
  PhoneCall,
  Flame,
  Globe,
  Sparkles,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import { useAuthStore, roleIn } from '../../services/authStore';
import { convertSolarToLunar, formatLunarDate, calculateMemorialInfo } from '../../utils/lunar';

const ROLE_STYLE: Record<string, string> = {
  OWNER: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
  ADMIN: 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/30',
  EDITOR: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
  VIEWER: 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30',
};

const ROLE_LABEL: Record<string, string> = {
  OWNER: 'Chủ cây gia phả',
  ADMIN: 'Quản trị viên',
  EDITOR: 'Thành viên',
  VIEWER: 'Thành viên',
};

// CSV formula injection sanitizer
function sanitizeCSVCell(val: any): string {
  if (val == null) return '';
  let str = String(val).trim();
  if (str.startsWith('=') || str.startsWith('+') || str.startsWith('-') || str.startsWith('@')) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Helper to determine if a person node represents a deceased person
export function isNodeDeceased(node: any): boolean {
  if (!node) return false;
  if (node.deathDate) return true;
  if (node.isDead) return true;
  const bio = (node.bio || '').toLowerCase();
  if (
    bio.includes('đã mất') ||
    bio.includes('tạ thế') ||
    bio.includes('qua đời') ||
    bio.includes('mất năm') ||
    bio.includes('từ trần') ||
    bio.includes('hưởng thọ') ||
    bio.includes('hưởng dương')
  ) {
    return true;
  }
  return false;
}

export default function FtMembers() {
  const { ftId } = useParams();
  const navigate = useNavigate();
  const [members, setMembers] = useState<any[]>([]);
  const [treeData, setTreeData] = useState<{ nodes: any[]; couples: any[]; parentLinks: any[] }>({
    nodes: [],
    couples: [],
    parentLinks: [],
  });
  const [treeInfo, setTreeInfo] = useState<any | null>(null);

  // View mode with persistence
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    return (localStorage.getItem('giapha_member_view_mode') as 'grid' | 'list') || 'grid';
  });

  // Filters
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LINKED' | 'UNLINKED' | 'DECEASED'>('ALL');
  const [genFilter, setGenFilter] = useState<string>('ALL');
  const [genderFilter, setGenderFilter] = useState<string>('ALL');
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>('ALL');

  // Modals & Details
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [roleModalMember, setRoleModalMember] = useState<any | null>(null);
  const [selectedNewRole, setSelectedNewRole] = useState<'ADMIN' | 'EDITOR' | 'VIEWER'>('VIEWER');
  const [linkModalMember, setLinkModalMember] = useState<any | null>(null);
  const [linkSearchQuery, setLinkSearchQuery] = useState('');
  const [selectedTargetPersonId, setSelectedTargetPersonId] = useState<string | null>(null);
  const [removeModalMember, setRemoveModalMember] = useState<any | null>(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [groupInviteUrl, setGroupInviteUrl] = useState<string | null>(null);
  const [copyingGroup, setCopyingGroup] = useState(false);

  const me = useAuthStore((s) => s.user);
  const role = roleIn(me, ftId!);
  const isOwner = role === 'OWNER';
  const isAdminOrOwner = role === 'OWNER' || role === 'ADMIN';

  const handleSetViewMode = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    localStorage.setItem('giapha_member_view_mode', mode);
  };

  // Load members, tree data, and group invite status
  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/family-trees/${ftId}/members`).catch(() => ({ data: [] })),
      api.get(`/family-trees/${ftId}/relationships/tree-data`).catch(() => ({ data: { nodes: [], couples: [], parentLinks: [] } })),
      api.get(`/family-trees/${ftId}/group-invite`).catch(() => ({ data: null })),
      api.get(`/family-trees/${ftId}`).catch(() => ({ data: null })),
    ])
      .then(([memRes, treeRes, groupRes, ftRes]) => {
        setMembers(memRes.data || []);
        setTreeData(treeRes.data || { nodes: [], couples: [], parentLinks: [] });
        if (groupRes.data?.url) setGroupInviteUrl(groupRes.data.url);
        if (ftRes.data) setTreeInfo(ftRes.data);
      })
      .finally(() => setLoading(false));
  }, [ftId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Gỡ gán nhân vật khỏi tài khoản thành viên (OWNER / ADMIN)
  const handleUnlinkPerson = async (memberId: string) => {
    if (!confirm('Bạn có chắc chắn muốn gỡ gán (hủy liên kết) nhân vật khỏi tài khoản này? Node nhân vật trên cây sẽ trở lại trạng thái chưa có tài khoản.')) return;
    try {
      await api.patch(`/family-trees/${ftId}/members/${memberId}/link-person`, { personId: null });
      toast.success('Đã gỡ gán nhân vật thành công!');
      setSelectedMember(null);
      loadData();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi gỡ gán nhân vật');
    }
  };

  // Cập nhật vai trò thành viên (OWNER / ADMIN)
  const handleChangeRole = async () => {
    if (!roleModalMember) return;
    setActionLoading(true);
    try {
      await api.patch(`/family-trees/${ftId}/members/${roleModalMember.member.id}`, { role: selectedNewRole });
      toast.success(`Đã cập nhật vai trò thành ${ROLE_LABEL[selectedNewRole] || selectedNewRole}`);
      setRoleModalMember(null);
      if (selectedMember && selectedMember.id === roleModalMember.id) {
        setSelectedMember((prev: any) => (prev ? { ...prev, role: selectedNewRole } : null));
      }
      loadData();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không thể đổi vai trò');
    } finally {
      setActionLoading(false);
    }
  };

  // Chủ động gán nhân vật trên cây cho thành viên (OWNER / ADMIN)
  const handleLinkPersonSubmit = async () => {
    if (!linkModalMember || !selectedTargetPersonId) return;
    setActionLoading(true);
    try {
      await api.patch(`/family-trees/${ftId}/members/${linkModalMember.member.id}/link-person`, {
        personId: selectedTargetPersonId,
      });
      toast.success('Đã gán nhân vật thành công!');
      setLinkModalMember(null);
      setSelectedTargetPersonId(null);
      loadData();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không thể gán nhân vật');
    } finally {
      setActionLoading(false);
    }
  };

  // Xóa thành viên khỏi gia phả (KICK)
  const handleRemoveMember = async () => {
    if (!removeModalMember) return;
    setActionLoading(true);
    try {
      await api.delete(`/family-trees/${ftId}/members/${removeModalMember.member.id}`);
      toast.success('Đã xóa tài khoản khỏi dòng họ. Node trên cây vẫn được giữ nguyên.');
      setRemoveModalMember(null);
      if (selectedMember && selectedMember.id === removeModalMember.id) {
        setSelectedMember(null);
      }
      loadData();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không thể xóa thành viên');
    } finally {
      setActionLoading(false);
    }
  };

  const copyGroupLink = async () => {
    setCopyingGroup(true);
    try {
      let url = groupInviteUrl;
      if (!url) {
        const res = await api.get(`/family-trees/${ftId}/group-invite`);
        url = res.data.url;
        setGroupInviteUrl(url);
      }
      if (url) {
        await navigator.clipboard.writeText(url);
        toast.success('Đã sao chép link mời nhóm dòng họ! Gửi qua Zalo/Messenger để mời con cháu.');
      } else {
        toast.error('Chưa thể lấy link mời nhóm.');
      }
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Không thể lấy link mời nhóm');
    } finally {
      setCopyingGroup(false);
    }
  };

  // Parse bio
  const parseBioDetails = (bioText: string | null | undefined) => {
    if (!bioText) return { occupation: null, residence: null, phone: null, cleanBio: null };

    const occMatch = bioText.match(/^Nghề nghiệp:\s*(.*)$/m);
    const resMatch = bioText.match(/^Nơi ở:\s*(.*)$/m);
    const phoneMatch = bioText.match(/^Điện thoại:\s*(.*)$/m);

    const cleanBio = bioText
      .split('\n')
      .filter((l) => !l.startsWith('Nghề nghiệp:') && !l.startsWith('Nơi ở:') && !l.startsWith('Điện thoại:'))
      .join('\n')
      .trim();

    return {
      occupation: occMatch ? occMatch[1].trim() : null,
      residence: resMatch ? resMatch[1].trim() : null,
      phone: phoneMatch ? phoneMatch[1].trim() : null,
      cleanBio: cleanBio || null,
    };
  };

  // Compute family heads (persons who have children or spouse)
  const familyOptions = useMemo(() => {
    const { nodes, parentLinks, couples } = treeData;
    if (!nodes.length) return [];

    const parentIdSet = new Set(parentLinks.map((l) => l.parentId).filter(Boolean));
    const couplePersonIds = new Set<string>();
    couples.forEach((c) => {
      if (c.partnerAId) couplePersonIds.add(c.partnerAId);
      if (c.partnerBId) couplePersonIds.add(c.partnerBId);
    });

    const heads: { id: string; name: string; generation: number }[] = [];
    const seen = new Set<string>();
    const sortedNodes = [...nodes].sort((a, b) => (a.generation ?? 1) - (b.generation ?? 1));

    for (const n of sortedNodes) {
      if (seen.has(n.id)) continue;
      const isParent = parentIdSet.has(n.id);
      const isCoupled = couplePersonIds.has(n.id);

      if (isParent || isCoupled) {
        heads.push({
          id: n.id,
          name: `${n.lastName || ''} ${n.firstName}`.trim(),
          generation: n.generation || 1,
        });
        seen.add(n.id);
      }
    }

    return heads;
  }, [treeData]);

  // Calculate family member personIds for a selected family head
  const familyPersonIds = useMemo(() => {
    if (selectedFamilyId === 'ALL') return null;

    const { couples, parentLinks } = treeData;
    const ids = new Set<string>([selectedFamilyId]);

    couples.forEach((c) => {
      if (c.partnerAId === selectedFamilyId && c.partnerBId) ids.add(c.partnerBId);
      if (c.partnerBId === selectedFamilyId && c.partnerAId) ids.add(c.partnerAId);
    });

    parentLinks.forEach((l) => {
      if (ids.has(l.parentId) && l.childId) {
        ids.add(l.childId);
      }
    });

    return ids;
  }, [selectedFamilyId, treeData]);

  // Available unclaimed persons for linking modal
  const claimedPersonIds = useMemo(() => {
    const set = new Set<string>();
    members.forEach((m) => {
      const pid = m.personId || m.person?.id;
      if (pid) set.add(pid);
    });
    return set;
  }, [members]);

  const availableUnclaimedPersons = useMemo(() => {
    const q = linkSearchQuery.trim().toLowerCase();
    return treeData.nodes
      .filter((n) => !isNodeDeceased(n) && !claimedPersonIds.has(n.id))
      .filter((n) => {
        if (!q) return true;
        const name = `${n.lastName || ''} ${n.firstName}`.toLowerCase();
        return name.includes(q);
      })
      .sort((a, b) => (a.generation || 1) - (b.generation || 1));
  }, [treeData.nodes, claimedPersonIds, linkSearchQuery]);

  // UNIFIED DIRECTORY LIST: Merge Person nodes and FamilyTreeMember records
  const unifiedDirectory = useMemo(() => {
    const { nodes, parentLinks, couples } = treeData;
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const memberByPersonId = new Map<string, any>();
    const unlinkedMembers: any[] = [];

    members.forEach((m) => {
      const pid = m.personId || m.person?.id;
      if (pid) {
        memberByPersonId.set(pid, { ...m, personId: pid });
      } else {
        unlinkedMembers.push(m);
      }
    });

    const result: any[] = [];
    const processedPersonIds = new Set<string>();
    const processedUserIds = new Set<string>();

    // 1. Process all person nodes in tree
    nodes.forEach((node) => {
      processedPersonIds.add(node.id);
      const linkedMem = memberByPersonId.get(node.id) || (node.member ? { ...node.member, person: node } : null);
      if (linkedMem?.user?.id) processedUserIds.add(linkedMem.user.id);
      if (linkedMem?.userId) processedUserIds.add(linkedMem.userId);

      const parentNodes = parentLinks
        .filter((l) => l.childId === node.id)
        .map((l) => nodeMap.get(l.parentId))
        .filter(Boolean) as any[];

      const parentNames = parentNodes.map((p) => `${p.lastName || ''} ${p.firstName}`.trim()).filter(Boolean);

      const spouseNodes: any[] = [];
      couples.forEach((c) => {
        if (c.partnerAId === node.id && nodeMap.has(c.partnerBId)) spouseNodes.push(nodeMap.get(c.partnerBId));
        if (c.partnerBId === node.id && nodeMap.has(c.partnerAId)) spouseNodes.push(nodeMap.get(c.partnerAId));
      });
      const spouseNames = spouseNodes.map((s) => `${s.lastName || ''} ${s.firstName}`.trim()).filter(Boolean);

      const isDead = isNodeDeceased(node);
      let status: 'DECEASED' | 'LINKED' | 'UNLINKED' = 'UNLINKED';
      if (isDead) status = 'DECEASED';
      else if (linkedMem) status = 'LINKED';

      const displayName = `${node.lastName || ''} ${node.firstName}`.trim();
      const avatarSrc = linkedMem?.user?.avatar || node.avatar;
      const parsedBio = parseBioDetails(node.bio);

      result.push({
        id: `person_${node.id}`,
        personId: node.id,
        person: {
          ...node,
          relationshipsAsChild: parentNodes.map((p) => ({ parent: p })),
          relationshipsAsPartnerA: spouseNodes.map((s) => ({ partnerB: s })),
          relationshipsAsPartnerB: [],
        },
        member: linkedMem,
        user: linkedMem?.user || null,
        displayName,
        avatarSrc,
        status,
        role: linkedMem?.role || null,
        generation: node.generation || 1,
        birthOrder: node.birthOrder ?? null,
        gender: node.gender,
        parentNames,
        spouseNames,
        isDead,
        birthDate: node.birthDate,
        deathDate: node.deathDate,
        bio: node.bio || null,
        parsedBio,
        joinedAt: linkedMem?.joinedAt || null,
      });
    });

    // 2. Process members who are not linked to any person node
    unlinkedMembers.forEach((m) => {
      const uid = m.userId || m.user?.id;
      if (uid && processedUserIds.has(uid)) return;
      const pid = m.personId || m.person?.id;
      if (pid && processedPersonIds.has(pid)) return;

      const displayName = m.user?.fullName || m.user?.email || 'Thành viên';
      result.push({
        id: `member_${m.id}`,
        personId: null,
        person: null,
        member: m,
        user: m.user,
        displayName,
        avatarSrc: m.user?.avatar,
        status: 'LINKED' as const,
        role: m.role,
        generation: null,
        birthOrder: null,
        gender: null,
        parentNames: [],
        spouseNames: [],
        isDead: false,
        birthDate: null,
        deathDate: null,
        bio: null,
        parsedBio: { occupation: null, residence: null, phone: null, cleanBio: null },
        joinedAt: m.joinedAt,
      });
    });

    return result.sort((a, b) => {
      const genA = a.generation ?? 999;
      const genB = b.generation ?? 999;
      if (genA !== genB) return genA - genB;
      if (a.isDead !== b.isDead) return a.isDead ? 1 : -1;
      return a.displayName.localeCompare(b.displayName, 'vi');
    });
  }, [treeData, members]);

  // Available generation numbers for filter dropdown
  const generationOptions = useMemo(() => {
    const gens = new Set<number>();
    treeData.nodes.forEach((n) => {
      if (n.generation) gens.add(n.generation);
    });
    return Array.from(gens).sort((a, b) => a - b);
  }, [treeData.nodes]);

  // Filtered members list
  const filteredList = useMemo(() => {
    const query = q.trim().toLowerCase();

    return unifiedDirectory.filter((item) => {
      // 1. Status filter tab
      if (statusFilter === 'LINKED' && item.status !== 'LINKED') return false;
      if (statusFilter === 'UNLINKED' && item.status !== 'UNLINKED') return false;
      if (statusFilter === 'DECEASED' && item.status !== 'DECEASED' && !item.isDead) return false;

      // 2. Generation filter
      if (genFilter !== 'ALL') {
        if (item.generation !== Number(genFilter)) return false;
      }

      // 3. Gender filter
      if (genderFilter !== 'ALL') {
        if (item.gender !== genderFilter) return false;
      }

      // 4. Family filter
      if (familyPersonIds) {
        if (!item.personId || !familyPersonIds.has(item.personId)) {
          return false;
        }
      }

      // 5. Search query filter
      if (!query) return true;

      const userName = (item.user?.fullName || '').toLowerCase();
      const userEmail = (item.user?.email || '').toLowerCase();
      const personName = item.displayName.toLowerCase();
      const bio = (item.bio || '').toLowerCase();
      const parentNamesStr = item.parentNames.join(' ').toLowerCase();
      const occ = (item.parsedBio?.occupation || '').toLowerCase();
      const res = (item.parsedBio?.residence || '').toLowerCase();
      const ph = (item.parsedBio?.phone || '').toLowerCase();

      return (
        userName.includes(query) ||
        userEmail.includes(query) ||
        personName.includes(query) ||
        parentNamesStr.includes(query) ||
        bio.includes(query) ||
        occ.includes(query) ||
        res.includes(query) ||
        ph.includes(query)
      );
    });
  }, [unifiedDirectory, statusFilter, genFilter, genderFilter, familyPersonIds, q]);

  // Statistics calculation (strictly conform to Phase 6 requirements)
  const stats = useMemo(() => {
    const totalPersons = treeData.nodes.length;
    const maxGen = totalPersons > 0 ? Math.max(...treeData.nodes.map((n) => n.generation || 1)) : 0;
    const generationSpan = totalPersons > 0 ? `Đời 1 → Đời ${maxGen}` : 'Chưa có';
    const linkedAccounts = unifiedDirectory.filter((i) => i.status === 'LINKED' && i.user).length;
    const deceasedCount = treeData.nodes.filter(isNodeDeceased).length;

    const unlinkedCount = unifiedDirectory.filter((i) => i.status === 'UNLINKED').length;

    return {
      totalPersons,
      generationSpan,
      maxGen,
      linkedAccounts,
      deceasedCount,
      unlinkedCount,
    };
  }, [treeData.nodes, unifiedDirectory]);

  // Export CSV Handler (UTF-8 BOM + Formula Injection sanitized)
  const handleExportCSV = () => {
    if (!filteredList.length) {
      toast.error('Không có dữ liệu để xuất');
      return;
    }

    const headers = [
      'STT',
      'Họ và tên',
      'Thế hệ',
      'Thứ tự sinh',
      'Giới tính',
      'Trạng thái',
      'Cha & Mẹ',
      'Vợ / Chồng',
      'Vai trò dòng họ',
      'Tài khoản đăng nhập',
      'Email liên lạc',
      'Số điện thoại',
      'Nghề nghiệp',
      'Nơi ở hiện tại',
      'Tiểu sử',
    ];

    const rows = filteredList.map((item, idx) => {
      const p = item.parsedBio;
      const genText = item.generation ? `Đời ${item.generation}` : '';
      const orderText = item.birthOrder != null ? `Thứ ${item.birthOrder}` : '';
      const genderText = item.gender === 'MALE' ? 'Nam' : item.gender === 'FEMALE' ? 'Nữ' : '';
      const statusText = item.isDead ? 'Đã khuất' : item.status === 'LINKED' ? 'Có tài khoản' : 'Chưa kết nối';
      const roleText = item.role ? (ROLE_LABEL[item.role] || item.role) : 'Chưa tham gia web';
      const parentsText = item.parentNames.join(' & ');
      const spousesText = item.spouseNames.join(', ');

      // Privacy: Only ADMIN and OWNER can export sensitive contact details (Phone, Email, Residence)
      const canViewPII = isAdminOrOwner;
      const emailText = canViewPII ? (item.user?.email || '') : (item.user?.email ? '[Bảo mật]' : '');
      const phoneText = canViewPII ? (p?.phone || '') : (p?.phone ? '[Bảo mật]' : '');
      const resText = canViewPII ? (p?.residence || '') : (p?.residence ? '[Bảo mật]' : '');

      return [
        idx + 1,
        sanitizeCSVCell(item.displayName),
        sanitizeCSVCell(genText),
        sanitizeCSVCell(orderText),
        sanitizeCSVCell(genderText),
        sanitizeCSVCell(statusText),
        sanitizeCSVCell(parentsText),
        sanitizeCSVCell(spousesText),
        sanitizeCSVCell(roleText),
        sanitizeCSVCell(item.user?.fullName || ''),
        sanitizeCSVCell(emailText),
        sanitizeCSVCell(phoneText),
        sanitizeCSVCell(p?.occupation || ''),
        sanitizeCSVCell(resText),
        sanitizeCSVCell(p?.cleanBio || item.bio || ''),
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `danh-ba-dong-ho-${treeInfo?.name || ftId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Đã xuất danh bạ dòng họ thành công (UTF-8 BOM)!');
  };

  const handlePrint = () => {
    window.print();
  };

  const getParentageText = (item: any) => {
    if (!item.personId) return '(Chưa gán nhân vật)';
    const parentList = item.parentNames.join(' & ');
    const genPart = item.generation ? `Đời ${item.generation}` : '';
    if (parentList) {
      return genPart ? `(${genPart} · Con của: ${parentList})` : `(Con của: ${parentList})`;
    }
    return genPart ? `(${genPart})` : '(Nhân vật)';
  };

  return (
    <div className="p-3 sm:p-6 max-w-6xl mx-auto space-y-6">
      {/* Print Stylesheet */}
      <style>{`
        @media print {
          nav, aside, header, footer, .no-print, button, [role="dialog"], .stat-cards-print-hide {
            display: none !important;
          }
          body {
            background: white !important;
            color: black !important;
            font-size: 10pt !important;
          }
          .print-only {
            display: block !important;
          }
          .print-table {
            width: 100% !important;
            border-collapse: collapse !important;
          }
          .print-table th, .print-table td {
            border: 1px solid #ccc !important;
            padding: 6px 8px !important;
            text-align: left !important;
          }
          .print-table th {
            background-color: #f3f4f6 !important;
          }
        }
      `}</style>

      {/* Print-Only Header */}
      <div className="hidden print-only mb-6 text-center">
        <h1 className="text-xl font-bold uppercase font-serif">DANH BẠ DÒNG HỌ & THÀNH VIÊN GIA PHẢ</h1>
        <p className="text-xs text-zinc-600 mt-1">
          {treeInfo?.name ? `Gia phả: ${treeInfo.name}` : ''} • Ngày in: {new Date().toLocaleDateString('vi-VN')}
        </p>
      </div>

      {/* Top Header & Quick Actions */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold font-serif flex items-center gap-2.5">
              <UsersIcon className="w-6 h-6 text-amber-600" />
              <span>Trung tâm Danh bạ Dòng họ</span>
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold border border-amber-500/20">
              Family Directory Hub
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Quản trị nhân khẩu, sơ yếu lý lịch, thông tin liên lạc và tài khoản thành viên trong gia tộc.
          </p>
        </div>

        {/* Toolbar Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center rounded-xl bg-card border p-1 shadow-sm">
            <button
              onClick={() => handleSetViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Chế độ Thẻ Lưới (Grid View)"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden md:inline">Thẻ lưới</span>
            </button>
            <button
              onClick={() => handleSetViewMode('list')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              title="Chế độ Bảng Danh Sách (List View)"
            >
              <ListIcon className="w-4 h-4" />
              <span className="hidden md:inline">Danh sách</span>
            </button>
          </div>

          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 rounded-xl bg-card border hover:bg-muted text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 transition cursor-pointer"
            title="Xuất file CSV danh bạ (Hỗ trợ Excel font tiếng Việt chuẩn UTF-8)"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Xuất CSV</span>
          </button>

          {/* Print A4 */}
          <button
            onClick={handlePrint}
            className="px-3 py-2 rounded-xl bg-card border hover:bg-muted text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 transition cursor-pointer"
            title="In danh bạ gia phả ra giấy A4"
          >
            <Printer className="w-3.5 h-3.5 text-sky-600" />
            <span className="hidden sm:inline">In A4</span>
          </button>

          {/* Group Invite Link */}
          <button
            onClick={copyGroupLink}
            disabled={copyingGroup}
            className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 transition cursor-pointer"
            title="Sao chép link mời nhóm để gửi qua Zalo / Messenger"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Mời người thân</span>
          </button>
        </div>
      </div>

      {/* Directory Statistics Cards (Phase 6 Core Requirement) */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Stat 1: Total Persons */}
        <div className="bg-card border rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:border-amber-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Tổng nhân khẩu</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <UsersIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-serif text-foreground">{stats.totalPersons}</span>
            <span className="text-[11px] text-muted-foreground">nhân vật</span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1 truncate">Số người ghi danh trong gia phả</p>
        </div>

        {/* Stat 2: Generation Span */}
        <div className="bg-card border rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:border-emerald-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Phổ thế hệ</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg sm:text-xl font-bold font-serif text-emerald-700 dark:text-emerald-400">
              {stats.generationSpan}
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1 truncate">
            {stats.maxGen ? `${stats.maxGen} thế hệ kế thừa` : 'Chưa có dữ liệu thế hệ'}
          </p>
        </div>

        {/* Stat 3: Linked Accounts */}
        <div className="bg-card border rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:border-sky-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Đã kết nối tài khoản</span>
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center">
              <Globe className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-serif text-sky-700 dark:text-sky-400">
              {stats.linkedAccounts}
            </span>
            <span className="text-[11px] text-muted-foreground">tài khoản</span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1 truncate">
            {stats.unlinkedCount} người chưa tạo tài khoản
          </p>
        </div>

        {/* Stat 4: Deceased */}
        <div className="bg-card border rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:border-zinc-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Tiền nhân đã khuất</span>
            <div className="w-8 h-8 rounded-xl bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-serif text-zinc-700 dark:text-zinc-300">
              {stats.deceasedCount}
            </span>
            <span className="text-[11px] text-muted-foreground">tiền nhân</span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1 truncate">Tổ tiên & người thân qua đời</p>
        </div>
      </div>

      {/* Filter Tabs (Status Filter) */}
      <div className="no-print flex flex-wrap gap-2 border-b pb-2">
        <button
          onClick={() => setStatusFilter('ALL')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            statusFilter === 'ALL'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-card border text-muted-foreground hover:bg-muted'
          }`}
        >
          👨‍👩‍👧‍👦 Tất cả ({unifiedDirectory.length})
        </button>
        <button
          onClick={() => setStatusFilter('LINKED')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            statusFilter === 'LINKED'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-card border text-muted-foreground hover:bg-muted'
          }`}
        >
          🌐 Có tài khoản web ({stats.linkedAccounts})
        </button>
        <button
          onClick={() => setStatusFilter('UNLINKED')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            statusFilter === 'UNLINKED'
              ? 'bg-amber-500 text-white shadow-sm'
              : 'bg-card border text-muted-foreground hover:bg-muted'
          }`}
        >
          👤 Chưa có tài khoản ({stats.unlinkedCount})
        </button>
        <button
          onClick={() => setStatusFilter('DECEASED')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            statusFilter === 'DECEASED'
              ? 'bg-zinc-700 text-white shadow-sm'
              : 'bg-card border text-muted-foreground hover:bg-muted'
          }`}
        >
          † Đã mất ({stats.deceasedCount})
        </button>
      </div>

      {/* Multi-Filter Bar: Generation, Gender, Family, Search */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-12 gap-3 bg-card p-3 rounded-2xl border shadow-sm">
        {/* Search input */}
        <div className="sm:col-span-4 relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo tên, email, con ai, nghề, nơi ở…"
            className="w-full pl-9 pr-8 py-2 rounded-xl border bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
          {q && (
            <button
              onClick={() => setQ('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Generation Filter */}
        <div className="sm:col-span-2 relative">
          <select
            value={genFilter}
            onChange={(e) => setGenFilter(e.target.value)}
            className="w-full px-2.5 py-2 rounded-xl border bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium"
          >
            <option value="ALL">🌿 Tất cả các đời</option>
            {generationOptions.map((g) => (
              <option key={g} value={String(g)}>
                Đời thứ {g}
              </option>
            ))}
          </select>
        </div>

        {/* Gender Filter */}
        <div className="sm:col-span-2 relative">
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="w-full px-2.5 py-2 rounded-xl border bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium"
          >
            <option value="ALL">⚥ Tất cả giới tính</option>
            <option value="MALE">Nam ♂</option>
            <option value="FEMALE">Nữ ♀</option>
            <option value="OTHER">Chưa xác định</option>
          </select>
        </div>

        {/* Family classifier dropdown */}
        <div className="sm:col-span-4 relative">
          <div className="flex items-center gap-1.5 w-full">
            <Filter className="w-3.5 h-3.5 text-zinc-400 shrink-0 hidden sm:block" />
            <select
              value={selectedFamilyId}
              onChange={(e) => setSelectedFamilyId(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium"
            >
              <option value="ALL">👨‍👩‍👧‍👦 Tất cả gia đình ({unifiedDirectory.length})</option>
              {familyOptions.map((f) => (
                <option key={f.id} value={f.id}>
                  Gia đình: {f.name} (Đời {f.generation})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Directory Content: Grid View or List View */}
      {loading ? (
        <div className="py-20 text-center text-sm text-muted-foreground border rounded-2xl bg-card">
          Đang tải danh bạ gia phả & con cháu…
        </div>
      ) : filteredList.length === 0 ? (
        <div className="py-20 text-center space-y-2 border rounded-2xl bg-card shadow-sm">
          <UsersIcon className="w-10 h-10 mx-auto text-zinc-300 dark:text-zinc-700" />
          <p className="text-sm font-medium text-muted-foreground">Không tìm thấy người phù hợp với bộ lọc.</p>
          {(q || selectedFamilyId !== 'ALL' || statusFilter !== 'ALL' || genFilter !== 'ALL' || genderFilter !== 'ALL') && (
            <button
              onClick={() => {
                setQ('');
                setSelectedFamilyId('ALL');
                setStatusFilter('ALL');
                setGenFilter('ALL');
                setGenderFilter('ALL');
              }}
              className="text-xs text-amber-600 hover:underline font-medium cursor-pointer"
            >
              Xóa toàn bộ bộ lọc
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW: Heritage Business Cards */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredList.map((m) => {
            const displayName = m.displayName;
            const parentageText = getParentageText(m);
            const avatarSrc = m.avatarSrc;
            const p = m.parsedBio;

            return (
              <div
                key={m.id}
                onClick={() => setSelectedMember(m)}
                className="bg-card border rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-amber-500/40 transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden"
              >
                {/* Top Card Info */}
                <div>
                  <div className="flex items-start gap-3.5">
                    {/* Avatar */}
                    <div className="relative shrink-0">
                      {avatarSrc ? (
                        <img
                          src={avatarSrc}
                          alt={displayName}
                          className={`w-13 h-13 w-[52px] h-[52px] rounded-2xl object-cover border-2 shadow-sm ${
                            m.isDead ? 'filter grayscale border-zinc-400' : 'border-amber-500/20'
                          }`}
                        />
                      ) : (
                        <div
                          className={`w-[52px] h-[52px] rounded-2xl text-white font-bold flex items-center justify-center text-lg shadow-inner font-serif ${
                            m.isDead ? 'bg-zinc-600' : 'bg-gradient-to-tr from-amber-500 to-amber-700'
                          }`}
                        >
                          {(displayName || 'U')[0]?.toUpperCase()}
                        </div>
                      )}
                      {m.isDead && (
                        <span className="absolute -bottom-1 -right-1 bg-zinc-900 text-zinc-100 text-[10px] font-bold px-1.5 py-0.2 rounded-md border border-zinc-700">
                          †
                        </span>
                      )}
                    </div>

                    {/* Name & Generation Badges */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-1">
                        <h3 className="font-bold text-sm font-serif text-zinc-900 dark:text-zinc-100 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors truncate">
                          {displayName}
                        </h3>
                        {m.generation && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-800 dark:text-amber-400 shrink-0">
                            Đời {m.generation}
                          </span>
                        )}
                      </div>

                      {/* Linked Account Name */}
                      {m.user?.fullName && m.user.fullName !== displayName && (
                        <p className="text-[11px] text-muted-foreground truncate">
                          TK: <span className="font-medium text-foreground">{m.user.fullName}</span>
                        </p>
                      )}

                      {/* Parentage */}
                      <p className="text-[11px] font-medium text-amber-800 dark:text-amber-400 mt-0.5 truncate">
                        {parentageText}
                      </p>
                    </div>
                  </div>

                  {/* Contact & Profile Snippets */}
                  <div className="mt-3 pt-2.5 border-t border-border/50 space-y-1.5 text-xs text-muted-foreground">
                    {/* Role / Account status */}
                    <div className="flex items-center justify-between">
                      <span className="text-[11px]">Trạng thái:</span>
                      {m.status === 'DECEASED' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30">
                          † Đã mất
                        </span>
                      ) : m.status === 'LINKED' && m.role ? (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            ROLE_STYLE[m.role] || ROLE_STYLE.VIEWER
                          }`}
                        >
                          {ROLE_LABEL[m.role] || m.role}
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded border bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20">
                          Chưa liên kết
                        </span>
                      )}
                    </div>

                    {/* Phone or Email */}
                    {p.phone && (
                      <div className="flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
                        <Phone className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="font-mono text-xs">{p.phone}</span>
                      </div>
                    )}
                    {m.user?.email && !p.phone && (
                      <div className="truncate text-sky-600 dark:text-sky-400">
                        ✉️ {m.user.email}
                      </div>
                    )}

                    {/* Occupation / Residence */}
                    {(p.occupation || p.residence) && (
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground truncate">
                        {p.occupation && <span>💼 {p.occupation}</span>}
                        {p.occupation && p.residence && <span>•</span>}
                        {p.residence && <span>📍 {p.residence}</span>}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Card Actions */}
                <div
                  className="mt-3.5 pt-2.5 border-t flex items-center justify-between gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1">
                    {/* Jump to Tree button */}
                    {m.personId && (
                      <button
                        type="button"
                        onClick={() => navigate(`/f/${ftId}/tree?focus=${m.personId}`)}
                        className="p-1.5 rounded-lg border bg-muted/40 hover:bg-muted text-amber-700 dark:text-amber-400 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                        title="Xem vị trí nhân vật trên Cây gia phả"
                      >
                        <TreePine className="w-3.5 h-3.5" />
                        <span className="text-[11px]">Xem trên cây</span>
                      </button>
                    )}

                    {/* Quick Call */}
                    {p.phone && (
                      <a
                        href={`tel:${p.phone.replace(/[^0-9+]/g, '')}`}
                        className="p-1.5 rounded-lg border bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold inline-flex items-center gap-1 transition"
                        title={`Gọi điện cho ${displayName}`}
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Governance Actions for OWNER/ADMIN */}
                  <div className="flex items-center gap-1">
                    {/* Role change */}
                    {isAdminOrOwner && m.member && m.role !== 'OWNER' && m.member.userId !== me?.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setRoleModalMember(m);
                          setSelectedNewRole(m.role || 'VIEWER');
                        }}
                        className="p-1.5 rounded-lg border bg-card hover:bg-muted text-sky-600 text-xs font-semibold transition cursor-pointer"
                        title="Phân quyền thành viên"
                      >
                        <Shield className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Link Person to unlinked member */}
                    {isAdminOrOwner && m.member && !m.personId && (
                      <button
                        type="button"
                        onClick={() => {
                          setLinkModalMember(m);
                          setLinkSearchQuery('');
                          setSelectedTargetPersonId(null);
                        }}
                        className="p-1.5 rounded-lg border bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 text-xs font-semibold transition cursor-pointer"
                        title="Gán nhân vật trên cây cho tài khoản này"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Unlink Person */}
                    {isOwner && m.member && m.personId && (
                      <button
                        type="button"
                        onClick={() => handleUnlinkPerson(m.member.id)}
                        className="p-1.5 rounded-lg border bg-red-500/10 hover:bg-red-500/20 text-red-600 text-xs font-semibold transition cursor-pointer"
                        title="Gỡ gán nhân vật khỏi tài khoản này"
                      >
                        <Link2Off className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Remove Member (KICK) */}
                    {isAdminOrOwner && m.member && m.role !== 'OWNER' && m.member.userId !== me?.id && (
                      <button
                        type="button"
                        onClick={() => setRemoveModalMember(m)}
                        className="p-1.5 rounded-lg border bg-red-500/10 hover:bg-red-500/20 text-red-600 text-xs font-semibold transition cursor-pointer"
                        title="Xóa tài khoản khỏi gia phả"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW: Full Table */
        <div className="border rounded-2xl bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse print-table">
              <thead>
                <tr className="bg-muted/50 border-b text-muted-foreground font-semibold">
                  <th className="py-3 px-4">Nhân vật / Thành viên</th>
                  <th className="py-3 px-3">Đời</th>
                  <th className="py-3 px-3">Gia đình / Cha mẹ</th>
                  <th className="py-3 px-3">Liên lạc & Nơi ở</th>
                  <th className="py-3 px-3">Vai trò</th>
                  <th className="py-3 px-4 text-right no-print">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredList.map((m) => {
                  const displayName = m.displayName;
                  const p = m.parsedBio;

                  return (
                    <tr
                      key={m.id}
                      onClick={() => setSelectedMember(m)}
                      className="hover:bg-amber-500/[0.04] transition cursor-pointer group"
                    >
                      {/* Person / Member */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            {m.avatarSrc ? (
                              <img
                                src={m.avatarSrc}
                                alt={displayName}
                                className={`w-9 h-9 rounded-xl object-cover border shadow-sm ${
                                  m.isDead ? 'filter grayscale border-zinc-400' : 'border-border'
                                }`}
                              />
                            ) : (
                              <div
                                className={`w-9 h-9 rounded-xl text-white font-bold flex items-center justify-center text-xs shadow-inner font-serif ${
                                  m.isDead ? 'bg-zinc-600' : 'bg-gradient-to-tr from-amber-500 to-amber-700'
                                }`}
                              >
                                {(displayName || 'U')[0]?.toUpperCase()}
                              </div>
                            )}
                            {m.isDead && (
                              <span className="absolute -bottom-1 -right-1 bg-zinc-900 text-zinc-100 text-[8px] font-bold px-1 rounded">
                                †
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-foreground group-hover:text-amber-700 dark:group-hover:text-amber-400 transition">
                              {displayName}
                            </div>
                            {m.user?.fullName && m.user.fullName !== displayName && (
                              <div className="text-[11px] text-muted-foreground">
                                TK: <span className="text-foreground">{m.user.fullName}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Generation */}
                      <td className="py-3 px-3">
                        {m.generation ? (
                          <span className="font-semibold text-amber-800 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md">
                            Đời {m.generation}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      {/* Family / Parents */}
                      <td className="py-3 px-3">
                        <div className="text-xs text-foreground font-medium truncate max-w-[200px]">
                          {m.parentNames?.length > 0 ? `Con của: ${m.parentNames.join(' & ')}` : '—'}
                        </div>
                        {m.spouseNames?.length > 0 && (
                          <div className="text-[11px] text-rose-600 dark:text-rose-400 truncate max-w-[200px]">
                            Vợ/Chồng: {m.spouseNames.join(', ')}
                          </div>
                        )}
                      </td>

                      {/* Contact & Location */}
                      <td className="py-3 px-3">
                        <div className="space-y-0.5">
                          {p.phone && (
                            <div className="font-mono text-zinc-900 dark:text-zinc-100">
                              📞 {p.phone}
                            </div>
                          )}
                          {m.user?.email && (
                            <div className="text-sky-600 dark:text-sky-400 truncate max-w-[180px]">
                              ✉️ {m.user.email}
                            </div>
                          )}
                          {(p.occupation || p.residence) && (
                            <div className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                              {p.occupation} {p.occupation && p.residence ? '•' : ''} {p.residence}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Role / Status */}
                      <td className="py-3 px-3">
                        {m.status === 'DECEASED' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30">
                            † Đã mất
                          </span>
                        ) : m.status === 'LINKED' && m.role ? (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                              ROLE_STYLE[m.role] || ROLE_STYLE.VIEWER
                            }`}
                          >
                            {ROLE_LABEL[m.role] || m.role}
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded border bg-zinc-500/10 text-zinc-600 border-zinc-500/20">
                            Chưa kết nối
                          </span>
                        )}
                      </td>

                      {/* Operations / Actions */}
                      <td
                        className="py-3 px-4 text-right no-print"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          {m.personId && (
                            <button
                              type="button"
                              onClick={() => navigate(`/f/${ftId}/tree?focus=${m.personId}`)}
                              className="px-2 py-1 rounded-lg border bg-muted hover:bg-accent text-amber-700 dark:text-amber-400 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                              title="Xem vị trí trên Cây gia phả"
                            >
                              <TreePine className="w-3 h-3" />
                              <span>Cây</span>
                            </button>
                          )}

                          {isAdminOrOwner && m.member && m.role !== 'OWNER' && m.member.userId !== me?.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setRoleModalMember(m);
                                setSelectedNewRole(m.role || 'VIEWER');
                              }}
                              className="p-1 rounded-lg border bg-card hover:bg-muted text-sky-600 text-xs font-semibold cursor-pointer"
                              title="Phân quyền thành viên"
                            >
                              <Shield className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isAdminOrOwner && m.member && !m.personId && (
                            <button
                              type="button"
                              onClick={() => {
                                setLinkModalMember(m);
                                setLinkSearchQuery('');
                                setSelectedTargetPersonId(null);
                              }}
                              className="p-1 rounded-lg border bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 text-xs font-semibold cursor-pointer"
                              title="Gán nhân vật trên cây cho tài khoản này"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isOwner && m.member && m.personId && (
                            <button
                              type="button"
                              onClick={() => handleUnlinkPerson(m.member.id)}
                              className="p-1 rounded-lg border bg-red-500/10 hover:bg-red-500/20 text-red-600 text-xs font-semibold cursor-pointer"
                              title="Gỡ gán nhân vật"
                            >
                              <Link2Off className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isAdminOrOwner && m.member && m.role !== 'OWNER' && m.member.userId !== me?.id && (
                            <button
                              type="button"
                              onClick={() => setRemoveModalMember(m)}
                              className="p-1 rounded-lg border bg-red-500/10 hover:bg-red-500/20 text-red-600 text-xs font-semibold cursor-pointer"
                              title="Xóa tài khoản khỏi gia phả"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedMember(m)}
                            className="p-1 rounded-lg text-zinc-400 hover:text-foreground cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: Chi tiết thông tin thành viên (Detail Modal) */}
      <AnimatePresence>
        {selectedMember && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedMember(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden divide-y"
            >
              {/* Top Banner & Avatar Header */}
              <div className="relative p-6 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent">
                <button
                  onClick={() => setSelectedMember(null)}
                  className="absolute top-4 right-4 p-1.5 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="flex items-start gap-4">
                  <div className="relative">
                    {selectedMember.avatarSrc ? (
                      <img
                        src={selectedMember.avatarSrc}
                        alt="Avatar"
                        className={`w-[72px] h-[72px] rounded-2xl object-cover border-2 shadow-md ${
                          selectedMember.isDead ? 'filter grayscale border-zinc-500/50' : 'border-amber-500/30'
                        }`}
                      />
                    ) : (
                      <div
                        className={`w-[72px] h-[72px] rounded-2xl text-white font-bold flex items-center justify-center text-2xl shadow-inner font-serif ${
                          selectedMember.isDead
                            ? 'bg-zinc-600'
                            : 'bg-gradient-to-tr from-amber-500 to-amber-700'
                        }`}
                      >
                        {(selectedMember.displayName ?? 'U')[0]?.toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 pt-0.5">
                    <h2 className="text-xl font-bold font-serif text-zinc-900 dark:text-zinc-100 truncate">
                      {selectedMember.displayName}
                    </h2>
                    {selectedMember.user?.fullName && selectedMember.user.fullName !== selectedMember.displayName && (
                      <p className="text-xs text-amber-700 dark:text-amber-400 font-medium mt-0.5">
                        Tài khoản web: <b className="text-foreground">{selectedMember.user.fullName}</b>
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {selectedMember.user?.email || (selectedMember.isDead ? '† Đã mất' : 'Chưa có tài khoản web')}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {selectedMember.status === 'DECEASED' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30">
                          † Đã mất
                        </span>
                      ) : selectedMember.role ? (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            ROLE_STYLE[selectedMember.role] || ROLE_STYLE.VIEWER
                          }`}
                        >
                          {ROLE_LABEL[selectedMember.role] || selectedMember.role}
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-500/20">
                          Chưa liên kết tài khoản
                        </span>
                      )}

                      {selectedMember.generation && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          Đời thứ {selectedMember.generation}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed Information Body */}
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                {/* Family Tree Origin & Relatives */}
                <div className="space-y-2.5">
                  <h3 className="text-xs uppercase tracking-wider font-bold text-muted-foreground flex items-center gap-1.5">
                    <GitFork className="w-3.5 h-3.5 text-amber-600" /> Vị trí trong gia phả
                  </h3>

                  {selectedMember.person ? (
                    <div className="bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl p-3.5 border space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-xs">Tên trên cây gia phả:</span>
                        <span className="font-semibold">
                          {selectedMember.person.lastName || ''} {selectedMember.person.firstName}
                        </span>
                      </div>

                      {/* Parents */}
                      <div className="flex items-start justify-between">
                        <span className="text-muted-foreground text-xs">Cha & Mẹ:</span>
                        <span className="font-medium text-right text-amber-700 dark:text-amber-400">
                          {selectedMember.parentNames?.length > 0
                            ? selectedMember.parentNames.join(' & ')
                            : 'Chưa có thông tin cha/mẹ'}
                        </span>
                      </div>

                      {/* Spouses */}
                      {selectedMember.spouseNames?.length > 0 && (
                        <div className="flex items-start justify-between">
                          <span className="text-muted-foreground text-xs">Vợ / Chồng:</span>
                          <span className="font-medium text-right text-rose-600 dark:text-rose-400 flex items-center gap-1">
                            <Heart className="w-3 h-3 inline" />
                            {selectedMember.spouseNames.join(', ')}
                          </span>
                        </div>
                      )}

                      {/* Dates */}
                      {(selectedMember.birthDate || selectedMember.deathDate) && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground text-xs">Năm sinh / mất:</span>
                          <span className="font-medium">
                            {selectedMember.birthDate && new Date(selectedMember.birthDate).getFullYear()}
                            {selectedMember.deathDate && ` – † ${new Date(selectedMember.deathDate).getFullYear()}`}
                          </span>
                        </div>
                      )}

                      {/* Memorial Info if Deceased */}
                      {selectedMember.deathDate && (() => {
                        const mem = calculateMemorialInfo(
                          selectedMember.person || {
                            id: selectedMember.id,
                            firstName: selectedMember.displayName,
                            deathDate: selectedMember.deathDate,
                          }
                        );
                        const deathD = new Date(selectedMember.deathDate);
                        const lunarDeath = convertSolarToLunar(deathD);
                        return (
                          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-xs space-y-2 mt-2">
                            <div className="flex items-center justify-between">
                              <div className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                                <span>🕯️</span> Chu kỳ đám giỗ 2 ngày Âm lịch:
                              </div>
                              {mem && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold">
                                  {mem.statusText}
                                </span>
                              )}
                            </div>
                            <div className="flex justify-between text-[11px] text-muted-foreground pb-1 border-b border-amber-500/15">
                              <span>Ngày tạ thế:</span>
                              <span className="font-medium text-foreground">
                                {deathD.toLocaleDateString('vi-VN')} ({formatLunarDate(lunarDeath)})
                              </span>
                            </div>
                            {mem && (
                              <div className="space-y-1.5 pt-0.5">
                                <div className="space-y-0.5">
                                  <div className="flex justify-between text-amber-900 dark:text-amber-200">
                                    <span className="font-medium">1️⃣ Tiên Thường (Ngày dưới):</span>
                                    <span className="font-bold text-amber-800 dark:text-amber-300">
                                      {mem.day1LunarText}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-muted-foreground flex justify-between">
                                    <span>Năm nay (Dương lịch):</span>
                                    <span>{mem.day1SolarFormatted}</span>
                                  </div>
                                </div>
                                <div className="space-y-0.5 pt-1 border-t border-amber-500/10">
                                  <div className="flex justify-between text-rose-900 dark:text-rose-200">
                                    <span className="font-medium">2️⃣ Chính Kỵ (Đúng ngày mất):</span>
                                    <span className="font-bold text-rose-700 dark:text-rose-400">
                                      {mem.day2LunarText}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-muted-foreground flex justify-between">
                                    <span>Năm nay (Dương lịch):</span>
                                    <span>{mem.day2SolarFormatted}</span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="p-3 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border text-xs text-muted-foreground italic">
                      Tài khoản này chưa liên kết với nhân vật nào trên cây gia phả.
                    </div>
                  )}
                </div>

                {/* Profile Details (Occupation, Residence, Phone, Bio) */}
                {(() => {
                  const bio = selectedMember.parsedBio;
                  const hasDetails = bio.occupation || bio.residence || bio.phone || bio.cleanBio;

                  return (
                    <div className="space-y-2.5">
                      <h3 className="text-xs uppercase tracking-wider font-bold text-muted-foreground flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-amber-600" /> Thông tin cá nhân
                      </h3>

                      {hasDetails ? (
                        <div className="space-y-2 text-sm bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl p-3.5 border">
                          {bio.occupation && (
                            <div className="flex items-center gap-2">
                              <Briefcase className="w-4 h-4 text-zinc-400 shrink-0" />
                              <span className="text-muted-foreground text-xs w-24">Nghề nghiệp:</span>
                              <span className="font-medium text-zinc-900 dark:text-zinc-100">{bio.occupation}</span>
                            </div>
                          )}

                          {bio.residence && (
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-zinc-400 shrink-0" />
                              <span className="text-muted-foreground text-xs w-24">Nơi ở hiện tại:</span>
                              <span className="font-medium text-zinc-900 dark:text-zinc-100">{bio.residence}</span>
                            </div>
                          )}

                          {bio.phone && (
                            <div className="flex items-center gap-2">
                              <Phone className="w-4 h-4 text-zinc-400 shrink-0" />
                              <span className="text-muted-foreground text-xs w-24">Số điện thoại:</span>
                              <span className="font-medium text-zinc-900 dark:text-zinc-100">{bio.phone}</span>
                            </div>
                          )}

                          {bio.cleanBio && (
                            <div className="pt-2 border-t mt-2">
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                                <BookOpen className="w-3.5 h-3.5" /> Tiểu sử / Giới thiệu:
                              </div>
                              <p className="text-xs text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                                {bio.cleanBio}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="p-3 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border text-xs text-muted-foreground italic">
                          Chưa có thông tin giới thiệu bản thân hoặc nghề nghiệp/nơi ở.
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Membership Metadata */}
                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                  <span>Tham gia gia phả:</span>
                  <span>
                    {selectedMember.joinedAt
                      ? new Date(selectedMember.joinedAt).toLocaleDateString('vi-VN')
                      : 'Chưa có tài khoản web'}
                  </span>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 flex items-center justify-between">
                {selectedMember.personId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMember(null);
                      navigate(`/f/${ftId}/tree?focus=${selectedMember.personId}`);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <TreePine className="w-3.5 h-3.5" />
                    <span>Xem trên Cây</span>
                  </button>
                ) : <div />}

                <button
                  onClick={() => setSelectedMember(null)}
                  className="px-5 py-2 rounded-xl bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-xs font-semibold transition cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: Phân quyền thành viên (Role Management Modal) */}
      <AnimatePresence>
        {roleModalMember && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setRoleModalMember(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card w-full max-w-md rounded-3xl border shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base font-serif flex items-center gap-2">
                  <Shield className="w-5 h-5 text-sky-600" />
                  <span>Phân quyền thành viên</span>
                </h3>
                <button
                  onClick={() => setRoleModalMember(null)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-foreground cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 bg-muted/40 rounded-2xl border text-xs space-y-1">
                <p className="font-semibold text-foreground">{roleModalMember.displayName}</p>
                <p className="text-muted-foreground">Email: {roleModalMember.user?.email}</p>
                <p className="text-muted-foreground">
                  Vai trò hiện tại: <span className="font-bold">{ROLE_LABEL[roleModalMember.role] || roleModalMember.role}</span>
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  Chọn vai trò mới:
                </label>
                <div className="space-y-2">
                  {[
                    { val: 'ADMIN', label: 'Quản trị viên (ADMIN)', desc: 'Toàn quyền chỉnh sửa cây, gán nhân vật, duyệt thành viên' },
                    { val: 'EDITOR', label: 'Thành viên đóng góp (EDITOR)', desc: 'Được thêm/sửa nhân vật trên cây gia phả' },
                    { val: 'VIEWER', label: 'Thành viên xem (VIEWER)', desc: 'Chỉ được xem danh bạ và cây gia phả' },
                  ].map((item) => (
                    <label
                      key={item.val}
                      className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition ${
                        selectedNewRole === item.val
                          ? 'border-sky-500/60 bg-sky-500/5'
                          : 'hover:bg-muted/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="newRole"
                        value={item.val}
                        checked={selectedNewRole === item.val}
                        onChange={() => setSelectedNewRole(item.val as any)}
                        className="mt-0.5 text-sky-600 focus:ring-sky-500"
                      />
                      <div className="text-xs">
                        <div className="font-bold text-foreground">{item.label}</div>
                        <div className="text-muted-foreground mt-0.5">{item.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setRoleModalMember(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border hover:bg-muted cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleChangeRole}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading ? 'Đang lưu…' : 'Lưu thay đổi'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: Gán nhân vật trên cây cho thành viên (Link Person Modal) */}
      <AnimatePresence>
        {linkModalMember && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setLinkModalMember(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card w-full max-w-lg rounded-3xl border shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base font-serif flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-amber-600" />
                  <span>Gán nhân vật trên cây</span>
                </h3>
                <button
                  onClick={() => setLinkModalMember(null)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-foreground cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 bg-muted/40 rounded-2xl border text-xs space-y-1">
                <p className="font-semibold text-foreground">
                  Gán nhân vật cho: {linkModalMember.displayName}
                </p>
                <p className="text-muted-foreground">Email: {linkModalMember.user?.email}</p>
                <p className="text-amber-700 dark:text-amber-400 text-[11px]">
                  💡 Chọn một người còn sống trong cây gia phả chưa được ai kết nối tài khoản.
                </p>
              </div>

              {/* Search in Modal */}
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  value={linkSearchQuery}
                  onChange={(e) => setLinkSearchQuery(e.target.value)}
                  placeholder="Tìm tên nhân vật trong cây…"
                  className="w-full pl-9 pr-4 py-2 rounded-xl border bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              {/* Unclaimed Candidates List */}
              <div className="max-h-60 overflow-y-auto space-y-1.5 border rounded-2xl p-2 bg-muted/20">
                {availableUnclaimedPersons.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    Không tìm thấy nhân vật nào chưa liên kết phù hợp.
                  </div>
                ) : (
                  availableUnclaimedPersons.map((person) => {
                    const fullName = `${person.lastName || ''} ${person.firstName}`.trim();
                    const isSelected = selectedTargetPersonId === person.id;

                    return (
                      <div
                        key={person.id}
                        onClick={() => setSelectedTargetPersonId(person.id)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                          isSelected
                            ? 'bg-amber-500/10 border-amber-500 text-amber-900 dark:text-amber-200'
                            : 'bg-card hover:bg-muted border-border/60'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-foreground">{fullName}</div>
                          <div className="text-[11px] text-muted-foreground">
                            Đời thứ {person.generation || 1} • {person.gender === 'MALE' ? 'Nam ♂' : 'Nữ ♀'}
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-amber-600" />}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setLinkModalMember(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border hover:bg-muted cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={!selectedTargetPersonId || actionLoading}
                  onClick={handleLinkPersonSubmit}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading ? 'Đang gán…' : 'Xác nhận gán nhân vật'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 4: Xác nhận xóa thành viên (Remove Member Modal) */}
      <AnimatePresence>
        {removeModalMember && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setRemoveModalMember(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card w-full max-w-md rounded-3xl border border-red-500/30 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-3 text-red-600">
                <div className="w-10 h-10 rounded-2xl bg-red-500/10 flex items-center justify-center">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base font-serif text-foreground">
                    Xóa thành viên khỏi dòng họ?
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Xác nhận thao tác quản trị</p>
                </div>
              </div>

              <div className="p-3 bg-red-500/5 rounded-2xl border border-red-500/20 text-xs text-zinc-700 dark:text-zinc-300 space-y-2">
                <p>
                  Bạn sắp xóa tài khoản <b>{removeModalMember.displayName}</b> ({removeModalMember.user?.email}) khỏi gia phả này.
                </p>
                <p className="text-amber-800 dark:text-amber-300 font-medium">
                  🛡️ <b>Bảo toàn dữ liệu:</b> Tài khoản sẽ bị gỡ khỏi dòng họ, nhưng nhân vật (`Person`) trên cây gia phả và tài khoản người dùng vẫn được bảo toàn nguyên vẹn.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setRemoveModalMember(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border hover:bg-muted cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleRemoveMember}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-700 text-white shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading ? 'Đang xóa…' : 'Xác nhận xóa'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}