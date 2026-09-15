import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Users } from 'lucide-react';
import api from '../services/api';

export default function Discover() {
  const [trees, setTrees] = useState<any[] | null>(null);

  useEffect(() => {
    api.get('/family-trees/discover').then((r) => setTrees(r.data)).catch(() => setTrees([]));
  }, []);

  return (
    <div className="min-h-[70vh] max-w-6xl mx-auto px-4 py-10 text-foreground">
      <div className="mb-8 flex items-center gap-3">
        <Compass className="w-7 h-7 text-emerald-600" />
        <div>
          <h1 className="text-2xl font-bold font-serif">Khám phá gia phả công khai</h1>
          <p className="text-sm text-muted-foreground">Những gia đình đã mở cánh cửa chia sẻ lịch sử của họ.</p>
        </div>
      </div>

      {trees === null ? (
        <p className="py-16 text-center text-muted-foreground">Đang tải…</p>
      ) : trees.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">Chưa có gia phả nào ở chế độ công khai.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {trees.map((t) => (
            <Link key={t.id} to={`/f/${t.id}`} className="group rounded-2xl border border-zinc-200/60 dark:border-zinc-800 bg-card overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all">
              <div className="h-20 bg-gradient-to-r from-sky-200 to-indigo-200 dark:from-zinc-800 dark:to-zinc-900 relative">
                <span className="absolute bottom-2 left-4 text-2xl font-bold font-serif text-zinc-700/70 dark:text-sky-400/80">{t.surname || '❦'}</span>
              </div>
              <div className="p-4">
                <h3 className="font-bold group-hover:text-primary transition-colors line-clamp-1">{t.name}</h3>
                {t.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{t.description}</p>}
                <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><Users className="w-3.5 h-3.5" />{t._count?.persons ?? 0} nhân vật · {t._count?.members ?? 0} thành viên</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
