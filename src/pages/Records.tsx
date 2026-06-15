import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { http } from '../lib/api';
import { useAuth } from '../store/useAuth';
import { mealLabel, nutrientConfig, formatNum, goalLabel } from '../lib/constants';
import { Plus, UtensilsCrossed, Flame, TrendingUp, AlertTriangle, Trash2, Edit2, CheckCircle, XCircle, ChevronRight, X, Minus, BookOpen } from 'lucide-react';
import type { DietRecord, DailyStats, Ingredient, Recipe } from '../../shared/types';

const meals: { k: any; n: string }[] = [
  { k: 'breakfast', n: '早餐' }, { k: 'lunch', n: '午餐' }, { k: 'dinner', n: '晚餐' }, { k: 'snack', n: '加餐' }
];

export default function Records() {
  const [today, setToday] = useState<DietRecord[]>([]);
  const [stats, setStats] = useState<DailyStats | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [addType, setAddType] = useState<'recipe' | 'ingredient'>('recipe');
  const [activeMeal, setActiveMeal] = useState<any>('breakfast');
  const [selectId, setSelectId] = useState<number | null>(null);
  const [amount, setAmount] = useState(100);
  const [unitMode, setUnitMode] = useState<'serving' | 'gram'>('serving');
  const [searchKw, setSearchKw] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const nav = useNavigate();

  const selectedRecipe = addType === 'recipe' && selectId ? recipes.find(r => r.id === selectId) : null;
  const perServingWeight = selectedRecipe
    ? Math.round(selectedRecipe.ingredients.reduce((s, i) => s + i.amount, 0) / (selectedRecipe.servings || 1))
    : 0;
  const displayWeight = addType === 'recipe' && unitMode === 'serving'
    ? `${(amount * perServingWeight).toFixed(0)}g`
    : `${amount}g`;

  const servingAmount = addType === 'recipe' && unitMode === 'gram' && perServingWeight
    ? amount / perServingWeight
    : amount;

  const fetch = async () => {
    setLoading(true);
    try {
      const [t, s, ing, rc] = await Promise.all([
        http.get<DietRecord[]>('/records/today'),
        http.get<DailyStats>('/records/stats'),
        http.get<Ingredient[]>('/ingredients/all'),
        http.get<any>('/recipes', { pageSize: 50 })
      ]);
      setToday(t.data || []);
      setStats(s.data || null);
      setIngredients(ing.data || []);
      setRecipes(rc.data?.list || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const grouped = meals.map(m => ({
    ...m,
    items: today.filter(r => r.mealType === m.k)
  }));

  const calcPreview = () => {
    if (!selectId) return null;
    if (addType === 'recipe') {
      const r = recipes.find(x => x.id === selectId);
      if (!r) return null;
      const multiplier = unitMode === 'serving' ? amount : (perServingWeight ? amount / perServingWeight : 0);
      return {
        name: r.name,
        calories: r.calories * multiplier / (r.servings || 1),
        protein: r.protein * multiplier / (r.servings || 1),
        carbs: r.carbs * multiplier / (r.servings || 1),
        fat: r.fat * multiplier / (r.servings || 1)
      };
    } else {
      const i = ingredients.find(x => x.id === selectId);
      if (!i) return null;
      const ratio = amount / 100;
      return {
        name: i.name,
        calories: i.calories * ratio,
        protein: i.protein * ratio,
        carbs: i.carbs * ratio,
        fat: i.fat * ratio
      };
    }
  };

  const preview = calcPreview();

  const submitAdd = async () => {
    if (!selectId) return;
    const preview = calcPreview();
    if (!preview) return;
    if (addType === 'recipe') {
      const r = recipes.find(x => x.id === selectId)!;
      const servings = r.servings || 1;
      let recordServingAmount = amount;
      let recordWeightGram = amount * perServingWeight;
      if (unitMode === 'gram') {
        recordServingAmount = perServingWeight ? amount / perServingWeight : amount;
        recordWeightGram = amount;
      }
      await http.post('/records', {
        mealType: activeMeal, recipeId: r.id, recipeName: r.name,
        amount: recordServingAmount, unit: 'serving', weightGram: recordWeightGram,
        calories: preview.calories, protein: preview.protein,
        carbs: preview.carbs, fat: preview.fat
      });
    } else {
      const i = ingredients.find(x => x.id === selectId)!;
      await http.post('/records', {
        mealType: activeMeal, ingredientId: i.id, ingredientName: i.name,
        amount, unit: 'gram', weightGram: amount,
        calories: preview.calories, protein: preview.protein,
        carbs: preview.carbs, fat: preview.fat
      });
    }
    setShowAdd(false); setSelectId(null); setAmount(100); setUnitMode('serving');
    fetch();
  };

  const del = async (id: number) => {
    if (!confirm('确定删除这条记录？')) return;
    await http.delete(`/records/${id}`);
    fetch();
  };

  const rate = stats?.achievementRate || 0;
  const ringSize = 160, stroke = 14, radius = (ringSize - stroke) / 2, circ = 2 * Math.PI * radius;
  const dash = circ * (rate / 100);

  const filteredList = () => {
    const kw = searchKw.trim().toLowerCase();
    if (addType === 'recipe') return recipes.filter(r => !kw || r.name.toLowerCase().includes(kw)).slice(0, 30);
    return ingredients.filter(i => !kw || i.name.toLowerCase().includes(kw)).slice(0, 50);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-2xl md:text-3xl text-ink-800 flex items-center gap-2">
            <UtensilsCrossed size={26} className="text-brand-500" />今日饮食记录
          </h1>
          <p className="text-ink-500 mt-1 text-sm">
            目标：<span className="text-brand-600 font-medium">{goalLabel[user?.healthGoal || 'balance']}</span> · 实时追踪热量与营养素
          </p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus size={16} />添加记录
        </button>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-4 space-y-5">
          <div className="card p-6 text-center">
            <div className="text-sm text-ink-500 mb-2">今日达标率</div>
            <svg width={ringSize} height={ringSize} className="mx-auto ring-progress">
              <circle cx={ringSize/2} cy={ringSize/2} r={radius} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
              <circle cx={ringSize/2} cy={ringSize/2} r={radius} fill="none"
                stroke="url(#g2)" strokeWidth={stroke} strokeLinecap="round"
                strokeDasharray={`${dash} ${circ}`} />
              <defs>
                <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#34D399" /><stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
            </svg>
            <div className="-mt-[130px] mb-[60px] pointer-events-none">
              <div className={`font-display text-4xl font-bold num ${rate>=80?'text-brand-600':rate>=60?'text-warm-500':'text-danger-500'}`}>{rate}%</div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm mt-2">
              <div className="p-3 rounded-xl bg-ink-50 text-left">
                <div className="text-xs text-ink-400">已摄入</div>
                <div className="font-semibold text-ink-800 num"><Flame size={12} className="inline text-warm-500" /> {formatNum(stats?.actual.calories||0)} kcal</div>
              </div>
              <div className="p-3 rounded-xl bg-brand-50 text-left">
                <div className="text-xs text-ink-400">目标</div>
                <div className="font-semibold text-brand-700 num">{formatNum(stats?.target.calories||0)} kcal</div>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <div className="font-display font-semibold text-ink-800 mb-4">营养素对比</div>
            <div className="space-y-4">
              {nutrientConfig.map(n => {
                const actual = (stats?.actual as any)?.[n.key] || 0;
                const target = (stats?.target as any)?.[n.key] || 1;
                const pct = Math.min(120, Math.round((actual/target)*100));
                const over = pct > 120, under = pct < 70;
                return (
                  <div key={n.key}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-ink-600">{n.label}</span>
                      <span className={`num font-medium ${over?'text-danger-500':under?'text-warm-500':n.textColor}`}>
                        {formatNum(actual, n.key==='calories'?0:1)}<span className="text-ink-400 font-normal"> / {formatNum(target, n.key==='calories'?0:1)}{n.unit}</span>
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-ink-100 overflow-hidden">
                      <div className={`h-full ${over?'bg-danger-500':under?'bg-warm-500':n.color} rounded-full transition-all duration-700`} style={{width: `${pct}%`}} />
                    </div>
                  </div>
                );
              })}
            </div>
            {stats?.warnings?.length ? (
              <div className="mt-4 space-y-2">
                {stats.warnings.map((w,i) => (
                  <div key={i} className={`p-3 rounded-xl text-xs flex items-start gap-2 ${w.type==='over'?'bg-danger-50 text-danger-700':'bg-warm-50 text-warm-700'}`}>
                    {w.type==='over' ? <XCircle size={14}/> : <AlertTriangle size={14}/>}
                    <span>{w.message}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 p-3 rounded-xl bg-brand-50 text-xs text-brand-700 flex items-center gap-2">
                <CheckCircle size={14}/>各项营养素均衡，继续保持！
              </div>
            )}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-8 space-y-4">
          {loading ? (
            [...Array(4)].map((_,i)=>(<div key={i} className="card p-6 animate-pulse"><div className="h-5 bg-ink-100 rounded w-1/4 mb-4"/><div className="h-20 bg-ink-100 rounded"/></div>))
          ) : grouped.map((g, gi) => (
            <div key={g.k} className="card overflow-hidden animate-fade-up" style={{animationDelay: `${gi*60}ms`}}>
              <div className={`px-5 py-3 flex items-center justify-between ${mealLabel[g.k].color} border-b`}>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{mealLabel[g.k].emoji}</span>
                  <span className="font-semibold text-ink-800">{g.n}</span>
                  <span className="text-xs text-ink-500 num">
                    {formatNum(g.items.reduce((s,r)=>s+r.calories,0))} kcal · {g.items.length}项
                  </span>
                </div>
                <button onClick={()=>{setActiveMeal(g.k); setShowAdd(true); setUnitMode('serving'); setAmount(1);}} className="text-xs btn-ghost !py-1 !px-3">
                  <Plus size={12}/>添加
                </button>
              </div>
              <div className="p-3">
                {!g.items.length ? (
                  <div className="py-8 text-center text-ink-400 text-sm">
                    <div className="text-4xl mb-2">🍽️</div>还没有记录，点击"添加"开始记录{g.n}
                  </div>
                ) : (
                  <div className="divide-y divide-ink-50">
                    {g.items.map(r => (
                      <div key={r.id} className="py-3 px-2 flex items-center gap-4 hover:bg-ink-50 rounded-lg transition group">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-100 to-brand-200 flex items-center justify-center text-2xl shrink-0">
                          {r.recipeName ? '🥗' : '🥕'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-ink-800 flex items-center gap-2">
                            {r.recipeName || r.ingredientName}
                            {r.recipeId && <BookOpen size={12} className="text-brand-500 cursor-pointer" onClick={()=>nav(`/recipes/${r.recipeId}`)}/>}
                          </div>
                          <div className="text-xs text-ink-400 mt-0.5 num">
                            {r.recipeId ? (
                              r.servingAmount ? `${r.servingAmount}份` : (r.unit === 'serving' ? `${r.amount}份` : `${r.amount}g`)
                            ) : `${r.amount}g`} · {new Date(r.createdAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-semibold text-warm-600 num">{formatNum(r.calories)} <span className="text-xs text-ink-400">kcal</span></div>
                          <div className="text-xs text-ink-400 num mt-0.5">
                            P {formatNum(r.protein,1)} · C {formatNum(r.carbs,1)} · F {formatNum(r.fat,1)}
                          </div>
                        </div>
                        <button onClick={()=>del(r.id)} className="opacity-0 group-hover:opacity-100 transition text-ink-300 hover:text-danger-500 p-1.5">
                          <Trash2 size={16}/>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={()=>setShowAdd(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col" onClick={e=>e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-ink-100 flex items-center justify-between">
              <h3 className="font-display font-semibold text-xl text-ink-800 flex items-center gap-2">
                <Plus size={20} className="text-brand-500"/>添加饮食记录
              </h3>
              <button onClick={()=>setShowAdd(false)} className="text-ink-400 hover:text-ink-700"><X size={20}/></button>
            </div>
            <div className="flex-1 overflow-auto p-6 space-y-5">
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="label">选择餐次</label>
                  <div className="grid grid-cols-4 gap-2 mt-2">
                    {meals.map(m=>(
                      <button key={m.k} onClick={()=>setActiveMeal(m.k)}
                        className={`py-2.5 rounded-xl text-sm font-medium transition ${activeMeal===m.k?'bg-brand-500 text-white shadow-soft':'bg-ink-100 text-ink-600 hover:bg-ink-200'}`}>
                        {mealLabel[m.k].emoji} {m.n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="label">添加类型</label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <button onClick={()=>{setAddType('recipe'); setSelectId(null);}}
                    className={`py-2.5 rounded-xl text-sm font-medium transition ${addType==='recipe'?'bg-info-500 text-white shadow-soft':'bg-ink-100 text-ink-600 hover:bg-ink-200'}`}>
                    🥗 从食谱选择
                  </button>
                  <button onClick={()=>{setAddType('ingredient'); setSelectId(null);}}
                    className={`py-2.5 rounded-xl text-sm font-medium transition ${addType==='ingredient'?'bg-warm-500 text-white shadow-soft':'bg-ink-100 text-ink-600 hover:bg-ink-200'}`}>
                    🥕 从食材选择
                  </button>
                </div>
              </div>

              <div>
                <label className="label">{addType==='recipe'?'搜索食谱':'搜索食材'}</label>
                <input value={searchKw} onChange={e=>setSearchKw(e.target.value)} className="input mt-2" placeholder={`输入${addType==='recipe'?'食谱':'食材'}名称...`}/>
              </div>

              <div>
                <label className="label">选择{addType==='recipe'?'食谱':'食材'}</label>
                <div className="mt-2 max-h-48 overflow-auto border border-ink-100 rounded-xl divide-y divide-ink-50">
                  {filteredList().map((item:any) => (
                    <div key={item.id} onClick={()=>setSelectId(item.id)}
                      className={`px-4 py-3 cursor-pointer transition flex items-center justify-between ${selectId===item.id?'bg-brand-50':'hover:bg-ink-50'}`}>
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{addType==='recipe'?mealLabel[item.mealType]?.emoji||'🍽️':'🥕'}</span>
                        <div>
                          <div className="font-medium text-ink-800">{item.name}</div>
                          <div className="text-xs text-ink-400 num">
                            <Flame size={10} className="inline text-warm-500"/>
                            {addType==='recipe'
                              ? ` ${Math.round(item.calories / (item.servings||1))} kcal/份 · ${Math.round(item.ingredients.reduce((s:number,i:any)=>s+i.amount,0)/(item.servings||1))}g/份`
                              : ` ${item.calories} kcal/100g`}
                          </div>
                        </div>
                      </div>
                      {selectId===item.id && <CheckCircle size={18} className="text-brand-500"/>}
                    </div>
                  ))}
                  {!filteredList().length && <div className="py-8 text-center text-ink-400 text-sm">没有找到匹配项</div>}
                </div>
              </div>

              {selectId && (
                <div className="space-y-4">
                  {addType === 'recipe' && (
                    <div>
                      <label className="label">计量方式</label>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <button onClick={()=>{setUnitMode('serving'); setAmount(1);}}
                          className={`py-2.5 rounded-xl text-sm font-medium transition ${unitMode==='serving'?'bg-brand-500 text-white shadow-soft':'bg-ink-100 text-ink-600 hover:bg-ink-200'}`}>
                          🥘 按份数
                        </button>
                        <button onClick={()=>{setUnitMode('gram'); setAmount(perServingWeight||100);}}
                          className={`py-2.5 rounded-xl text-sm font-medium transition ${unitMode==='gram'?'bg-brand-500 text-white shadow-soft':'bg-ink-100 text-ink-600 hover:bg-ink-200'}`}>
                          ⚖️ 按克重
                        </button>
                      </div>
                      {addType === 'recipe' && selectedRecipe && (
                        <div className="mt-2 text-xs text-ink-500">
                          单份约 <span className="font-medium text-ink-700">{perServingWeight}g</span> · 单份热量 <span className="font-medium text-warm-600">{Math.round(selectedRecipe.calories / (selectedRecipe.servings||1))} kcal</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="label">份量 {unitMode==='serving' ? '(份)' : '(克)'}</label>
                    <div className="mt-2 flex items-center gap-3">
                      <button onClick={()=>setAmount(Math.max(unitMode==='serving'?0.5:10, Number((amount - (unitMode==='serving'?0.5:10)).toFixed(1))))} className="w-10 h-10 rounded-xl bg-ink-100 hover:bg-ink-200 flex items-center justify-center transition"><Minus size={16}/></button>
                      <input type="number" step={unitMode==='serving'?0.5:10} value={amount} onChange={e=>setAmount(Math.max(unitMode==='serving'?0.5:1, parseFloat(e.target.value)||0))}
                        className="input text-center text-xl font-display font-bold !py-2 flex-1"/>
                      <button onClick={()=>setAmount(Number((amount + (unitMode==='serving'?0.5:10)).toFixed(1)))} className="w-10 h-10 rounded-xl bg-ink-100 hover:bg-ink-200 flex items-center justify-center transition"><Plus size={16}/></button>
                    </div>
                    <div className="flex gap-2 mt-2">
                      {(unitMode === 'serving' ? [0.5, 1, 1.5, 2, 3] : [50, 100, 150, 200, 300]).map(v=>(
                        <button key={v} onClick={()=>setAmount(v)}
                          className={`flex-1 py-1.5 rounded-lg text-xs transition ${amount===v?'bg-brand-500 text-white':'bg-ink-100 text-ink-600 hover:bg-ink-200'}`}>
                          {v}{unitMode==='serving' ? '份' : 'g'}
                        </button>
                      ))}
                    </div>
                    {unitMode === 'serving' && perServingWeight > 0 && (
                      <div className="text-xs text-ink-400 mt-2 text-center">约 {(amount * perServingWeight).toFixed(0)}g</div>
                    )}
                  </div>

                  {preview && (
                    <div className="p-4 rounded-xl bg-gradient-to-br from-brand-50 to-warm-50 border border-brand-100">
                      <div className="text-sm font-semibold text-ink-700 mb-3 flex items-center gap-2">
                        <TrendingUp size={14} className="text-brand-500"/>营养预览 · {preview.name} · {unitMode==='serving' ? `${amount}份` : `${amount}g`}
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        <div className="text-center">
                          <div className="font-bold text-warm-600 num text-lg">{formatNum(preview.calories)}</div>
                          <div className="text-xs text-ink-400">kcal</div>
                        </div>
                        <div className="text-center">
                          <div className="font-bold text-info-600 num text-lg">{formatNum(preview.protein,1)}</div>
                          <div className="text-xs text-ink-400">蛋白质g</div>
                        </div>
                        <div className="text-center">
                          <div className="font-bold text-warm-500 num text-lg">{formatNum(preview.carbs,1)}</div>
                          <div className="text-xs text-ink-400">碳水g</div>
                        </div>
                        <div className="text-center">
                          <div className="font-bold text-pink-500 num text-lg">{formatNum(preview.fat,1)}</div>
                          <div className="text-xs text-ink-400">脂肪g</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-ink-100 flex justify-end gap-3">
              <button onClick={()=>setShowAdd(false)} className="btn-ghost">取消</button>
              <button onClick={submitAdd} disabled={!selectId} className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
                <CheckCircle size={16}/>确认添加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
