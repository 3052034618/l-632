import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { http } from '../lib/api';
import { useAuth } from '../store/useAuth';
import { mealLabel, nutrientConfig, formatNum, rankBadge, goalLabel } from '../lib/constants';
import { Heart, Flame, UtensilsCrossed, Clock, TrendingUp, RefreshCw, ChevronRight, Shield, Target, Lightbulb, AlertCircle } from 'lucide-react';
import type { Recipe, DailyStats, TrendingRecipe, RecommendReason } from '../../shared/types';

interface RecommendedWithReason {
  recipe: Recipe | null;
  reason: RecommendReason;
}

interface Data {
  recommend: RecommendedWithReason[];
  stats: DailyStats;
  recentRecords: any[];
  lastUpdateTime: string;
  user: { name: string; role: string };
}

export default function Home() {
  const [data, setData] = useState<Data | null>(null);
  const [trending, setTrending] = useState<TrendingRecipe[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [clock, setClock] = useState(new Date());
  const { user } = useAuth();
  const nav = useNavigate();
  const timerRef = useRef<any>(null);

  const fetchData = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const [sum, trend] = await Promise.all([
        http.get<any>('/dashboard/summary'),
        http.get<any>('/dashboard/trending')
      ]);
      setData(sum.data);
      setTrending(trend.data);
      setCountdown(10);
    } finally { setRefreshing(false); }
  };

  useEffect(() => {
    fetchData(true);
    const t = setInterval(() => setClock(new Date()), 1000);
    timerRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { fetchData(); return 10; }
        return c - 1;
      });
    }, 1000);
    return () => { clearInterval(t); clearInterval(timerRef.current); };
  }, []);

  const stats = data?.stats;
  const rate = stats?.achievementRate || 0;

  const ringSize = 200, stroke = 18, radius = (ringSize - stroke) / 2, circ = 2 * Math.PI * radius;
  const dash = circ * (rate / 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display font-bold text-2xl md:text-3xl text-ink-800">今日健康大屏</h1>
            <span className={`chip ${refreshing ? 'bg-brand-100 text-brand-700 animate-pulse' : 'bg-ink-100 text-ink-500'} transition`}>
              <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? '刷新中' : `${countdown}s后自动刷新`}
            </span>
          </div>
          <p className="text-ink-500 mt-1 text-sm">
            你好，{user?.name}！目标：<span className="text-brand-600 font-medium">{goalLabel[user?.healthGoal || 'balance']}</span> · {data?.lastUpdateTime && new Date(data.lastUpdateTime).toLocaleTimeString('zh-CN')} 更新
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <div className="font-display text-2xl font-bold text-ink-800 num">{clock.toLocaleTimeString('zh-CN', { hour12: false })}</div>
            <div className="text-xs text-ink-400">{clock.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</div>
          </div>
          <button onClick={() => fetchData(true)} className="btn-ghost !py-2">
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />刷新
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-8 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-semibold text-lg text-ink-800 flex items-center gap-2">
                <UtensilsCrossed size={20} className="text-brand-500" />今日推荐食谱
              </h2>
              <button onClick={() => nav('/recipes')} className="text-sm text-brand-600 hover:underline inline-flex items-center gap-1">查看全部 <ChevronRight size={14} /></button>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {data?.recommend.map((item, i) => {
                const r = item.recipe;
                if (!r) {
                  return (
                    <div key={i} className="card overflow-hidden animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
                      <div className={`h-28 bg-gradient-to-br from-ink-200 via-ink-300 to-ink-400 relative flex items-center justify-center`}>
                        <div className="text-5xl drop-shadow-xl opacity-60">🍽️</div>
                        <div className="absolute top-3 right-3 chip bg-white/90 backdrop-blur text-ink-700">{mealLabel[['breakfast','lunch','dinner'][i] as keyof typeof mealLabel].cn}</div>
                      </div>
                      <div className="p-4">
                        <div className="font-semibold text-ink-500 flex items-center gap-2">
                          <AlertCircle size={16}/>暂未找到合适食谱
                        </div>
                        <p className="text-xs text-ink-400 mt-1 line-clamp-3">{item.reason.goalMatch}</p>
                        <div className="mt-3 pt-3 border-t border-ink-100 text-xs text-ink-400">
                          提示：可尝试减少过敏原选择，或前往食谱广场浏览更多
                        </div>
                      </div>
                    </div>
                  );
                }
                const ml = mealLabel[r.mealType];
                const hasReason = item.reason.positive.length > 0 || item.reason.avoided.length > 0;
                return (
                  <div key={r.id} onClick={() => nav(`/recipes/${r.id}`)}
                    className={`card card-hover cursor-pointer overflow-hidden group animate-fade-up`}
                    style={{ animationDelay: `${i * 80}ms` }}>
                    <div className={`h-28 bg-gradient-to-br from-${i === 0 ? 'warm-400' : i === 1 ? 'brand-400' : 'info-400'} via-${i === 0 ? 'brand-300' : i === 1 ? 'info-300' : 'brand-300'} to-brand-500 relative flex items-center justify-center`}>
                      <div className="text-6xl drop-shadow-xl">{ml.emoji}</div>
                      {r.isRecommended && <div className="absolute top-3 left-3 chip bg-white/90 backdrop-blur text-warm-600"><TrendingUp size={12} />营养师推荐</div>}
                      <div className="absolute top-3 right-3 chip bg-white/90 backdrop-blur text-ink-700">{ml.cn}</div>
                    </div>
                    <div className="p-4">
                      <div className="font-semibold text-ink-800 group-hover:text-brand-600 transition line-clamp-1">{r.name}</div>
                      <p className="text-xs text-ink-500 mt-1 line-clamp-2 h-8">{r.description}</p>
                      {hasReason && (
                        <div className="mt-2 space-y-1">
                          {item.reason.positive.slice(0,2).map((p,idx)=>(
                            <div key={idx} className="text-[10px] text-brand-600 flex items-center gap-1">
                              <Lightbulb size={10}/>{p}
                            </div>
                          ))}
                          {item.reason.avoided.slice(0,1).map((a,idx)=>(
                            <div key={idx} className="text-[10px] text-info-600 flex items-center gap-1">
                              <Shield size={10}/>{a}
                            </div>
                          ))}
                          <div className="text-[10px] text-warm-600 flex items-center gap-1">
                            <Target size={10}/>{item.reason.goalMatch}
                          </div>
                        </div>
                      )}
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-ink-100">
                        <span className="chip bg-brand-50 text-brand-700 num"><Flame size={12} />{r.calories} kcal</span>
                        <span className="chip bg-ink-50 text-ink-500"><Heart size={12} />{r.favoriteCount}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {!data && [...Array(3)].map((_, i) => (
                <div key={i} className="card animate-pulse"><div className="h-28 bg-ink-100" /><div className="p-4 space-y-3"><div className="h-4 bg-ink-100 rounded w-3/4" /><div className="h-3 bg-ink-100 rounded w-full" /></div></div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display font-semibold text-lg text-ink-800 mb-3 flex items-center gap-2">
              <Clock size={20} className="text-info-500" />最新饮食动态
            </h2>
            <div className="card p-3 overflow-hidden">
              <div className="flex gap-6 whitespace-nowrap animate-ticker">
                {[...Array(2)].map((_, loop) => (
                  <div key={loop} className="flex gap-6">
                    {(data?.recentRecords || []).concat([
                      { user_name: '王小明', recipe_name: '燕麦牛奶水果碗', meal_type: 'breakfast', calories: 380 },
                      { user_name: '李华', recipe_name: '藜麦鸡胸肉碗', meal_type: 'lunch', calories: 520 },
                      { user_name: '陈美丽', recipe_name: '清蒸鸡胸肉蔬菜', meal_type: 'dinner', calories: 340 }
                    ]).map((r: any, i: number) => (
                      <div key={i} className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-ink-50 text-sm shrink-0">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-300 to-brand-500 text-white text-xs flex items-center justify-center font-bold">{r.user_name?.charAt(0)}</div>
                        <div className="leading-tight">
                          <div><span className="font-medium text-ink-700">{r.user_name}</span> 记录了 <span className="text-brand-600 font-medium">{r.recipe_name || r.ingredient_name}</span></div>
                          <div className="text-xs text-ink-400 num">{mealLabel[r.meal_type]?.cn || '加餐'} · {r.calories} kcal</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 space-y-5">
          <div className="card p-6 text-center relative overflow-hidden">
            <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full bg-brand-50 blur-3xl" />
            <div className="relative">
              <div className="text-sm text-ink-500 mb-1">今日综合达标率</div>
              <svg width={ringSize} height={ringSize} className="mx-auto ring-progress">
                <circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
                <circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none"
                  stroke="url(#grad)" strokeWidth={stroke} strokeLinecap="round"
                  strokeDasharray={`${dash} ${circ}`} strokeDashoffset={0} />
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#34D399" /><stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className={`font-display text-5xl font-bold num ${rate >= 80 ? 'text-brand-600' : rate >= 60 ? 'text-warm-500' : 'text-danger-500'}`}>{rate}<span className="text-2xl">%</span></div>
                <div className="text-xs text-ink-400 mt-1">{rate >= 80 ? '🎉 优秀，继续保持！' : rate >= 60 ? '💪 加油，接近目标！' : '⚠️ 注意饮食均衡'}</div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-ink-50 text-left">
                <div className="text-xs text-ink-400 mb-0.5">已摄入</div>
                <div className="font-semibold text-ink-800 num flex items-center gap-1"><Flame size={14} className="text-warm-500" />{formatNum(stats?.actual.calories || 0)} <span className="text-xs text-ink-400">kcal</span></div>
              </div>
              <div className="p-3 rounded-xl bg-brand-50 text-left">
                <div className="text-xs text-ink-400 mb-0.5">目标值</div>
                <div className="font-semibold text-brand-700 num">{formatNum(stats?.target.calories || 0)} <span className="text-xs">kcal</span></div>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <div className="font-display font-semibold text-ink-800 mb-4">营养素进度</div>
            <div className="space-y-4">
              {nutrientConfig.map(n => {
                const actual = (stats?.actual as any)?.[n.key] || 0;
                const target = (stats?.target as any)?.[n.key] || 1;
                const pct = Math.min(120, Math.round((actual / target) * 100));
                const warn = pct > 120 ? 'text-danger-500' : pct < 70 ? 'text-warm-500' : n.textColor;
                return (
                  <div key={n.key}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-ink-600">{n.label}</span>
                      <span className={`num font-medium ${warn}`}>{formatNum(actual, n.key === 'calories' ? 0 : 1)}<span className="text-ink-400 font-normal"> / {formatNum(target, n.key === 'calories' ? 0 : 1)}{n.unit}</span></span>
                    </div>
                    <div className="h-2 rounded-full bg-ink-100 overflow-hidden">
                      <div className={`h-full ${pct > 120 ? 'bg-danger-500' : pct < 70 ? 'bg-warm-500' : n.color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            {stats?.warnings?.length ? (
              <div className="mt-4 space-y-2">
                {stats.warnings.slice(0, 3).map((w, i) => (
                  <div key={i} className={`p-3 rounded-xl text-xs flex items-start gap-2 ${w.type === 'over' ? 'bg-danger-50 text-danger-700' : 'bg-warm-50 text-warm-700'}`}>
                    <span>{w.type === 'over' ? '⚠️' : '💡'}</span>
                    <span>{w.message}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="card p-5">
            <h2 className="font-display font-semibold text-ink-800 mb-4 flex items-center gap-2">
              <TrendingUp size={20} className="text-warm-500" />热门食谱排行榜
            </h2>
            <div className="space-y-2.5">
              {trending.map((t, i) => {
                const rank = i + 1;
                const badge = rankBadge(rank);
                return (
                  <div key={t.id} onClick={() => nav(`/recipes/${t.id}`)}
                    className="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-ink-50 cursor-pointer transition">
                    <div className={`w-9 h-9 shrink-0 rounded-xl ${badge.bg} text-white flex items-center justify-center text-sm font-bold shadow-md`}>
                      {rank <= 3 ? badge.text : `#${rank}`}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-ink-800 group-hover:text-brand-600 transition line-clamp-1">{t.name}</div>
                      <div className="text-xs text-ink-400 mt-0.5 flex items-center gap-3 num">
                        <span><Heart size={10} className="inline text-danger-400" /> {t.favoriteCount}</span>
                        <span>{mealLabel[t.mealType]?.cn}</span>
                        <span className="text-warm-500">{t.calories} kcal</span>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-ink-300 group-hover:text-brand-500 transition" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
