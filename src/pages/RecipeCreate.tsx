import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { http } from '../lib/api';
import { mealLabel, formatNum } from '../lib/constants';
import { useAuth } from '../store/useAuth';
import { PlusCircle, BookOpen, Flame, Carrot, Trash2, Minus, Plus, Clock, CheckCircle, AlertTriangle, Search } from 'lucide-react';
import type { Ingredient, RecipeIngredient } from '../../shared/types';

const meals = [
  { k: 'breakfast', n: '早餐' }, { k: 'lunch', n: '午餐' }, { k: 'dinner', n: '晚餐' }, { k: 'snack', n: '加餐' }
];

export default function RecipeCreate() {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [mealType, setMealType] = useState<any>('lunch');
  const [prepTime, setPrepTime] = useState(10);
  const [cookTime, setCookTime] = useState(20);
  const [servings, setServings] = useState(2);
  const [selectedIngs, setSelectedIngs] = useState<RecipeIngredient[]>([]);
  const [steps, setSteps] = useState<string[]>(['']);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [ingKw, setIngKw] = useState('');
  const [showIngPicker, setShowIngPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    http.get<Ingredient[]>('/ingredients/all').then(r => setIngredients(r.data || []));
  }, []);

  const filteredIngs = ingredients.filter(i =>
    !ingKw || i.name.toLowerCase().includes(ingKw.toLowerCase())
  ).slice(0, 60);

  const addIng = (i: Ingredient) => {
    if (selectedIngs.find(x => x.ingredientId === i.id)) return;
    setSelectedIngs(s => [...s, { ingredientId: i.id, ingredientName: i.name, amount: 100 }]);
    setShowIngPicker(false);
    setIngKw('');
  };

  const updateIngAmount = (id: number, amount: number) => {
    setSelectedIngs(s => s.map(x => x.ingredientId === id ? { ...x, amount: Math.max(1, amount) } : x));
  };

  const removeIng = (id: number) => {
    setSelectedIngs(s => s.filter(x => x.ingredientId !== id));
  };

  const updateStep = (i: number, v: string) => {
    setSteps(s => s.map((x, idx) => idx === i ? v : x));
  };

  const addStep = () => setSteps(s => [...s, '']);
  const removeStep = (i: number) => {
    if (steps.length <= 1) return;
    setSteps(s => s.filter((_, idx) => idx !== i));
  };

  const calcNutrition = () => {
    let c = 0, p = 0, cb = 0, f = 0;
    selectedIngs.forEach(si => {
      const ing = ingredients.find(i => i.id === si.ingredientId);
      if (!ing) return;
      const ratio = si.amount / 100;
      c += ing.calories * ratio;
      p += ing.protein * ratio;
      cb += ing.carbs * ratio;
      f += ing.fat * ratio;
    });
    return { calories: c, protein: p, carbs: cb, fat: f };
  };

  const nut = calcNutrition();

  const allergenWarnings = () => {
    const userAllergies = user?.allergies || [];
    const warnings: string[] = [];
    selectedIngs.forEach(si => {
      const ing = ingredients.find(i => i.id === si.ingredientId);
      if (!ing) return;
      if (ing.isAllergen && ing.allergenTags.some((t: string) => userAllergies.includes(t))) {
        warnings.push(`${ing.name}含有过敏原：${ing.allergenTags.join('、')}`);
      }
    });
    return [...new Set(warnings)];
  };

  const warnings = allergenWarnings();

  const submit = async () => {
    if (!name.trim()) return alert('请输入食谱名称');
    if (!selectedIngs.length) return alert('请至少添加一种食材');
    if (steps.filter(s => s.trim()).length < 1) return alert('请至少填写一个制作步骤');
    setSubmitting(true);
    try {
      const r = await http.post<any>('/recipes', {
        name: name.trim(),
        description: desc.trim(),
        mealType, prepTime, cookTime, servings,
        ingredients: selectedIngs.map(si => ({ ingredientId: si.ingredientId, amount: si.amount })),
        steps: steps.filter(s => s.trim()),
        calories: Math.round(nut.calories),
        protein: +nut.protein.toFixed(1),
        carbs: +nut.carbs.toFixed(1),
        fat: +nut.fat.toFixed(1)
      });
      alert('食谱创建成功！已提交营养师审核');
      nav(`/recipes/${r.data.id}`);
    } finally { setSubmitting(false); }
  };

  const totalIngAmount = selectedIngs.reduce((s, x) => s + x.amount, 0);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="font-display font-bold text-2xl md:text-3xl text-ink-800 flex items-center gap-2">
          <PlusCircle size={26} className="text-brand-500" />创建自定义食谱
        </h1>
        <p className="text-ink-500 mt-1 text-sm">填写食谱信息，提交后由营养师审核通过即可公开分享</p>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-8 space-y-5">
          <div className="card p-6 space-y-5">
            <h2 className="font-display font-semibold text-lg text-ink-800 border-b border-ink-100 pb-3">📝 基本信息</h2>
            <div className="space-y-4">
              <div>
                <label className="label">食谱名称 *</label>
                <input value={name} onChange={e=>setName(e.target.value)} className="input mt-2" placeholder="例如：藜麦鸡胸肉沙拉碗"/>
              </div>
              <div>
                <label className="label">食谱简介</label>
                <textarea value={desc} onChange={e=>setDesc(e.target.value)} rows={3} className="input mt-2 resize-none" placeholder="描述这道菜的特点、口味..."/>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="label">适合餐次</label>
                  <div className="grid grid-cols-2 gap-1.5 mt-2">
                    {meals.map(m=>(
                      <button key={m.k} onClick={()=>setMealType(m.k)}
                        className={`py-2 rounded-lg text-sm transition ${mealType===m.k?'bg-brand-500 text-white':'bg-ink-100 text-ink-600 hover:bg-ink-200'}`}>
                        {mealLabel[m.k].emoji}{m.n}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">准备时间 (分钟)</label>
                  <input type="number" value={prepTime} onChange={e=>setPrepTime(Math.max(0,parseInt(e.target.value)||0))} className="input mt-2 num"/>
                </div>
                <div>
                  <label className="label">烹饪时间 (分钟)</label>
                  <input type="number" value={cookTime} onChange={e=>setCookTime(Math.max(0,parseInt(e.target.value)||0))} className="input mt-2 num"/>
                </div>
                <div>
                  <label className="label">份量 (人份)</label>
                  <input type="number" value={servings} onChange={e=>setServings(Math.max(1,parseInt(e.target.value)||1))} className="input mt-2 num"/>
                </div>
              </div>
            </div>
          </div>

          <div className="card p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <h2 className="font-display font-semibold text-lg text-ink-800">🥕 食材清单 ({selectedIngs.length}种)</h2>
              <button onClick={()=>setShowIngPicker(true)} className="btn-ghost !py-2">
                <Plus size={14}/>添加食材
              </button>
            </div>

            {warnings.length > 0 && (
              <div className="space-y-2">
                {warnings.map((w,i)=>(
                  <div key={i} className="p-3 rounded-xl bg-danger-50 text-danger-700 text-xs flex items-start gap-2">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5"/>
                    <span>⚠️ {w}</span>
                  </div>
                ))}
              </div>
            )}

            {!selectedIngs.length ? (
              <div className="py-10 text-center text-ink-400">
                <div className="text-5xl mb-3">🥬</div>
                <p className="text-sm">点击上方「添加食材」开始构建你的食谱</p>
              </div>
            ) : (
              <div className="divide-y divide-ink-50">
                {selectedIngs.map((si, idx) => {
                  const ing = ingredients.find(i => i.id === si.ingredientId);
                  const ratio = si.amount / 100;
                  return (
                    <div key={si.ingredientId} className="py-3 flex items-center gap-4">
                      <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center text-sm font-bold shrink-0">{idx+1}</div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-ink-800">{si.ingredientName}</div>
                        {ing && (
                          <div className="text-xs text-ink-400 num mt-0.5">
                            <Flame size={10} className="inline text-warm-500"/> {(ing.calories*ratio).toFixed(0)} kcal · P{(ing.protein*ratio).toFixed(1)} C{(ing.carbs*ratio).toFixed(1)} F{(ing.fat*ratio).toFixed(1)}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={()=>updateIngAmount(si.ingredientId, si.amount-10)} className="w-8 h-8 rounded-lg bg-ink-100 hover:bg-ink-200 flex items-center justify-center"><Minus size={14}/></button>
                        <input type="number" value={si.amount} onChange={e=>updateIngAmount(si.ingredientId, parseInt(e.target.value)||0)}
                          className="w-20 text-center !py-1.5 !px-2 input num text-sm"/>
                        <span className="text-xs text-ink-400">g</span>
                        <button onClick={()=>updateIngAmount(si.ingredientId, si.amount+10)} className="w-8 h-8 rounded-lg bg-ink-100 hover:bg-ink-200 flex items-center justify-center"><Plus size={14}/></button>
                      </div>
                      <button onClick={()=>removeIng(si.ingredientId)} className="text-ink-300 hover:text-danger-500 p-1.5 shrink-0"><Trash2 size={16}/></button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <h2 className="font-display font-semibold text-lg text-ink-800">👨‍🍳 制作步骤</h2>
              <button onClick={addStep} className="btn-ghost !py-2"><Plus size={14}/>添加步骤</button>
            </div>
            <div className="space-y-3">
              {steps.map((st, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white font-bold flex items-center justify-center shrink-0 shadow-soft">{i+1}</div>
                  <div className="flex-1 flex gap-2">
                    <textarea value={st} onChange={e=>updateStep(i, e.target.value)} rows={2}
                      className="input resize-none" placeholder={`第${i+1}步：描述具体操作...`}/>
                    {steps.length > 1 && (
                      <button onClick={()=>removeStep(i)} className="text-ink-300 hover:text-danger-500 p-2 shrink-0"><Trash2 size={16}/></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 space-y-5">
          <div className="card p-6 sticky top-8">
            <h2 className="font-display font-semibold text-lg text-ink-800 mb-4 border-b border-ink-100 pb-3">💡 营养预览</h2>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="p-4 rounded-xl bg-gradient-to-br from-warm-50 to-orange-50 text-center">
                <div className="text-3xl font-display font-bold text-warm-600 num">{formatNum(nut.calories)}</div>
                <div className="text-xs text-ink-500 mt-1">总热量 kcal</div>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-info-50 to-blue-50 text-center">
                <div className="text-3xl font-display font-bold text-info-600 num">{totalIngAmount}</div>
                <div className="text-xs text-ink-500 mt-1">食材总量 g</div>
              </div>
            </div>
            <div className="space-y-3.5">
              {[
                { k: 'protein', l: '蛋白质', v: nut.protein, c: 'text-info-600', bg: 'bg-info-500', unit: 'g' },
                { k: 'carbs', l: '碳水化合物', v: nut.carbs, c: 'text-warm-600', bg: 'bg-warm-500', unit: 'g' },
                { k: 'fat', l: '脂肪', v: nut.fat, c: 'text-pink-600', bg: 'bg-pink-500', unit: 'g' }
              ].map(n => {
                const maxV = Math.max(100, (nut.protein + nut.carbs + nut.fat) || 1);
                const pct = (n.v / maxV) * 100;
                return (
                  <div key={n.k}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-ink-600">{n.l}</span>
                      <span className={`font-semibold num ${n.c}`}>{n.v.toFixed(1)}<span className="text-ink-400 font-normal text-xs"> {n.unit}</span></span>
                    </div>
                    <div className="h-2 rounded-full bg-ink-100 overflow-hidden">
                      <div className={`h-full ${n.bg} rounded-full`} style={{width: `${Math.min(100,pct)}%`}}/>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 pt-5 border-t border-ink-100 space-y-3">
              <div className="flex items-center justify-between text-sm text-ink-500">
                <span className="flex items-center gap-1.5"><Clock size={14}/>总耗时</span>
                <span className="font-medium text-ink-800 num">{prepTime + cookTime} 分钟</span>
              </div>
              <div className="flex items-center justify-between text-sm text-ink-500">
                <span className="flex items-center gap-1.5">🍽️每份</span>
                <span className="font-medium text-ink-800 num">{formatNum(nut.calories / Math.max(1,servings))} kcal/人</span>
              </div>
              <div className="flex items-center justify-between text-sm text-ink-500">
                <span className="flex items-center gap-1.5">📋 审核状态</span>
                <span className="chip bg-warm-50 text-warm-600">待审核</span>
              </div>
            </div>
            <button onClick={submit} disabled={submitting} className="btn-primary w-full mt-6 disabled:opacity-60">
              <CheckCircle size={16}/>{submitting ? '提交中...' : '提交审核'}
            </button>
            <p className="text-xs text-ink-400 text-center mt-3">提交后营养师将在24小时内审核</p>
          </div>
        </div>
      </div>

      {showIngPicker && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={()=>setShowIngPicker(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col" onClick={e=>e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-ink-100 flex items-center justify-between">
              <h3 className="font-display font-semibold text-xl text-ink-800 flex items-center gap-2"><Carrot size={20} className="text-brand-500"/>选择食材</h3>
              <button onClick={()=>setShowIngPicker(false)} className="text-ink-400 hover:text-ink-700 text-xl">×</button>
            </div>
            <div className="p-4 border-b border-ink-50">
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400"/>
                <input value={ingKw} onChange={e=>setIngKw(e.target.value)} className="input !pl-10" placeholder="搜索食材名称（如鸡胸、番茄、牛奶...）"/>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-2">
              <div className="grid sm:grid-cols-2 gap-2">
                {filteredIngs.map(i => {
                  const selected = !!selectedIngs.find(x => x.ingredientId === i.id);
                  return (
                    <div key={i.id} onClick={()=>addIng(i)}
                      className={`p-3 rounded-xl cursor-pointer transition flex items-center gap-3 ${selected?'bg-brand-50 border-2 border-brand-300':'hover:bg-ink-50 border-2 border-transparent'}`}>
                      <div className="w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center text-xl shrink-0">🥗</div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-ink-800 text-sm flex items-center gap-1.5">
                          {i.name}
                          {i.isAllergen && <span className="text-[10px] px-1.5 py-0.5 rounded bg-danger-100 text-danger-600">含过敏原</span>}
                        </div>
                        <div className="text-xs text-ink-400 num mt-0.5">
                          {i.calories}kcal · P{i.protein} C{i.carbs} F{i.fat} · {i.category}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
