import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { http } from '../lib/api';
import { mealLabel, formatNum, rankBadge } from '../lib/constants';
import { Heart, Flame, Clock, TrendingUp, Share2, ChevronRight, Search, X, Check } from 'lucide-react';
import type { Recipe } from '../../shared/types';

export default function Favorites() {
  const [list, setList] = useState<Recipe[]>([]);
  const [kw, setKw] = useState('');
  const [loading, setLoading] = useState(false);
  const [shareId, setShareId] = useState<number | null>(null);
  const nav = useNavigate();

  const fetch = async () => {
    setLoading(true);
    try {
      const r = await http.get<Recipe[]>('/recipes/favorites');
      setList(r.data || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const filtered = list.filter(r => !kw || r.name.toLowerCase().includes(kw.toLowerCase()));

  const unfavorite = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    await http.post(`/recipes/${id}/favorite`);
    setList(l => l.filter(x => x.id !== id));
  };

  const share = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const r = await http.post<any>(`/recipes/${id}/share`);
      const shareUrl = `${window.location.origin}/recipes/share/${r.data?.token}`;
      await navigator.clipboard.writeText(shareUrl);
      setShareId(id);
      setTimeout(() => setShareId(null), 2500);
    } catch (err) {
      alert('复制失败，请手动复制');
    }
  };

  const gradMap: Record<string, string> = {
    breakfast: 'from-warm-300 via-warm-400 to-orange-400',
    lunch: 'from-brand-300 via-brand-400 to-emerald-500',
    dinner: 'from-info-300 via-info-400 to-indigo-400',
    snack: 'from-pink-300 via-pink-400 to-rose-400'
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-2xl md:text-3xl text-ink-800 flex items-center gap-2">
            <Heart size={26} className="text-danger-500" fill="currentColor" />我的收藏
          </h1>
          <p className="text-ink-500 mt-1 text-sm">共收藏了 <span className="text-danger-600 font-medium num">{list.length}</span> 个美味食谱</p>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input value={kw} onChange={e => setKw(e.target.value)} className="input !pl-10 w-72" placeholder="在收藏中搜索..." />
        </div>
      </div>

      {list.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card p-5 bg-gradient-to-br from-danger-50 via-pink-50 to-rose-50 border-danger-100">
            <div className="text-3xl mb-2">❤️</div>
            <div className="font-display text-3xl font-bold text-danger-600 num">{list.length}</div>
            <div className="text-xs text-ink-500 mt-1">总收藏数</div>
          </div>
          <div className="card p-5">
            <div className="text-3xl mb-2">🌅</div>
            <div className="font-display text-3xl font-bold text-warm-600 num">{list.filter(r=>r.mealType==='breakfast').length}</div>
            <div className="text-xs text-ink-500 mt-1">早餐食谱</div>
          </div>
          <div className="card p-5">
            <div className="text-3xl mb-2">☀️</div>
            <div className="font-display text-3xl font-bold text-brand-600 num">{list.filter(r=>r.mealType==='lunch').length}</div>
            <div className="text-xs text-ink-500 mt-1">午餐食谱</div>
          </div>
          <div className="card p-5">
            <div className="text-3xl mb-2">🌙</div>
            <div className="font-display text-3xl font-bold text-info-600 num">{list.filter(r=>r.mealType==='dinner').length}</div>
            <div className="text-xs text-ink-500 mt-1">晚餐食谱</div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card animate-pulse"><div className="h-40 bg-ink-100" /><div className="p-4 space-y-3"><div className="h-5 bg-ink-100 rounded w-3/4" /></div></div>
          ))}
        </div>
      ) : filtered.length ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((r, i) => {
            const ml = mealLabel[r.mealType];
            return (
              <div key={r.id} onClick={() => nav(`/recipes/${r.id}`)}
                className={`card card-hover cursor-pointer overflow-hidden group animate-fade-up relative`}
                style={{ animationDelay: `${i * 40}ms` }}>
                <div className={`h-40 bg-gradient-to-br ${gradMap[r.mealType] || 'from-brand-300 to-brand-500'} relative flex items-center justify-center overflow-hidden`}>
                  <div className="text-7xl drop-shadow-2xl scale-110 group-hover:scale-125 transition-transform duration-500">{ml.emoji}</div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="chip bg-white/95 backdrop-blur text-ink-700">{ml.cn}</span>
                    {r.isRecommended && <span className="chip bg-warm-500 text-white"><TrendingUp size={10} />推荐</span>}
                  </div>
                  <button onClick={(e)=>unfavorite(r.id, e)} className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 flex items-center justify-center text-danger-500 hover:scale-110 transition">
                    <Heart size={16} fill="currentColor" />
                  </button>
                </div>
                <div className="p-5">
                  <h3 className="font-semibold text-ink-800 text-lg group-hover:text-brand-600 transition line-clamp-1">{r.name}</h3>
                  <p className="text-xs text-ink-500 mt-1.5 line-clamp-2 h-8">{r.description}</p>
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-ink-100">
                    <div className="flex items-center gap-3 text-xs num">
                      <span className="chip bg-warm-50 text-warm-600"><Flame size={12} />{r.calories}kcal</span>
                      <span className="chip bg-ink-50 text-ink-500"><Clock size={12} />{r.prepTime + r.cookTime}分钟</span>
                    </div>
                    <button onClick={(e)=>share(r.id, e)} className="text-ink-400 hover:text-brand-600 transition p-1.5 relative">
                      {shareId === r.id ? <Check size={16} className="text-brand-500"/> : <Share2 size={16}/>}
                      {shareId === r.id && <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap bg-ink-800 text-white text-xs px-2 py-1 rounded">已分享，链接已复制</span>}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card p-20 text-center">
          <div className="text-7xl mb-4">💔</div>
          <h3 className="font-display text-xl font-semibold text-ink-800 mb-2">
            {list.length ? '没有找到匹配的收藏' : '还没有收藏任何食谱'}
          </h3>
          <p className="text-ink-500 text-sm mb-6">
            {list.length ? '试试其他关键词吧' : '去食谱广场发现美味食谱，点击❤️一键收藏'}
          </p>
          <button onClick={() => nav('/recipes')} className="btn-primary">
            <ChevronRight size={16} className="rotate-180"/>浏览食谱广场
          </button>
        </div>
      )}
    </div>
  );
}
