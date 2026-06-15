import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { http } from '../lib/api';
import { mealLabel, formatNum, nutrientConfig } from '../lib/constants';
import { Heart, Share2, Plus, Clock, Flame, ChefHat, ArrowLeft, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Recipe } from '../../shared/types';

export default function RecipeShare() {
  const { token } = useParams();
  const nav = useNavigate();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('breakfast');
  const [amount, setAmount] = useState(1);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await http.get<any>(`/recipes/share/${token}`);
        setRecipe(r.data.recipe);
      } catch (e: any) {
        setToast(e.response?.data?.message || '分享链接无效或已过期');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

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

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-12 h-12 border-4 border-brand-200 border-t-brand-500 rounded-full animate-spin" /></div>;
  if (!recipe) return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="card p-10 text-center max-w-md">
        <div className="text-6xl mb-4">🔗</div>
        <h2 className="font-display text-2xl font-bold text-ink-800 mb-2">链接无效</h2>
        <p className="text-ink-500 mb-6">{toast || '该分享链接已过期或不存在'}</p>
        <button onClick={() => nav('/')} className="btn-primary">返回首页</button>
      </div>
    </div>
  );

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
    <div className="min-h-screen bg-gradient-to-br from-ink-50 via-white to-brand-50/30 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <button onClick={() => nav('/')} className="btn-ghost !py-2 inline-flex items-center gap-2 mb-6"><ArrowLeft size={16} />返回首页</button>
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
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-4 text-sm">
                  <span className="chip bg-ink-100 text-ink-600 num"><Clock size={14} /> 准备 {recipe.prepTime}分钟</span>
                  <span className="chip bg-ink-100 text-ink-600 num"><Flame size={14} /> 烹饪 {recipe.cookTime}分钟</span>
                  <span className="chip bg-ink-100 text-ink-600 num">🍽️ {recipe.servings}人份</span>
                  {recipe.authorName && <span className="chip bg-brand-50 text-brand-600">by {recipe.authorName}</span>}
                </div>

                <div className="grid grid-cols-4 gap-3 py-4 border-t border-b border-ink-100">
                  <div className="text-center p-3 rounded-xl bg-warm-50">
                    <div className="font-display text-2xl font-bold text-warm-600 num">{recipe.calories}</div>
                    <div className="text-[10px] text-ink-500">kcal</div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-info-50">
                    <div className="font-display text-2xl font-bold text-info-600 num">{recipe.protein.toFixed(1)}g</div>
                    <div className="text-[10px] text-ink-500">蛋白质</div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-warm-50/50">
                    <div className="font-display text-2xl font-bold text-warm-500 num">{recipe.carbs.toFixed(1)}g</div>
                    <div className="text-[10px] text-ink-500">碳水</div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-pink-50">
                    <div className="font-display text-2xl font-bold text-pink-600 num">{recipe.fat.toFixed(1)}g</div>
                    <div className="text-[10px] text-ink-500">脂肪</div>
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-semibold text-lg text-ink-800 mb-3 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-brand-100 text-brand-600 flex items-center justify-center">🥕</span>
                    食材 ({recipe.ingredients.length}种)
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {recipe.ingredients.map((ing, i) => (
                      <div key={i} className="p-3 rounded-xl bg-ink-50 flex items-center justify-between">
                        <span className="text-ink-700">{ing.ingredientName}</span>
                        <span className="text-sm text-ink-500 num">{ing.amount}g</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-semibold text-lg text-ink-800 mb-3 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-brand-100 text-brand-600 flex items-center justify-center">📝</span>
                    制作步骤 ({recipe.steps.length}步)
                  </h3>
                  <div className="space-y-3">
                    {recipe.steps.map((step, i) => (
                      <div key={i} className="flex gap-4 p-4 rounded-xl bg-ink-50">
                        <div className="w-8 h-8 rounded-full bg-brand-500 text-white font-bold flex items-center justify-center shrink-0">{i + 1}</div>
                        <p className="text-ink-700 leading-relaxed pt-1">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-4 space-y-5">
            <div className="card p-6 sticky top-6">
              <h3 className="font-display font-semibold text-lg text-ink-800 mb-4">营养评分</h3>
              <svg width="240" height="240" viewBox="0 0 240 240" className="mx-auto">
                <circle cx="120" cy="120" r="100" fill="none" stroke="#E2E8F0" strokeWidth="1" />
                <circle cx="120" cy="120" r="60" fill="none" stroke="#E2E8F0" strokeWidth="1" />
                <circle cx="120" cy="120" r="20" fill="none" stroke="#E2E8F0" strokeWidth="1" />
                {axes.map((ax, i) => <line key={i} d={ax.line} stroke="#E2E8F0" strokeWidth="1" />)}
                <polygon points={pts} fill="rgba(16,185,129,0.25)" stroke="#10B981" strokeWidth="2" />
                {axes.map((ax, i) => <text key={i} x={ax.label.x} y={ax.label.y} textAnchor="middle" dominantBaseline="middle" className="text-[10px] fill-ink-500">{ax.label.t}</text>)}
                {radarData.map((d, i) => {
                  const a = (Math.PI * 2 * i) / radarData.length - Math.PI / 2;
                  const r = (d.val / 100) * 80;
                  return <circle key={i} cx={120 + Math.cos(a) * r} cy={120 + Math.sin(a) * r} r="3" fill="#10B981" />;
                })}
              </svg>

              <div className="space-y-3 mt-4">
                {nutrientConfig.map(n => {
                  const actual = (recipe as any)[n.key] || 0;
                  const pct = Math.min(120, Math.round((actual / (n.target || 1)) * 100));
                  return (
                    <div key={n.key}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-ink-600">{n.label}</span>
                        <span className={`num font-medium ${n.textColor}`}>{formatNum(actual, n.key==='calories'?0:1)}{n.unit}</span>
                      </div>
                      <div className="h-2 rounded-full bg-ink-100 overflow-hidden">
                        <div className={`h-full ${n.color} rounded-full transition-all duration-700`} style={{width: `${pct}%`}} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <button onClick={() => setShowRecordModal(true)} className="btn-primary w-full mt-6">
                <Plus size={16} />记录到今天饮食
              </button>
            </div>
          </div>
        </div>
      </div>

      {showRecordModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={()=>setShowRecordModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e=>e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-ink-100 flex items-center justify-between">
              <h3 className="font-display font-semibold text-xl text-ink-800">记录饮食</h3>
              <button onClick={()=>setShowRecordModal(false)} className="text-ink-400 hover:text-ink-700">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">选择餐次</label>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {(['breakfast','lunch','dinner','snack'] as const).map(m=>(
                    <button key={m} onClick={()=>setMealType(m)}
                      className={`py-2 rounded-xl text-sm font-medium transition ${mealType===m?'bg-brand-500 text-white':'bg-ink-100 text-ink-600'}`}>
                      {mealLabel[m].emoji} {mealLabel[m].cn}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">份量 (份)</label>
                <div className="flex items-center gap-3 mt-2">
                  <button onClick={()=>setAmount(Math.max(0.5, Number((amount-0.5).toFixed(1))))} className="w-10 h-10 rounded-xl bg-ink-100 hover:bg-ink-200 flex items-center justify-center">−</button>
                  <input type="number" step="0.5" value={amount} onChange={e=>setAmount(Math.max(0.5, parseFloat(e.target.value)||0))}
                    className="input text-center text-xl font-display font-bold !py-2 flex-1 num"/>
                  <button onClick={()=>setAmount(Number((amount+0.5).toFixed(1)))} className="w-10 h-10 rounded-xl bg-ink-100 hover:bg-ink-200 flex items-center justify-center">+</button>
                </div>
                <div className="flex gap-2 mt-2">
                  {[0.5,1,1.5,2,3].map(v=>(
                    <button key={v} onClick={()=>setAmount(v)}
                      className={`flex-1 py-1.5 rounded-lg text-xs transition ${amount===v?'bg-brand-500 text-white':'bg-ink-100 text-ink-600'}`}>{v}份</button>
                  ))}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-brand-50 text-center">
                <div className="text-sm text-ink-600">本次摄入</div>
                <div className="font-display text-xl font-bold text-brand-600 num mt-1">{Math.round(recipe.calories / (recipe.servings||1) * amount)} kcal</div>
                <div className="text-xs text-ink-500 mt-1">蛋白质 {((recipe.protein / (recipe.servings||1)) * amount).toFixed(1)}g · 碳水 {((recipe.carbs / (recipe.servings||1)) * amount).toFixed(1)}g · 脂肪 {((recipe.fat / (recipe.servings||1)) * amount).toFixed(1)}g</div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-ink-100 flex justify-end gap-3">
              <button onClick={()=>setShowRecordModal(false)} className="btn-ghost">取消</button>
              <button onClick={addRecord} className="btn-primary">确认记录</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
