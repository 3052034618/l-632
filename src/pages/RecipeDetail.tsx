import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { http } from '../lib/api';
import { mealLabel, formatNum, nutrientConfig } from '../lib/constants';
import { Heart, Share2, Plus, Clock, Flame, ChefHat, ArrowLeft, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Recipe, DietRecord } from '../../shared/types';

export default function RecipeDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('breakfast');
  const [amount, setAmount] = useState(1);

  const fetch = async () => {
    setLoading(true);
    try { const r = await http.get<any>(`/recipes/${id}`); setRecipe(r.data); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetch(); }, [id]);

  const toggleFav = async () => {
    if (!recipe) return;
    const r = await http.post<any>(`/recipes/${recipe.id}/favorite`);
    setRecipe({ ...recipe, isFavorite: r.data.isFavorite, favoriteCount: recipe.favoriteCount + (r.data.isFavorite ? 1 : -1) });
    showT(r.data.isFavorite ? '✅ 已收藏' : '已取消收藏');
  };

  const share = async () => {
    const r = await http.post<any>(`/recipes/${recipe!.id}/share`);
    const url = `${window.location.origin}/recipes/share/${r.data?.token}`;
    await navigator.clipboard.writeText(url);
    showT('🔗 分享链接已复制到剪贴板');
  };

  const addRecord = async () => {
    if (!recipe) return;
    const perServing = recipe.ingredients.reduce((s, i) => s + (i.amount || 0), 0) / (recipe.servings || 1);
    const perServingCal = recipe.calories / (recipe.servings || 1);
    const perServingPro = recipe.protein / (recipe.servings || 1);
    const perServingCarb = recipe.carbs / (recipe.servings || 1);
    const perServingFat = recipe.fat / (recipe.servings || 1);
    await http.post<any>('/records', {
      mealType, recipeId: recipe.id, amount, unit: 'serving', weightGram: amount * perServing,
      calories: perServingCal * amount, protein: perServingPro * amount,
      carbs: perServingCarb * amount, fat: perServingFat * amount
    });
    setShowRecordModal(false);
    showT('✅ 已记录到饮食日记');
    setTimeout(() => nav('/records'), 800);
  };

  const showT = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  if (loading) return <div className="card p-16 text-center"><div className="w-12 h-12 border-4 border-brand-200 border-t-brand-500 rounded-full animate-spin mx-auto" /></div>;
  if (!recipe) return <div className="card p-16 text-center">食谱不存在</div>;

  const ml = mealLabel[recipe.mealType];
  const gradMap: Record<string, string> = { breakfast: 'from-warm-300 via-warm-400 to-orange-500', lunch: 'from-brand-300 via-brand-400 to-emerald-600', dinner: 'from-info-300 via-info-400 to-indigo-500', snack: 'from-pink-300 via-pink-400 to-rose-500' };
  const radarData = [
    { k: 'protein', label: '蛋白', val: Math.min(100, (recipe.protein / 50) * 100) },
    { k: 'carbs', label: '碳水', val: Math.min(100, (recipe.carbs / 80) * 100) },
    { k: 'fat', label: '脂肪', val: Math.min(100, (recipe.fat / 30) * 100) },
    { k: 'fiber', label: '纤维', val: Math.min(100, ((recipe.ingredients.reduce((s, i) => s + (i.amount || 0), 0) / 500) * 100)) },
    { k: 'balanced', label: '均衡', val: recipe.calories > 300 && recipe.calories < 600 ? 85 : 55 }
  ];
  const pts = radarData.map((d, i) => {
    const a = (Math.PI * 2 * i) / radarData.length - Math.PI / 2;
    const r = (d.val / 100) * 80;
    return `${120 + Math.cos(a) * r},${120 + Math.sin(a) * r}`;
  }).join(' ');
  const axes = radarData.map((d, i) => {
    const a = (Math.PI * 2 * i) / radarData.length - Math.PI / 2;
    const x = 120 + Math.cos(a) * 100, y = 120 + Math.sin(a) * 100;
    const lx = 120 + Math.cos(a) * 115, ly = 120 + Math.sin(a) * 115;
    return { line: `M120,120 L${x},${y}`, label: { x: lx, y: ly, t: d.label } };
  });

  return (
    <div className="space-y-6">
      <button onClick={() => nav(-1)} className="btn-ghost !py-2 inline-flex items-center gap-2"><ArrowLeft size={16} />返回</button>
      {toast && <div className="fixed top-6 right-6 z-50 card px-5 py-3 shadow-2xl border-brand-200 animate-fade-up">{toast}</div>}

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8 space-y-5">
          <div className="card overflow-hidden">
            <div className={`h-64 md:h-80 bg-gradient-to-br ${gradMap[recipe.mealType]} relative flex items-center justify-center`}>
              <div className="text-9xl drop-shadow-2xl">{ml.emoji}</div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
              <div className="absolute top-5 left-5 flex gap-2">
                <span className="chip bg-white/95 backdrop-blur text-ink-700 text-sm px-4 py-1.5">{ml.cn}</span>
                {recipe.isRecommended && <span className="chip bg-warm-500 text-white text-sm px-4 py-1.5"><TrendingUp size={14} />营养师推荐</span>}
                {recipe.isCustom && <span className="chip bg-info-500 text-white text-sm px-4 py-1.5"><ChefHat size={14} />用户创作</span>}
              </div>
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                <div>
                  <h1 className="font-display font-bold text-3xl md:text-4xl drop-shadow-lg">{recipe.name}</h1>
                  <p className="opacity-90 mt-2 max-w-2xl">{recipe.description}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={toggleFav} className={`btn !py-2.5 backdrop-blur ${recipe.isFavorite ? 'bg-danger-500 text-white' : 'bg-white/90 text-danger-600'}`}>
                    <Heart size={18} fill={recipe.isFavorite ? 'currentColor' : 'none'} />{recipe.isFavorite ? '已收藏' : '收藏'}<span className="num">{recipe.favoriteCount}</span>
                  </button>
                  <button onClick={share} className="btn bg-white/90 text-info-600 !py-2.5 backdrop-blur"><Share2 size={18} />分享</button>
                </div>
              </div>
            </div>
            <div className="p-6 border-b border-ink-100 grid grid-cols-3 md:grid-cols-5 gap-4 text-center">
              <div><div className="text-xs text-ink-400 mb-1">热量</div><div className="text-xl font-bold text-warm-600 num">{recipe.calories}<span className="text-xs font-normal text-ink-400"> kcal</span></div></div>
              <div><div className="text-xs text-ink-400 mb-1">蛋白质</div><div className="text-xl font-bold text-info-600 num">{formatNum(recipe.protein, 1)}<span className="text-xs font-normal text-ink-400"> g</span></div></div>
              <div><div className="text-xs text-ink-400 mb-1">碳水</div><div className="text-xl font-bold text-brand-600 num">{formatNum(recipe.carbs, 1)}<span className="text-xs font-normal text-ink-400"> g</span></div></div>
              <div><div className="text-xs text-ink-400 mb-1">脂肪</div><div className="text-xl font-bold text-pink-600 num">{formatNum(recipe.fat, 1)}<span className="text-xs font-normal text-ink-400"> g</span></div></div>
              <div className="col-span-3 md:col-span-1"><div className="text-xs text-ink-400 mb-1">总耗时</div><div className="text-xl font-bold text-ink-700 num flex items-center justify-center gap-1"><Clock size={18} className="text-ink-400" />{recipe.prepTime + recipe.cookTime}<span className="text-xs font-normal text-ink-400"> 分钟</span></div></div>
            </div>
            <div className="p-6 grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-display font-semibold text-lg text-ink-800 mb-4 flex items-center gap-2">🥕 所需食材</h3>
                <div className="space-y-2">
                  {recipe.ingredients.map((ing, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-ink-50">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center text-sm">🥗</div>
                        <span className="text-sm text-ink-700 font-medium">{ing.ingredientName}</span>
                      </div>
                      <span className="text-sm text-ink-500 num">{ing.amount} g</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-display font-semibold text-lg text-ink-800 mb-4 flex items-center gap-2">👨‍🍳 制作步骤</h3>
                <ol className="space-y-3">
                  {recipe.steps.map((s, i) => (
                    <li key={i} className="flex gap-3">
                      <div className="w-7 h-7 shrink-0 rounded-full bg-brand-500 text-white text-xs font-bold flex items-center justify-center">{i + 1}</div>
                      <p className="text-sm text-ink-600 leading-relaxed pt-1">{s}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 space-y-5">
          <div className="card p-5">
            <h3 className="font-display font-semibold text-ink-800 mb-3">营养雷达图</h3>
            <svg viewBox="0 0 240 240" className="w-full">
              {[25, 50, 75, 100].map(r => (
                <polygon key={r} points={radarData.map((_, i) => {
                  const a = (Math.PI * 2 * i) / radarData.length - Math.PI / 2;
                  const rr = (r / 100) * 80;
                  return `${120 + Math.cos(a) * rr},${120 + Math.sin(a) * rr}`;
                }).join(' ')} fill="none" stroke="#E2E8F0" strokeWidth="1" />
              ))}
              {axes.map((ax, i) => <line key={i} d={ax.line} stroke="#E2E8F0" />)}
              <polygon points={pts} fill="rgba(16,185,129,0.2)" stroke="#10B981" strokeWidth="2" />
              {axes.map((ax, i) => <text key={i} x={ax.label.x} y={ax.label.y} textAnchor="middle" dominantBaseline="middle" fontSize="12" fill="#64748B">{ax.label.t}</text>)}
            </svg>
          </div>

          <div className="card p-5 space-y-3">
            <h3 className="font-display font-semibold text-ink-800">营养明细</h3>
            {nutrientConfig.map(n => {
              const val = (recipe as any)[n.key] || 0;
              const target = n.key === 'calories' ? 600 : n.key === 'protein' ? 50 : n.key === 'carbs' ? 80 : 30;
              const pct = Math.min(100, (val / target) * 100);
              return (
                <div key={n.key}>
                  <div className="flex justify-between text-xs mb-1"><span className="text-ink-500">{n.label}</span><span className={`num font-medium ${n.textColor}`}>{formatNum(val, n.key === 'calories' ? 0 : 1)}{n.unit}</span></div>
                  <div className="h-1.5 bg-ink-100 rounded-full overflow-hidden"><div className={`h-full ${n.color}`} style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>

          <button onClick={() => setShowRecordModal(true)} className="btn-primary w-full !py-4 text-base shadow-glow">
            <Plus size={20} />记录到今日饮食
          </button>

          {recipe.auditStatus === 'pending' && (
            <div className="card p-4 border-warm-200 bg-warm-50 flex items-start gap-3">
              <AlertTriangle size={20} className="text-warm-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-warm-700 text-sm">审核中</div>
                <div className="text-xs text-warm-600 mt-1">该食谱正在等待营养师审核，审核通过后将对所有用户展示</div>
              </div>
            </div>
          )}
          {recipe.auditStatus === 'rejected' && recipe.auditRemark && (
            <div className="card p-4 border-danger-200 bg-danger-50 flex items-start gap-3">
              <AlertTriangle size={20} className="text-danger-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-danger-700 text-sm">审核未通过</div>
                <div className="text-xs text-danger-600 mt-1">原因：{recipe.auditRemark}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showRecordModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowRecordModal(false)}>
          <div className="card max-w-md w-full p-6 animate-fade-up" onClick={e => e.stopPropagation()}>
            <h3 className="font-display font-semibold text-xl text-ink-800 mb-1">记录到今日饮食</h3>
            <p className="text-sm text-ink-500 mb-5">选择餐次并设置食用份量</p>
            <div className="space-y-4">
              <div>
                <label className="label">选择餐次</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map(m => (
                    <button key={m} onClick={() => setMealType(m)}
                      className={`p-3 rounded-xl border-2 text-center transition ${mealType === m ? 'border-brand-400 bg-brand-50' : 'border-ink-100 hover:border-ink-200'}`}>
                      <div className="text-2xl">{mealLabel[m].emoji}</div>
                      <div className="text-xs mt-1 text-ink-600">{mealLabel[m].cn}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">食用份量（份）</label>
                <div className="flex items-center gap-3">
                  <button onClick={() => setAmount(Math.max(0.25, amount - 0.25))} className="w-11 h-11 rounded-xl bg-ink-100 text-xl text-ink-600 hover:bg-ink-200">−</button>
                  <input type="number" className="input text-center text-lg font-bold" value={amount} min={0.25} step={0.25} onChange={e => setAmount(Math.max(0.25, +e.target.value))} />
                  <button onClick={() => setAmount(amount + 0.25)} className="w-11 h-11 rounded-xl bg-ink-100 text-xl text-ink-600 hover:bg-ink-200">+</button>
                </div>
                <div className="mt-3 p-3 rounded-xl bg-brand-50 text-xs grid grid-cols-2 gap-2 num">
                  <div>热量：<span className="font-semibold text-brand-700">{Math.round(recipe.calories * amount)} kcal</span></div>
                  <div>蛋白质：<span className="font-semibold text-info-700">{formatNum(recipe.protein * amount, 1)} g</span></div>
                  <div>碳水：<span className="font-semibold text-warm-700">{formatNum(recipe.carbs * amount, 1)} g</span></div>
                  <div>脂肪：<span className="font-semibold text-pink-700">{formatNum(recipe.fat * amount, 1)} g</span></div>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowRecordModal(false)} className="btn-ghost flex-1">取消</button>
              <button onClick={addRecord} className="btn-primary flex-1"><CheckCircle2 size={16} />确认记录</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
