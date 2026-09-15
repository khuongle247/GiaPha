import { useCallback, useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  X,
  UserSquare2,
  Search,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  Heart,
  Users,
  Trash2,
  Link2Off,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../../services/api';
import CoupleTreeCanvas, {
  type TreeNode,
  type CoupleEdge,
  type ParentLink,
} from '../../components/family-tree/CoupleTreeCanvas';
import { useAuthStore, roleIn } from '../../services/authStore';
import { calculateMemorialInfo } from '../../utils/lunar';
import PersonSelectPicker from '../../components/family-tree/PersonSelectPicker';

interface TreeData {
  nodes: TreeNode[];
  couples: CoupleEdge[];
  parentLinks: ParentLink[];
}

export default function FtTree() {
  const { ftId } = useParams();
  const [searchParams] = useSearchParams();
  const focusParam = searchParams.get('focus');
  const navigate = useNavigate();
  const me = useAuthStore((s) => s.user);
  const updateMemberPerson = useAuthStore((s) => s.updateMemberPerson);
  const role = roleIn(me, ftId!) ?? '';
  const canEdit = ['EDITOR', 'ADMIN', 'OWNER'].includes(role);
  const currentMembership = me?.memberships?.find((m) => m.familyTree?.id === ftId);
  const hasLinkedPerson = !!currentMembership?.personId;
  const isOwner = role === 'OWNER';

  const [members, setMembers] = useState<any[]>([]);

  const [data, setData] = useState<TreeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<TreeNode | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [kinshipInfo, setKinshipInfo] = useState<{ label: string; code: string; confidence: string } | null>(null);
  const [kinshipLoading, setKinshipLoading] = useState(false);

  // New person positioning & claim state
  const [treeFatherId, setTreeFatherId] = useState('');
  const [treeMotherId, setTreeMotherId] = useState('');
  const [treeSpouseId, setTreeSpouseId] = useState('');
  const [treeSpouseStatus, setTreeSpouseStatus] = useState('MARRIED');
  const [treeClaimForMe, setTreeClaimForMe] = useState(false);
  const [treeBirthOrder, setTreeBirthOrder] = useState('');

  const treeMaleCandidates = useMemo(() => {
    if (!data?.nodes) return [];
    const males = data.nodes.filter((n) => n.gender === 'MALE');
    return males.length > 0 ? males : data.nodes;
  }, [data]);

  const treeFemaleCandidates = useMemo(() => {
    if (!data?.nodes) return [];
    const females = data.nodes.filter((n) => n.gender === 'FEMALE');
    return females.length > 0 ? females : data.nodes;
  }, [data]);

  const handleOpenAdd = () => {
    setTreeFatherId(selected?.gender === 'MALE' ? selected.id : '');
    setTreeMotherId(selected?.gender === 'FEMALE' ? selected.id : '');
    setTreeSpouseId('');
    setTreeSpouseStatus('MARRIED');
    setTreeClaimForMe(!hasLinkedPerson);
    setTreeIsDeceased(false);
    setTreeCustomGen(selected ? selected.generation + 1 : 1);
    setTreeBirthOrder('');
    reset({ firstName: '', lastName: '', gender: '', birthDate: '', deathDate: '' });
    setShowAdd(true);
  };

  // Search state
  const [query, setQuery] = useState('');
  const [matchIndex, setMatchIndex] = useState<number>(0);

  // Quản lý quan hệ Vợ/Chồng (Phase C.3)
  const [showAddSpouse, setShowAddSpouse] = useState(false);
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [spouseCandidateQuery, setSpouseCandidateQuery] = useState('');
  const [spouseStatus, setSpouseStatus] = useState('MARRIED');
  const [marriedDate, setMarriedDate] = useState('');
  const [isSubmittingSpouse, setIsSubmittingSpouse] = useState(false);

  const [spouseToRemove, setSpouseToRemove] = useState<{ spouse: TreeNode; coupleId: string } | null>(null);
  const [isDeletingSpouse, setIsDeletingSpouse] = useState(false);

  const { register, handleSubmit, reset, setValue } = useForm<any>();
  const [treeIsDeceased, setTreeIsDeceased] = useState(false);
  const [treeCustomGen, setTreeCustomGen] = useState<number>(1);

  // Tải dữ liệu cây
  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api.get(`/family-trees/${ftId}/relationships/tree-data`)
      .then((r) => {
        setData(r.data);
        setError(null);
        setSelected((prev) => {
          if (focusParam && r.data?.nodes) {
            const targeted = r.data.nodes.find((n: TreeNode) => n.id === focusParam);
            if (targeted) {
              setFocusId(targeted.id);
              return targeted;
            }
          }
          if (!prev) return null;
          return r.data.nodes.find((n: TreeNode) => n.id === prev.id) ?? prev;
        });
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Không thể tải dữ liệu gia phả.');
      })
      .finally(() => setLoading(false));
  }, [ftId, focusParam]);

  // Hỗ trợ cập nhật focus nếu focusParam thay đổi khi component đã mount
  useEffect(() => {
    if (!data?.nodes || !focusParam) return;
    const targeted = data.nodes.find((n: TreeNode) => n.id === focusParam);
    if (targeted) {
      setSelected(targeted);
      setFocusId(targeted.id);
    }
  }, [data, focusParam]);

  useEffect(() => {
    if (isOwner && ftId) {
      api.get(`/family-trees/${ftId}/members`)
        .then((res) => setMembers(res.data || []))
        .catch(() => {});
    }
  }, [isOwner, ftId]);

  const handleUnlinkTreePerson = async (memberId: string) => {
    if (!confirm('Hủy liên kết tài khoản này với node nhân vật trên cây gia phả?')) return;
    try {
      await api.patch(`/family-trees/${ftId}/members/${memberId}/link-person`, { personId: null });
      toast.success('Đã hủy liên kết nhân vật');
      load();
      if (ftId) {
        api.get(`/family-trees/${ftId}/members`).then((res) => setMembers(res.data || [])).catch(() => {});
      }
      const targetMember = members.find((m) => m.id === memberId);
      if (targetMember && targetMember.userId === me?.id) {
        updateMemberPerson(ftId!, null);
      }
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Lỗi hủy liên kết');
    }
  };

  useEffect(load, [load]);

  // Tìm kiếm đa kết quả
  const searchMatches = useMemo(() => {
    if (!data || query.trim().length < 2) return [];
    const q = query.trim().toLowerCase();
    return data.nodes.filter((n) => {
      const full = `${n.lastName || ''} ${n.firstName}`.toLowerCase();
      return full.includes(q);
    });
  }, [data, query]);

  // Cập nhật focus khi search matches thay đổi
  useEffect(() => {
    if (searchMatches.length > 0) {
      setMatchIndex(0);
      const target = searchMatches[0];
      setFocusId(target.id);
    } else {
      setFocusId(null);
    }
  }, [searchMatches]);

  // Tính toán quan hệ xưng hô đối với người xem (Phase 3 - Kinship Engine)
  useEffect(() => {
    const myPersonId = currentMembership?.personId;
    if (!selected || !myPersonId || !ftId) {
      setKinshipInfo(null);
      return;
    }

    if (selected.id === myPersonId) {
      setKinshipInfo({ label: 'Bản thân bạn', code: 'SELF', confidence: 'EXACT' });
      return;
    }

    setKinshipLoading(true);
    api
      .get(`/family-trees/${ftId}/persons/${myPersonId}/kinship/${selected.id}`)
      .then((res) => {
        setKinshipInfo(res.data);
      })
      .catch(() => {
        setKinshipInfo({ label: 'Chưa xác định', code: 'UNKNOWN', confidence: 'UNKNOWN' });
      })
      .finally(() => setKinshipLoading(false));
  }, [selected?.id, currentMembership?.personId, ftId]);

  const handleNextMatch = () => {
    if (searchMatches.length <= 1) return;
    const nextIdx = (matchIndex + 1) % searchMatches.length;
    setMatchIndex(nextIdx);
    setFocusId(searchMatches[nextIdx].id);
  };

  const handlePrevMatch = () => {
    if (searchMatches.length <= 1) return;
    const prevIdx = (matchIndex - 1 + searchMatches.length) % searchMatches.length;
    setMatchIndex(prevIdx);
    setFocusId(searchMatches[prevIdx].id);
  };

  // Quan hệ gia đình của người đang chọn (để hiển thị trong Drawer)
  const relatives = useMemo(() => {
    if (!data || !selected) return { spouses: [], children: [], parents: [] };

    // Vợ/chồng (kèm coupleId để hỗ trợ xóa trực tiếp)
    const spouses: { person: TreeNode; coupleId: string }[] = [];
    const seenCoupleIds = new Set<string>();
    for (const c of data.couples) {
      if (seenCoupleIds.has(c.id)) continue;
      if (c.partnerAId === selected.id) {
        const partner = data.nodes.find((n) => n.id === c.partnerBId);
        if (partner) {
          spouses.push({ person: partner, coupleId: c.id });
          seenCoupleIds.add(c.id);
        }
      } else if (c.partnerBId === selected.id) {
        const partner = data.nodes.find((n) => n.id === c.partnerAId);
        if (partner) {
          spouses.push({ person: partner, coupleId: c.id });
          seenCoupleIds.add(c.id);
        }
      }
    }

    // Con cái
    const childIds = new Set<string>();
    for (const pl of data.parentLinks) {
      if (pl.parentId === selected.id) childIds.add(pl.childId);
    }
    const children = Array.from(childIds)
      .map((id) => data.nodes.find((n) => n.id === id))
      .filter(Boolean) as TreeNode[];

    // Cha mẹ
    const parentIds = new Set<string>();
    for (const pl of data.parentLinks) {
      if (pl.childId === selected.id) parentIds.add(pl.parentId);
    }
    const parents = Array.from(parentIds)
      .map((id) => data.nodes.find((n) => n.id === id))
      .filter(Boolean) as TreeNode[];

    return { spouses, children, parents };
  }, [data, selected]);

  // Ngữ cảnh anh chị em (Sibling Context - Phase 2)
  const siblingContext = useMemo(() => {
    if (!data || !selected) {
      return { siblings: [] as TreeNode[], hasDuplicateBirthOrder: false, message: '' };
    }

    // 1. Tìm tập cha mẹ của người đang chọn
    const parentIds = data.parentLinks
      .filter((pl) => pl.childId === selected.id)
      .map((pl) => pl.parentId);

    if (parentIds.length === 0) {
      return {
        siblings: [] as TreeNode[],
        hasDuplicateBirthOrder: false,
        message: 'Chưa có thông tin cha mẹ',
      };
    }

    if (parentIds.length > 2) {
      return {
        siblings: [] as TreeNode[],
        hasDuplicateBirthOrder: false,
        message: 'Không xác định được nhóm anh chị em',
      };
    }

    const targetParentSet = new Set(parentIds);

    // 2. Thu thập các cha mẹ của tất cả các con trong cây
    const childToParents = new Map<string, Set<string>>();
    for (const pl of data.parentLinks) {
      if (!childToParents.has(pl.childId)) {
        childToParents.set(pl.childId, new Set<string>());
      }
      childToParents.get(pl.childId)!.add(pl.parentId);
    }

    // 3. Lọc những đứa con thuộc cùng nhóm cha mẹ (không có cha mẹ ngoại lai)
    const validSiblingIds: string[] = [];
    for (const [cId, pSet] of childToParents.entries()) {
      let hasForeignParent = false;
      for (const p of pSet) {
        if (!targetParentSet.has(p)) {
          hasForeignParent = true;
          break;
        }
      }
      if (hasForeignParent) continue;

      let sharesParent = false;
      for (const p of pSet) {
        if (targetParentSet.has(p)) {
          sharesParent = true;
          break;
        }
      }
      if (sharesParent) {
        validSiblingIds.push(cId);
      }
    }

    // Lấy node tương ứng từ data.nodes
    const siblingNodes = validSiblingIds
      .map((id) => data.nodes.find((n) => n.id === id))
      .filter(Boolean) as TreeNode[];

    // Sắp xếp:
    // 1. birthOrder != null tăng dần (1, 2, 3...)
    // 2. birthOrder == null đưa xuống cuối
    // 3. Nếu cùng birthOrder, không sửa dữ liệu, sort theo birthDate hoặc id
    const sorted = [...siblingNodes].sort((a, b) => {
      if (a.birthOrder != null && b.birthOrder != null) {
        if (a.birthOrder !== b.birthOrder) {
          return a.birthOrder - b.birthOrder;
        }
        if (a.birthDate && b.birthDate) {
          return new Date(a.birthDate).getTime() - new Date(b.birthDate).getTime();
        }
        return a.id.localeCompare(b.id);
      }
      if (a.birthOrder != null && b.birthOrder == null) return -1;
      if (a.birthOrder == null && b.birthOrder != null) return 1;

      if (a.birthDate && b.birthDate) {
        return new Date(a.birthDate).getTime() - new Date(b.birthDate).getTime();
      }
      return a.id.localeCompare(b.id);
    });

    // Kiểm tra trùng lặp birthOrder
    const orderCounts = new Map<number, number>();
    for (const s of sorted) {
      if (s.birthOrder != null) {
        orderCounts.set(s.birthOrder, (orderCounts.get(s.birthOrder) || 0) + 1);
      }
    }
    const hasDuplicateBirthOrder = Array.from(orderCounts.values()).some((c) => c > 1);

    return {
      siblings: sorted,
      hasDuplicateBirthOrder,
      message: hasDuplicateBirthOrder ? 'Có nhiều người đang cùng thứ tự sinh.' : '',
    };
  }, [data, selected]);

  // Lọc danh sách ứng viên có thể thêm làm vợ/chồng (loại bỏ chính mình và vợ/chồng hiện tại)
  const existingSpouseIds = useMemo(() => {
    return new Set(relatives.spouses.map((s) => s.person.id));
  }, [relatives.spouses]);

  const spouseCandidates = useMemo(() => {
    if (!data || !selected) return [];
    const q = spouseCandidateQuery.trim().toLowerCase();
    return data.nodes.filter((n) => {
      if (n.id === selected.id) return false;
      if (existingSpouseIds.has(n.id)) return false;
      if (q.length > 0) {
        const full = `${n.lastName || ''} ${n.firstName}`.toLowerCase();
        return full.includes(q);
      }
      return true;
    });
  }, [data, selected, existingSpouseIds, spouseCandidateQuery]);

  // Đóng modal khi nhấn Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (spouseToRemove) {
          setSpouseToRemove(null);
        } else if (showAddSpouse) {
          setShowAddSpouse(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [spouseToRemove, showAddSpouse]);

  const addPerson = async (d: any) => {
    try {
      const parentIds = [treeFatherId, treeMotherId].filter(Boolean);
      const payload: any = {
        firstName: d.firstName,
        lastName: d.lastName || undefined,
        gender: d.gender || undefined,
        generation: treeCustomGen ? Number(treeCustomGen) : undefined,
        birthDate: d.birthDate || undefined,
        deathDate: treeIsDeceased ? (d.deathDate || undefined) : undefined,
      };
      if (treeBirthOrder.trim() !== '') {
        const bo = parseInt(treeBirthOrder, 10);
        if (isNaN(bo) || bo < 1 || bo > 100) {
          toast.error('Thứ tự sinh phải là số nguyên từ 1 đến 100');
          return;
        }
        payload.birthOrder = bo;
      } else {
        payload.birthOrder = null;
      }
      if (parentIds.length > 0) payload.parentIds = parentIds;
      if (treeSpouseId) {
        payload.spouseId = treeSpouseId;
        payload.spouseStatus = treeSpouseStatus;
      }
      if (treeClaimForMe) {
        payload.claimForMe = true;
      }
      const res = await api.post(`/family-trees/${ftId}/persons`, payload);
      toast.success('Đã thêm nhân vật thành công');
      if (treeClaimForMe && res.data?.id) {
        updateMemberPerson(ftId!, res.data.id, res.data);
      }
      reset();
      setShowAdd(false);
      load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Có lỗi xảy ra khi thêm nhân vật');
    }
  };

  const handleAddSpouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingSpouse || !selected || !selectedCandidateId) return;

    setIsSubmittingSpouse(true);
    try {
      await api.post(`/family-trees/${ftId}/relationships`, {
        type: 'SPOUSE',
        partnerAId: selected.id,
        partnerBId: selectedCandidateId,
        spouseStatus: spouseStatus || undefined,
        marriedDate: marriedDate || undefined,
      });
      toast.success('Đã thêm quan hệ vợ chồng thành công');
      setShowAddSpouse(false);
      setSelectedCandidateId('');
      setSpouseCandidateQuery('');
      setSpouseStatus('MARRIED');
      setMarriedDate('');
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi thêm quan hệ vợ chồng');
    } finally {
      setIsSubmittingSpouse(false);
    }
  };

  const handleRemoveSpouse = async () => {
    if (isDeletingSpouse || !spouseToRemove) return;

    setIsDeletingSpouse(true);
    try {
      await api.delete(`/family-trees/${ftId}/relationships/${spouseToRemove.coupleId}`);
      toast.success('Đã xóa quan hệ vợ chồng thành công');
      setSpouseToRemove(null);
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi xóa quan hệ');
    } finally {
      setIsDeletingSpouse(false);
    }
  };

  // Trạng thái Loading
  if (loading && !data) {
    return (
      <div className="p-16 flex flex-col items-center justify-center min-h-[400px] text-center space-y-3">
        <div className="relative w-14 h-14 mx-auto">
          <div className="absolute inset-0 rounded-xl border-2 border-amber-500/20 border-t-amber-600 animate-spin" />
          <div className="absolute inset-1 rounded-lg overflow-hidden bg-card border border-amber-500/30">
            <img src="/Logo_GiaPha.png" alt="Loading" className="w-full h-full object-cover animate-pulse" />
          </div>
        </div>
        <div>
          <p className="text-sm font-bold font-serif text-foreground">Đang tải cây gia phả…</p>
          <p className="text-xs text-muted-foreground mt-1">Đang đồng bộ thứ bậc thế hệ và các mối quan hệ</p>
        </div>
      </div>
    );
  }

  // Trạng thái Error với Retry
  if (error && !data) {
    return (
      <div className="p-8 max-w-md mx-auto my-12 text-center border rounded-2xl bg-card shadow-sm">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold font-serif mb-1">Không thể tải cây gia phả</h2>
        <p className="text-xs text-muted-foreground mb-4 leading-relaxed">{error}</p>
        <button
          onClick={load}
          className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 shadow hover:opacity-90 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Thử lại
        </button>
      </div>
    );
  }

  const currentMatch = searchMatches[matchIndex] ?? null;

  return (
    <div className="p-3 sm:p-4 md:p-6 relative">
      {/* Header điều hướng & Tìm kiếm */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div className="flex items-center gap-2">
          <h1 className="text-base sm:text-lg font-bold font-serif tracking-tight flex items-center gap-1.5">
            🌳 <span>Cây gia phả</span>
          </h1>
          {data && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-muted-foreground font-medium">
              {data.nodes.length} thành viên
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {/* Thanh tìm kiếm với match counter */}
          <div className="relative flex items-center">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm kiếm thành viên…"
              aria-label="Tìm kiếm thành viên trong gia phả"
              className="pl-8 pr-16 py-1.5 rounded-xl border bg-card text-xs w-44 sm:w-56 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition"
            />

            {/* Bộ đếm kết quả tìm kiếm */}
            {query.trim().length >= 2 && (
              <div className="absolute right-1.5 flex items-center gap-0.5 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-[10px] text-zinc-500 font-mono">
                {searchMatches.length > 0 ? (
                  <>
                    <span>{matchIndex + 1}/{searchMatches.length}</span>
                    <button
                      onClick={handlePrevMatch}
                      title="Kết quả trước"
                      aria-label="Kết quả trước"
                      className="hover:text-foreground ml-0.5"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <button
                      onClick={handleNextMatch}
                      title="Kết quả tiếp"
                      aria-label="Kết quả tiếp"
                      className="hover:text-foreground"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </>
                ) : (
                  <span className="text-red-400">0</span>
                )}
              </div>
            )}
          </div>

          {/* Nút thêm người */}
          {canEdit && (
            <button
              onClick={handleOpenAdd}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm transition"
            >
              <UserSquare2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Thêm người</span>
            </button>
          )}
        </div>
      </div>

      {/* Vùng Canvas hiển thị cây */}
      <CoupleTreeCanvas
        nodes={data?.nodes ?? []}
        couples={data?.couples ?? []}
        parentLinks={data?.parentLinks ?? []}
        selectedId={selected?.id ?? null}
        highlightId={currentMatch?.id ?? null}
        focusId={focusId}
        onPersonClick={(id) => {
          const person = data?.nodes.find((n) => n.id === id) ?? null;
          setSelected(person);
          setFocusId(id);
        }}
        onAddPersonClick={handleOpenAdd}
      />

      {/* Drawer chi tiết nhân vật (Side panel) */}
      {selected && (
        <aside
          role="dialog"
          aria-label={`Chi tiết nhân vật ${selected.firstName}`}
          className="fixed right-0 top-0 h-full w-full sm:w-[380px] z-50 bg-card/95 backdrop-blur-md border-l shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-right duration-200"
        >
          <button
            onClick={() => setSelected(null)}
            title="Đóng bảng chi tiết"
            aria-label="Đóng"
            className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5 mt-2">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold shadow-inner ${
                selected.gender === 'FEMALE'
                  ? 'bg-pink-100 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400'
                  : 'bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400'
              }`}
            >
              {selected.firstName[0]}
            </div>
            <div>
              <h2 className="text-lg font-bold font-serif leading-tight">
                {(selected.lastName || '') + ' ' + selected.firstName}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <span className="text-xs text-muted-foreground font-medium">
                  Đời thứ {selected.generation}
                </span>
                <span className="text-zinc-300 dark:text-zinc-600">·</span>
                {selected.birthOrder != null ? (
                  <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-500/30">
                    Thứ {selected.birthOrder}
                  </span>
                ) : (
                  <span className="text-[11px] text-muted-foreground italic bg-zinc-100 dark:bg-zinc-800/60 px-2 py-0.5 rounded-md">
                    Thứ: Chưa xác định
                  </span>
                )}
                {selected.deathDate && (
                  <>
                    <span className="text-zinc-300 dark:text-zinc-600">·</span>
                    <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">† đã mất</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Quan hệ với bạn (Phase 3 - Kinship Engine) */}
          {hasLinkedPerson && currentMembership?.personId && (
            <div className="mt-3 p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                <span>🤝</span> Quan hệ với bạn:
              </span>
              {kinshipLoading ? (
                <span className="text-muted-foreground animate-pulse font-medium">Đang tính…</span>
              ) : (
                <span className="font-bold text-purple-900 dark:text-purple-200 capitalize">
                  {kinshipInfo?.label || 'Chưa xác định'}
                </span>
              )}
            </div>
          )}

          {/* Thông tin ngày sinh / ngày mất & Âm lịch */}
          <div className="mt-5 space-y-2 text-xs text-zinc-600 dark:text-zinc-300 border-t pt-4">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Ngày tháng năm sinh:</span>
              <span className="font-semibold text-foreground">
                {selected.birthDate
                  ? new Date(selected.birthDate).toLocaleDateString('vi-VN')
                  : 'Chưa cập nhật'}
              </span>
            </div>

            {selected.deathDate ? (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Ngày tháng năm mất:</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <span>†</span> {new Date(selected.deathDate).toLocaleDateString('vi-VN')}
                  </span>
                </div>

                {/* Âm lịch & Chu kỳ đám giỗ 2 ngày */}
                {(() => {
                  const mem = calculateMemorialInfo({
                    id: selected.id,
                    firstName: selected.firstName,
                    lastName: selected.lastName,
                    deathDate: selected.deathDate,
                  });
                  if (!mem) return null;
                  return (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="text-[11px] font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wider flex items-center gap-1.5">
                          <span>🕯️</span> Chu kỳ đám giỗ 2 ngày Âm lịch
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold">
                          {mem.statusText}
                        </span>
                      </div>
                      <div className="space-y-1.5 pt-1 border-t border-amber-500/20">
                        <div className="space-y-0.5">
                          <div className="flex justify-between items-center text-amber-900 dark:text-amber-200 font-medium">
                            <span>1️⃣ Lễ Tiên Thường (Ngày Dưới):</span>
                            <span className="font-bold text-amber-800 dark:text-amber-300">{mem.day1LunarText}</span>
                          </div>
                          <div className="text-[11px] text-muted-foreground flex justify-between">
                            <span>Năm nay (Dương lịch):</span>
                            <span>{mem.day1SolarFormatted}</span>
                          </div>
                        </div>

                        <div className="space-y-0.5 pt-1 border-t border-amber-500/10">
                          <div className="flex justify-between items-center text-rose-900 dark:text-rose-200 font-medium">
                            <span>2️⃣ Lễ Chính Kỵ (Đúng Ngày Mất):</span>
                            <span className="font-bold text-rose-700 dark:text-rose-400">{mem.day2LunarText}</span>
                          </div>
                          <div className="text-[11px] text-muted-foreground flex justify-between">
                            <span>Năm nay (Dương lịch):</span>
                            <span>{mem.day2SolarFormatted}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </>
            ) : (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Tình trạng:</span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400">Còn sống</span>
              </div>
            )}

            {/* Trạng thái tài khoản */}
            <div className="flex justify-between items-center pt-1 border-t border-border/40">
              <span className="text-muted-foreground">Liên kết tài khoản:</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  selected.accountStatus === 'CLAIMED'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                    : 'bg-zinc-500/10 text-zinc-500 border border-zinc-500/20'
                }`}
              >
                {selected.accountStatus === 'CLAIMED' ? '✔ Đã liên kết' : 'Chưa liên kết'}
              </span>
            </div>

            {/* Thông tin tài khoản liên kết & Nút gỡ gán cho OWNER */}
            {selected.accountStatus === 'CLAIMED' && isOwner && (() => {
              const linkedMember = members.find((m) => m.personId === selected.id);
              if (!linkedMember) return null;
              return (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2 mt-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs text-emerald-950 dark:text-emerald-200">
                      Tài khoản: <b>{linkedMember.user?.fullName || linkedMember.user?.email}</b>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUnlinkTreePerson(linkedMember.id)}
                      className="px-2.5 py-1 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                      title="Gỡ gán nhân vật này khỏi tài khoản thành viên"
                    >
                      <Link2Off className="w-3.5 h-3.5" /> Gỡ gán nhân vật
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Tiểu sử / Ghi chú */}
            {(selected as any).bio && (
              <div className="pt-2 border-t border-border/40 space-y-1">
                <span className="text-muted-foreground block text-[11px] font-semibold">Tiểu sử / Ghi chú:</span>
                <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed bg-muted/40 p-2.5 rounded-xl border">
                  {(selected as any).bio}
                </p>
              </div>
            )}

            {canEdit && (
              <button
                onClick={() => navigate(`/f/${ftId}/persons?focus=${selected.id}`)}
                className="w-full mt-2 py-2 px-3 rounded-xl bg-amber-600/10 hover:bg-amber-600/20 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <UserSquare2 className="w-3.5 h-3.5" /> Chỉnh sửa thông tin & vị trí nhân vật
              </button>
            )}
          </div>

          {/* Quan hệ gia đình nhanh (Quick Jump) */}
          <div className="mt-5 space-y-4 border-t pt-4">
            {/* Vợ / Chồng (Phase C.3) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                  <Heart className="w-3 h-3 text-amber-500" /> Vợ / Chồng ({relatives.spouses.length})
                </p>
                {canEdit && (
                  <button
                    onClick={() => {
                      setSelectedCandidateId('');
                      setSpouseCandidateQuery('');
                      setShowAddSpouse(true);
                    }}
                    className="text-[11px] font-semibold text-amber-600 hover:text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-0.5"
                  >
                    + Thêm vợ/chồng
                  </button>
                )}
              </div>
              {relatives.spouses.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {relatives.spouses.map(({ person: sp, coupleId }) => (
                    <div
                      key={coupleId}
                      className="inline-flex items-center rounded-lg text-xs bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 overflow-hidden shadow-xs"
                    >
                      <button
                        onClick={() => {
                          setSelected(sp);
                          setFocusId(sp.id);
                        }}
                        className="px-2.5 py-1 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition text-left"
                        title={`Xem chi tiết ${sp.firstName}`}
                      >
                        {(sp.lastName || '') + ' ' + sp.firstName}
                      </button>
                      {canEdit && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSpouseToRemove({ spouse: sp, coupleId });
                          }}
                          className="px-1.5 py-1 text-amber-600 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition border-l border-amber-200 dark:border-amber-800"
                          title="Xóa quan hệ vợ chồng"
                          aria-label={`Xóa quan hệ vợ chồng với ${sp.firstName}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground italic">Chưa có thông tin vợ / chồng</p>
              )}
            </div>

            {/* Anh chị em (Phase 2 - Sibling Context) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                  <Users className="w-3 h-3 text-purple-500" /> Anh chị em ({siblingContext.siblings.length})
                </p>
                {siblingContext.hasDuplicateBirthOrder && (
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                    ⚠️ Có nhiều người cùng thứ tự sinh
                  </span>
                )}
              </div>

              {siblingContext.message && siblingContext.siblings.length === 0 ? (
                <p className="text-[11px] text-muted-foreground italic">{siblingContext.message}</p>
              ) : siblingContext.siblings.length > 0 ? (
                <div className="space-y-1">
                  {siblingContext.siblings.map((sib) => {
                    const isSelf = sib.id === selected.id;
                    const label = sib.birthOrder != null ? `Thứ ${sib.birthOrder}` : 'Chưa xác định';
                    const name = (sib.lastName || '') + ' ' + sib.firstName;

                    return (
                      <button
                        key={sib.id}
                        onClick={() => {
                          setSelected(sib);
                          setFocusId(sib.id);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition text-left ${
                          isSelf
                            ? 'bg-purple-500/15 text-purple-900 dark:text-purple-200 border border-purple-500/30 font-bold'
                            : 'hover:bg-muted/60 text-foreground border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                              sib.birthOrder != null
                                ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
                            }`}
                          >
                            {label}
                          </span>
                          <span className="break-words text-left">{name}</span>
                        </span>
                        {isSelf && (
                          <span className="text-[10px] text-purple-600 dark:text-purple-400 font-medium shrink-0 ml-1">
                            (Đang xem)
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground italic">Chưa có thông tin anh chị em</p>
              )}
            </div>

            {/* Con cái */}
            {relatives.children.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1 mb-1.5">
                  <Users className="w-3 h-3 text-blue-500" /> Con cái ({relatives.children.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {relatives.children.map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => {
                        setSelected(ch);
                        setFocusId(ch.id);
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition"
                    >
                      {(ch.lastName || '') + ' ' + ch.firstName}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tiểu sử */}
          {selected.bio && (
            <div className="mt-5 border-t pt-4">
              <h3 className="text-xs font-semibold text-muted-foreground mb-1.5">Tiểu sử & Ghi chú</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-xl">
                {selected.bio}
              </p>
            </div>
          )}

          {/* Nút sửa hồ sơ */}
          {role !== 'VIEWER' && (
            <div className="mt-6 pt-4 border-t">
              <button
                onClick={() => {
                  setSelected(null);
                  navigate(`/f/${ftId}/persons?focus=${selected.id}`);
                }}
                className="w-full py-2 rounded-xl border text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 transition text-center inline-block"
              >
                ✎ Sửa hồ sơ chi tiết tại tab Nhân vật
              </button>
            </div>
          )}
        </aside>
      )}

      {/* Modal thêm người */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAdd(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit(addPerson)}
            className="bg-card w-full max-w-lg rounded-3xl border p-6 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-bold font-serif text-lg">Thêm nhân vật mới</h3>
            <input
              {...register('firstName', { required: true })}
              placeholder="Tên đệm & tên *"
              required
              className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <input
              {...register('lastName')}
              placeholder="Họ (bỏ trống = họ của gia phả)"
              className="w-full px-3 py-2 rounded-xl border bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
              <div>
                <label className="block text-xs font-semibold mb-1">Giới tính</label>
                <select
                  {...register('gender')}
                  defaultValue=""
                  className="w-full px-2.5 py-2 rounded-xl border bg-transparent text-xs"
                >
                  <option value="">Giới tính…</option>
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Ngày tháng năm sinh</label>
                <input
                  {...register('birthDate')}
                  type="date"
                  className="w-full px-2.5 py-2 rounded-xl border bg-transparent text-xs"
                />
              </div>
            </div>

            {/* Tình trạng mất / còn sống */}
            <div className="p-3 rounded-xl bg-muted/40 border space-y-2 text-left">
              <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-foreground/80 hover:text-foreground">
                <input
                  type="checkbox"
                  checked={treeIsDeceased}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setTreeIsDeceased(checked);
                    if (!checked) {
                      setValue('deathDate', '');
                    }
                  }}
                  className="w-4 h-4 rounded border-border text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span>Đã mất</span>
              </label>

              {treeIsDeceased && (
                <div className="pt-2 border-t border-border/50 animate-in fade-in duration-200">
                  <label className="block text-xs font-semibold mb-1 text-muted-foreground">
                    Ngày tháng năm mất
                  </label>
                  <input
                    {...register('deathDate')}
                    type="date"
                    className="w-full px-2.5 py-2 rounded-xl border bg-transparent text-xs"
                  />
                </div>
              )}
            </div>

            {/* Vị trí trong gia phả */}
            <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-3 text-left">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                🌳 Vị trí trong gia phả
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
                    value={treeCustomGen}
                    onChange={(e) => setTreeCustomGen(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-24 px-2.5 py-1.5 rounded-xl border bg-transparent text-xs font-bold text-emerald-800 dark:text-emerald-300"
                    required
                  />
                  <span className="text-[11px] text-muted-foreground">
                    (Con sẽ lớn hơn cha mẹ 1 đời)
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
                    value={treeBirthOrder}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === '') setTreeBirthOrder('');
                      else {
                        const num = parseInt(v, 10);
                        if (!isNaN(num)) setTreeBirthOrder(String(num));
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
                  value={treeFatherId}
                  onChange={(val, f) => {
                    setTreeFatherId(val);
                    if (f?.generation) setTreeCustomGen(f.generation + 1);
                  }}
                  candidates={treeMaleCandidates}
                  targetGen={treeCustomGen}
                  placeholder="— Không chọn / Gốc phả —"
                  emptyLabel="— Không chọn / Gốc phả —"
                />

                <PersonSelectPicker
                  label="Mẹ (Thế hệ trước)"
                  value={treeMotherId}
                  onChange={(val, m) => {
                    setTreeMotherId(val);
                    if (m?.generation && (!treeFatherId || m.generation >= treeCustomGen - 1)) {
                      setTreeCustomGen(m.generation + 1);
                    }
                  }}
                  candidates={treeFemaleCandidates}
                  targetGen={treeCustomGen}
                  placeholder="— Không chọn —"
                  emptyLabel="— Không chọn —"
                />
              </div>

              {/* Người phối ngẫu */}
              <div className="border-t border-emerald-500/10 pt-2.5 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <PersonSelectPicker
                      label="Vợ / Chồng (Phối ngẫu)"
                      value={treeSpouseId}
                      onChange={(val, sp) => {
                        setTreeSpouseId(val);
                        if (sp?.generation && !treeFatherId && !treeMotherId) {
                          setTreeCustomGen(sp.generation);
                        }
                      }}
                      candidates={data?.nodes || []}
                      targetGen={treeCustomGen}
                      placeholder="— Không chọn phối ngẫu —"
                      emptyLabel="— Không chọn phối ngẫu —"
                    />
                  </div>

                  {treeSpouseId && (
                    <div>
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                        Tình trạng hôn nhân
                      </label>
                      <select
                        value={treeSpouseStatus}
                        onChange={(e) => setTreeSpouseStatus(e.target.value)}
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

              {/* Tùy chọn gán cho bản thân nếu tài khoản chưa có node */}
              {!hasLinkedPerson && (
                <div className="border-t border-emerald-500/10 pt-2.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={treeClaimForMe}
                      onChange={(e) => setTreeClaimForMe(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                      Gán nhân vật này là hồ sơ của tôi (Tôi là nhân vật này)
                    </span>
                  </label>
                  <p className="text-[11px] text-muted-foreground ml-6 mt-0.5">
                    Tài khoản của bạn sẽ được liên kết trực tiếp với node này trên cây gia phả.
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="flex-1 py-2.5 rounded-xl border font-semibold text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 transition"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow transition"
              >
                Lưu nhân vật
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal thêm quan hệ vợ / chồng (Phase C.3) */}
      {showAddSpouse && selected && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isSubmittingSpouse && setShowAddSpouse(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddSpouse}
            className="bg-card w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold font-serif text-base flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-amber-500" />
                Thêm vợ / chồng cho {(selected.lastName || '') + ' ' + selected.firstName}
              </h3>
              <button
                type="button"
                disabled={isSubmittingSpouse}
                onClick={() => setShowAddSpouse(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tìm kiếm người phối ngẫu trong phả hệ */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Chọn người phối ngẫu từ phả hệ *
              </label>
              <input
                type="text"
                placeholder="Lọc theo tên thành viên…"
                value={spouseCandidateQuery}
                onChange={(e) => setSpouseCandidateQuery(e.target.value)}
                disabled={isSubmittingSpouse}
                className="w-full px-3 py-1.5 rounded-xl border bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
              <div className="max-h-40 overflow-y-auto border rounded-xl divide-y text-xs mt-1">
                {spouseCandidates.length === 0 ? (
                  <p className="p-3 text-center text-muted-foreground italic text-[11px]">
                    Không tìm thấy thành viên phù hợp
                  </p>
                ) : (
                  spouseCandidates.map((cand) => (
                    <label
                      key={cand.id}
                      className={`flex items-center justify-between p-2.5 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition ${
                        selectedCandidateId === cand.id ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="spouseCandidate"
                          value={cand.id}
                          checked={selectedCandidateId === cand.id}
                          onChange={() => setSelectedCandidateId(cand.id)}
                          disabled={isSubmittingSpouse}
                          className="text-amber-600 focus:ring-amber-500"
                        />
                        <div>
                          <span className="font-semibold">{(cand.lastName || '') + ' ' + cand.firstName}</span>
                          <span className="text-[10px] text-muted-foreground ml-1.5">
                            (Đời {cand.generation} · {cand.gender === 'FEMALE' ? 'Nữ' : cand.gender === 'MALE' ? 'Nam' : 'Khác'})
                          </span>
                        </div>
                      </div>
                      {cand.birthDate && (
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {new Date(cand.birthDate).getFullYear()}
                        </span>
                      )}
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* Trạng thái hôn nhân & ngày kết hôn */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Tình trạng</label>
                <select
                  value={spouseStatus}
                  onChange={(e) => setSpouseStatus(e.target.value)}
                  disabled={isSubmittingSpouse}
                  className="w-full px-2.5 py-1.5 rounded-xl border bg-transparent text-xs"
                >
                  <option value="MARRIED">Đã kết hôn</option>
                  <option value="DIVORCED">Ly hôn</option>
                  <option value="WIDOWED">Góa</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Ngày kết hôn</label>
                <input
                  type="date"
                  value={marriedDate}
                  onChange={(e) => setMarriedDate(e.target.value)}
                  disabled={isSubmittingSpouse}
                  className="w-full px-2 py-1.5 rounded-xl border bg-transparent text-xs"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={isSubmittingSpouse}
                onClick={() => setShowAddSpouse(false)}
                className="flex-1 py-2 rounded-xl border font-semibold text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 transition disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmittingSpouse || !selectedCandidateId}
                className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow transition disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                {isSubmittingSpouse ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Đang lưu…
                  </>
                ) : (
                  'Lưu quan hệ'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal xác nhận xóa quan hệ vợ / chồng (Phase C.3) */}
      {spouseToRemove && selected && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isDeletingSpouse && setSpouseToRemove(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-card w-full max-w-sm rounded-2xl border p-5 space-y-3.5 shadow-xl animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
              <div className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-950/50 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm">Xóa quan hệ vợ chồng</h3>
                <p className="text-[11px] text-muted-foreground">Xác nhận gỡ liên kết trong phả hệ</p>
              </div>
            </div>

            <p className="text-xs text-foreground leading-relaxed">
              Bạn có chắc muốn xóa mối quan hệ vợ / chồng giữa{' '}
              <strong className="text-primary font-semibold">
                {(selected.lastName || '') + ' ' + selected.firstName}
              </strong>{' '}
              và{' '}
              <strong className="text-primary font-semibold">
                {(spouseToRemove.spouse.lastName || '') + ' ' + spouseToRemove.spouse.firstName}
              </strong>{' '}
              không?
            </p>

            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-300">
              ⚠️ Thao tác này chỉ xóa đường liên kết quan hệ trong cây gia phả. <strong>Hồ sơ của cả hai người đều được giữ nguyên.</strong>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={isDeletingSpouse}
                onClick={() => setSpouseToRemove(null)}
                className="flex-1 py-2 rounded-xl border font-semibold text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 transition disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isDeletingSpouse}
                onClick={handleRemoveSpouse}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs shadow transition disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                {isDeletingSpouse ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Đang xóa…
                  </>
                ) : (
                  'Xóa quan hệ'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}