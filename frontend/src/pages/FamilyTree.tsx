import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { GitBranch, Users, Heart, Info, X, ChevronDown, ChevronRight, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';

interface Member {
  id: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  deathDate?: string;
  gender?: string;
  bio?: string;
  avatar?: string;
  parentId?: string;
  generation?: number;
  children?: Member[];
}

export default function FamilyTree() {
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  // React Query Fetch members
  const { data: members = [], isLoading } = useQuery({
    queryKey: ['members'],
    queryFn: async () => {
      const res = await api.get('/members');
      return res.data as Member[];
    },
    onSuccess: (data) => {
      // Auto-expand the roots on initial load
      const roots = data.filter(m => !m.parentId);
      if (roots.length > 0) {
        setExpandedNodes(new Set(roots.map(r => r.id)));
      }
    }
  });

  // Client-side tree construction
  const buildTree = (list: Member[]): Member[] => {
    const map: Record<string, Member & { children: Member[] }> = {};
    const roots: Member[] = [];

    // Initialize all map entries
    list.forEach(m => {
      map[m.id] = { ...m, children: [] };
    });

    // Populate children lists and roots list
    list.forEach(m => {
      const mapped = map[m.id];
      if (m.parentId && map[m.parentId]) {
        map[m.parentId].children.push(mapped);
      } else {
        roots.push(mapped);
      }
    });

    return roots;
  };

  const tree = useMemo(() => buildTree(members), [members]);

  const getGenderIcon = (gender?: string) => {
    if (gender === 'MALE') return '♂';
    if (gender === 'FEMALE') return '♀';
    return '⚧';
  };

  const getGenderBorder = (gender?: string) => {
    if (gender === 'MALE') return 'border-blue-200 dark:border-blue-800/40 bg-blue-50/20 dark:bg-blue-950/10 text-blue-650 dark:text-blue-400';
    if (gender === 'FEMALE') return 'border-rose-200 dark:border-rose-800/40 bg-rose-50/20 dark:bg-rose-950/10 text-rose-650 dark:text-rose-400';
    return 'border-purple-200 dark:border-purple-800/40 bg-purple-50/20 dark:bg-purple-950/10 text-purple-650 dark:text-purple-400';
  };

  const getGenderNodeColor = (gender?: string) => {
    if (gender === 'MALE') return 'from-blue-500 to-blue-600';
    if (gender === 'FEMALE') return 'from-rose-500 to-rose-600';
    return 'from-purple-500 to-purple-600';
  };

  const getGenderBadgeColor = (gender?: string) => {
    if (gender === 'MALE') return 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30';
    if (gender === 'FEMALE') return 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30';
    return 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900/30';
  };

  const getInitials = (firstName: string, lastName: string) => {
    return (lastName.charAt(0) + firstName.charAt(0)).toUpperCase();
  };

  const toggleNode = (id: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderTreeNode = (member: Member, level: number = 0, isLast: boolean = true) => {
    const hasChildren = member.children && member.children.length > 0;
    const isExpanded = expandedNodes.has(member.id);

    return (
      <div key={member.id} className="relative text-left">
        {/* Horizontal & Vertical connector lines */}
        {level > 0 && (
          <div className="absolute left-[-40px] top-0 bottom-0 w-[40px] pointer-events-none z-10">
            {/* Vertical line: from top of row to the vertical center of the card (38px) */}
            <div className="absolute left-0 top-0 h-[38px] w-[1.5px] bg-zinc-300 dark:bg-zinc-700" />
            {/* Vertical line continuation: from vertical center of card to bottom of outer div (only if not last child) */}
            {!isLast && (
              <div className="absolute left-0 top-[38px] bottom-0 w-[1.5px] bg-zinc-300 dark:bg-zinc-700" />
            )}
            {/* Horizontal line: from vertical line to card */}
            <div className="absolute left-0 top-[38px] w-full h-[1.5px] bg-zinc-300 dark:bg-zinc-700" />
          </div>
        )}

        <div className="relative flex items-center py-2">
          {/* Node card */}
          <div
            className={`relative group cursor-pointer rounded-2xl border ${getGenderBorder(member.gender)} 
              p-3 pr-10 shadow-[0_2px_8px_-3px_rgba(0,0,0,0.03)] dark:shadow-none min-w-[210px]
              hover:scale-102 hover:shadow-md transition-all duration-200`}
            onClick={() => setSelectedMember(member)}
          >
            <div className="flex items-center gap-3">
              {/* Avatar thumbnail */}
              {member.avatar ? (
                <img
                  src={member.avatar}
                  alt={`${member.lastName} ${member.firstName}`}
                  className="w-9 h-9 rounded-xl object-cover border border-zinc-200 dark:border-zinc-800 shadow-sm"
                />
              ) : (
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${getGenderNodeColor(member.gender)} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
                  {getInitials(member.firstName, member.lastName)}
                </div>
              )}
              
              <div>
                <p className="font-bold text-zinc-900 dark:text-white leading-tight text-xs">
                  {member.lastName} {member.firstName}
                </p>
                {member.birthDate && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {new Date(member.birthDate).getFullYear()}
                    {member.deathDate ? ` - ${new Date(member.deathDate).getFullYear()}` : ''}
                  </p>
                )}
              </div>
            </div>

            {/* Expand/collapse trigger for children */}
            {hasChildren && (
              <button
                onClick={(e) => { e.stopPropagation(); toggleNode(member.id); }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 text-zinc-400 dark:text-zinc-500 hover:text-zinc-650 transition-all"
              >
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {/* Hover visual highlight */}
            <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <Info className="w-3 h-3 text-primary" />
            </div>
          </div>
        </div>

        {/* Nested Children list */}
        {hasChildren && isExpanded && (
          <div className="relative ml-5 pl-5">
            {member.children!.map((child, idx) => 
              renderTreeNode(child, level + 1, idx === member.children!.length - 1)
            )}
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-background text-foreground animate-pulse">
        <div className="text-center space-y-4">
          <div className="relative mx-auto w-12 h-12">
            <div className="absolute inset-0 rounded-full border-2 border-zinc-200 dark:border-zinc-800 border-t-primary animate-spin" />
            <div className="absolute inset-1.5 rounded-full bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
              <GitBranch className="w-5 h-5 text-primary" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Đang dựng cấu trúc cây phả hệ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 bg-background text-foreground transition-colors duration-300">
      
      {/* Header */}
      <div className="animate-fadeInDown text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
          <Heart className="w-3.5 h-3.5" />
          Phả Hệ Dòng Họ
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold font-serif">
          Cây Gia Phả
        </h1>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          Tra cứu sơ đồ thế hệ trực quan. Bấm các thành viên để mở rộng chi họ hoặc xem tiểu sử.
        </p>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 animate-fadeInUp">
        <div className="flex items-center gap-2">
          <div className="w-3.5 h-3.5 rounded bg-blue-500/10 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-[10px] font-bold text-blue-600 dark:text-blue-400">
            ♂
          </div>
          <span className="text-xs text-zinc-650 dark:text-zinc-400 font-medium">Nam</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3.5 h-3.5 rounded bg-rose-500/10 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-[10px] font-bold text-rose-600 dark:text-rose-400">
            ♀
          </div>
          <span className="text-xs text-zinc-650 dark:text-zinc-400 font-medium">Nữ</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
          <span className="text-xs text-zinc-650 dark:text-zinc-400 font-medium">Bấm mũi tên để xem con cái</span>
        </div>
      </div>

      {/* Tree Card Frame */}
      <div className="bg-card text-card-foreground border border-zinc-200/50 dark:border-zinc-800/50 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="overflow-x-auto py-4">
          <div className="min-w-max mx-auto px-4" style={{ maxWidth: '1200px' }}>
            {tree.map((member) => renderTreeNode(member))}
          </div>
        </div>
      </div>

      {/* Empty state if no tree */}
      {tree.length === 0 && (
        <div className="text-center py-20 animate-fadeInUp max-w-sm mx-auto">
          <GitBranch className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-700 mb-4" />
          <h3 className="text-lg font-bold">Chưa có thông tin phả hệ</h3>
          <p className="text-xs text-muted-foreground mt-1">Vui lòng quay lại danh sách thành viên để bắt đầu nạp gia tộc</p>
        </div>
      )}

      {/* Member Detail Modal */}
      <AnimatePresence>
        {selectedMember && (
          <div className="modal-overlay animate-fadeIn" onClick={() => setSelectedMember(null)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="modal-content animate-scaleIn max-w-md relative text-left" 
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedMember(null)}
                className="absolute top-4 right-4 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-650 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Avatar large */}
              <div className="text-center mb-6 mt-6">
                {selectedMember.avatar ? (
                  <img
                    src={selectedMember.avatar}
                    alt={`${selectedMember.lastName} ${selectedMember.firstName}`}
                    className="w-20 h-20 rounded-3xl object-cover shadow-md border border-zinc-200 dark:border-zinc-800 mx-auto"
                  />
                ) : (
                  <div className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${getGenderNodeColor(selectedMember.gender)} flex items-center justify-center text-white font-bold text-xl shadow-md border mx-auto`}>
                    {getInitials(selectedMember.firstName, selectedMember.lastName)}
                  </div>
                )}
              </div>

              <div className="text-center mb-6">
                <h2 className="text-xl font-bold font-serif">
                  {selectedMember.lastName} {selectedMember.firstName}
                </h2>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border mt-2.5 ${getGenderBadgeColor(selectedMember.gender)}`}>
                  {getGenderIcon(selectedMember.gender)} {selectedMember.gender === 'MALE' ? 'Nam' : selectedMember.gender === 'FEMALE' ? 'Nữ' : 'Khác'}
                </span>
              </div>

              <div className="space-y-3.5">
                {selectedMember.generation && (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                    <Users className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Thế hệ</p>
                      <p className="text-sm font-semibold">Đời thứ {selectedMember.generation}</p>
                    </div>
                  </div>
                )}
                {selectedMember.birthDate && (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                    <Calendar className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Ngày sinh</p>
                      <p className="text-sm font-semibold">
                        {new Date(selectedMember.birthDate).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                )}
                {selectedMember.deathDate && (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                    <Calendar className="w-4 h-4 text-zinc-400" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Ngày mất</p>
                      <p className="text-sm font-semibold">
                        {new Date(selectedMember.deathDate).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                )}
                {selectedMember.bio && (
                  <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900 leading-relaxed">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1">Tiểu sử</p>
                    <p className="text-xs text-zinc-700 dark:text-zinc-300">{selectedMember.bio}</p>
                  </div>
                )}

                {selectedMember.children && selectedMember.children.length > 0 && (
                  <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-2.5">Con cái ({selectedMember.children.length})</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedMember.children.map((child) => (
                        <span key={child.id} className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-card border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 shadow-sm">
                          {child.lastName} {child.firstName}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}