import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Users, Search, Eye, Sparkles, Megaphone } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../services/api';
import { useAuthStore, type MembershipInfo } from '../services/authStore';

export default function Dashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setMemberships = useAuthStore((s) => s.setMemberships);
  const [trees, setTrees] = useState<MembershipInfo[] | null>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  if (user?.memberships && !trees) setTrees(user.memberships);

  // Làm mới dữ liệu mỗi lần vào dashboard
  useState(() => {
    api.get('/family-trees/my')
      .then((r) => {
        const mapped: MembershipInfo[] = r.data.map((x: any) => ({
          id: x.id,
          role: x.members?.[0]?.role ?? 'VIEWER',
          personId: x.members?.[0]?.personId ?? null,
          familyTree: {
            id: x.id,
            name: x.name,
            slug: x.slug,
            surname: x.surname,
            coverImage: x.coverImage,
            privacy: x.privacy,
          },
        }));
        setTrees(mapped);
        setMemberships(mapped);
        // 📢 Thông báo mới từ mọi gia phả (tin đã xuất bản)
        Promise.all(mapped.map((m) =>
          api.get(`/family-trees/${m.familyTree.id}/news`)
            .then((r) => (r.data as any[]).filter((n) => n.published).map((n) => ({ ...n, treeName: m.familyTree.name, ftId: m.familyTree.id })))
            .catch(() => []),
        )).then((arr) => {
          setAnnouncements(arr.flat().sort((a, b) => +new Date(b.publishedAt || b.createdAt) - +new Date(a.publishedAt || a.createdAt)).slice(0, 4));
        });
      })
      .catch(() => setTrees([]));
  });

  const privacyLabel: Record<string, string> = {
    PRIVATE: 'Riêng tư',
    FAMILY_ONLY: 'Chỉ họ hàng',
    PUBLIC: 'Công khai',
  };

  return (
    <div className="min-h-[80vh] max-w-6xl mx-auto px-4 py-10 text-foreground">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold font-serif flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-500" /> Gia phả của tôi
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Xin chào {user?.fullName || user?.email} — mỗi gia đình một câu chuyện riêng.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/join')} className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-black/5 dark:hover:bg-white/5 text-sm font-semibold inline-flex items-center gap-2">
            <Search className="w-4 h-4" /> Tham gia bằng mã mời
          </button>
          <Link to="/f/new" className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground dark:bg-amber-500 dark:text-zinc-900 hover:opacity-90 text-sm font-semibold inline-flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Tạo gia phả mới
          </Link>
        </div>
      </motion.div>

      {/* 📢 Thông báo mới từ các gia phả */}
      {announcements.length > 0 && (
        <div className="mb-8 rounded-2xl border bg-card p-5">
          <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2 mb-3">
            <Megaphone className="w-4 h-4 text-amber-500" /> Thông báo mới
          </h2>
          <ul className="space-y-2">
            {announcements.map((n) => (
              <li key={n.id} className="flex items-start gap-3 p-3 rounded-xl hover:bg-black/[.03] dark:hover:bg-white/[.03]">
                <span className="w-2 h-2 mt-1.5 rounded-full bg-amber-500 shrink-0" />
                <div className="min-w-0">
                  <Link to={`/f/${n.ftId}/news`} className="font-semibold text-sm hover:underline line-clamp-1">{n.title}</Link>
                  <div className="text-[11px] text-muted-foreground">{n.treeName} · {new Date(n.publishedAt || n.createdAt).toLocaleDateString('vi-VN')}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {trees === null ? (
        <LoadingBlock />
      ) : trees.length === 0 ? (
        <EmptyState onCreate={() => navigate('/f/new')} onJoin={() => navigate('/join')} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {trees.map((m, i) => (
            <motion.div key={m.familyTree.id + i}
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              onClick={() => navigate(`/f/${m.familyTree.id}`)}
              className="cursor-pointer group rounded-2xl border border-zinc-200/60 dark:border-zinc-800/70 bg-card overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all"
            >
              <div className="h-24 bg-gradient-to-br from-emerald-200 via-amber-100 to-rose-200 dark:from-zinc-800 dark:via-zinc-800 dark:to-zinc-900 relative">
                <span className="absolute bottom-2 left-4 text-3xl font-bold font-serif text-zinc-700/70 dark:text-amber-400/80 tracking-wide">
                  {m.familyTree.surname || '❦'}
                </span>
                <span className="absolute top-2 right-2 text-[10px] px-2 py-1 rounded-full bg-black/40 text-white uppercase tracking-wider">
                  {privacyLabel[m.familyTree.privacy]}
                </span>
              </div>
              <div className="p-4 space-y-2">
                <h3 className="font-bold leading-snug line-clamp-2">{m.familyTree.name}</h3>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{typeof m.role === 'string' ? '' : ''}{m.personId ? 'Đã liên kết hồ sơ' : 'Chưa có node trên cây'}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold uppercase tracking-wider">{m.role}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function LoadingBlock() {
  return <div className="py-24 text-center text-muted-foreground">Đang tải…</div>;
}

function EmptyState({ onCreate, onJoin }: { onCreate: () => void; onJoin: () => void }) {
  return (
    <div className="text-center py-20 border border-dashed border-zinc-300 dark:border-zinc-700 rounded-2xl">
      <Eye className="w-12 h-12 mx-auto text-zinc-400 mb-4" />
      <h2 className="text-lg font-semibold mb-2">Bạn chưa tham gia gia phả nào</h2>
      <p className="text-sm text-muted-foreground mb-6">Hãy tạo cây cho gia đình mình hoặc nhập mã mời từ người thân.</p>
      <div className="flex justify-center gap-3">
        <button onClick={onCreate} className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground dark:bg-amber-500 dark:text-zinc-900 font-semibold text-sm hover:opacity-90">Tạo gia phả mới</button>
        <button onClick={onJoin} className="px-5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 font-semibold text-sm hover:bg-black/5 dark:hover:bg-white/5">Nhập mã mời</button>
      </div>
    </div>
  );
}
