import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { http } from '../lib/api';
import { mealLabel, formatNum } from '../lib/constants';
import { Search, Filter, Flame, Clock, Heart, TrendingUp, BookOpen } from 'lucide-react';
import type { Recipe } from '../../shared/types';

const meals = [
  { k: '', n: '全部' }, { k: 'breakfast', n: '早餐' }, { k: 'lunch', n: '午餐' }, { k: 'dinner', n: '晚餐' }, { k: 'snack', n: '加餐' }
];
const sorts = [
  { k: 'hot', n: '最热门' }, { k: 'new', n: '最新' }, { k: 'calLow', n: '低热量' }
];

export default function RecipeList() {
  const [list, setList] = useState<Recipe[]>([]);
  const [kw, setKw] = useState('');
  const [meal, setMeal] = useState('');
  const [sort, setSort] = useState('hot');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const fetch = async () => {
    setLoading(true);
    try {
      const r = await http.get<any>('/recipes', { keyword: kw, mealType: meal, sort });
      setList(r.data.list); setTotal(r.data.total);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [meal, sort]);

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
            <BookOpen size={26} className="text-brand-500" />食谱广场
          </h1>
          <p className="text-ink-500 mt-1 text-sm">共 {total} 个健康食谱，营养师精心推荐</p>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
          <input value={kw} onChange={e => setKw(e.target.value)} onKeyDown={e => e.key === 'Enter' && fetch()}
            className="input !pl-10 w-72" placeholder="搜索食谱名称..." />
        </div>
      </div>

      <div className="card p-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-ink-500"><Filter size={16} />餐次筛选：</div>
        <div className="flex gap-2 flex-wrap">
          {meals.map(m => (
            <button key={m.k} onClick={() => setMeal(m.k)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${meal === m.k ? 'bg-brand-500 text-white shadow-soft' : 'bg-ink-100 text-ink-600 hover:bg-ink-200'}`}>
              {m.n}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          {sorts.map(s => (
            <button key={s.k} onClick={() => setSort(s.k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${sort === s.k ? 'bg-brand-50 text-brand-700 border border-brand-200' : 'text-ink-500 hover:text-ink-700'}`}>
              {s.n}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card animate-pulse"><div className="h-40 bg-ink-100" /><div className="p-4 space-y-3"><div className="h-5 bg-ink-100 rounded w-3/4" /><div className="h-3 bg-ink-100 rounded w-full" /></div></div>
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((r, i) => {
            const ml = mealLabel[r.mealType];
            return (
              <div key={r.id} onClick={() => nav(`/recipes/${r.id}`)}
                className={`card card-hover cursor-pointer overflow-hidden group animate-fade-up`}
                style={{ animationDelay: `${i * 40}ms` }}>
                <div className={`h-40 bg-gradient-to-br ${gradMap[r.mealType] || 'from-brand-300 to-brand-500'} relative flex items-center justify-center overflow-hidden`}>
                  <div className="text-7xl drop-shadow-2xl scale-110 group-hover:scale-125 transition-transform duration-500">{ml.emoji}</div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="chip bg-white/95 backdrop-blur text-ink-700">{ml.cn}</span>
                    {r.isRecommended && <span className="chip bg-warm-500 text-white"><TrendingUp size={10} />推荐</span>}
                  </div>
                  {r.isFavorite && <div className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 flex items-center justify-center text-danger-500"><Heart size={16} fill="currentColor" /></div>}
                </div>
                <div className="p-5">
                  <h3 className="font-semibold text-ink-800 text-lg group-hover:text-brand-600 transition line-clamp-1">{r.name}</h3>
                  <p className="text-xs text-ink-500 mt-1.5 line-clamp-2 h-8">{r.description}</p>
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-ink-100">
                    <div className="flex items-center gap-3 text-xs num">
                      <span className="chip bg-warm-50 text-warm-600"><Flame size={12} />{r.calories}kcal</span>
                      <span className="chip bg-ink-50 text-ink-500"><Clock size={12} />{r.prepTime + r.cookTime}分钟</span>
                    </div>
                    <span className="text-xs text-ink-400 flex items-center gap-1 num"><Heart size={12} className="text-danger-400" />{r.favoriteCount}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!loading && !list.length && (
        <div className="card p-16 text-center">
          <div className="text-6xl mb-3">🥗</div>
          <div className="text-ink-500">暂无符合条件的食谱，试试其他筛选条件吧</div>
        </div>
      )}
    </div>
  );
}
