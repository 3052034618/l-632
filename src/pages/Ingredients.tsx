import { useEffect, useState } from 'react';
import { http } from '../lib/api';
import { formatNum } from '../lib/constants';
import { Carrot, Plus, Search, Trash2, Edit2, Save, X, Flame, AlertTriangle, CheckCircle, Filter } from 'lucide-react';
import type { Ingredient } from '../../shared/types';

const categories = ['全部', '谷薯类', '蔬菜类', '水果类', '肉蛋类', '奶类', '豆类', '油脂类', '水产类', '坚果类'];
const allergenTags = ['花生', '海鲜', '蛋奶', '麸质', '大豆', '坚果', '鱼类', '甲壳类', '芝麻', '芹菜', '芥末', '硫磺'];

type FormState = Partial<Ingredient> & { allergenTags: string[] };

const emptyForm: FormState = {
  name: '', category: '谷薯类', calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0,
  vitaminA: 0, vitaminC: 0, calcium: 0, iron: 0, isAllergen: false, allergenTags: []
};

export default function Ingredients() {
  const [list, setList] = useState<Ingredient[]>([]);
  const [cats, setCats] = useState<string[]>([]);
  const [kw, setKw] = useState('');
  const [cat, setCat] = useState('全部');
  const [onlyAllergen, setOnlyAllergen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>({ ...emptyForm });
  const [submitting, setSubmitting] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try {
      const [l, c] = await Promise.all([
        http.get<Ingredient[]>('/ingredients'),
        http.get<string[]>('/ingredients/categories')
      ]);
      setList(l.data || []);
      setCats(['全部', ...(c.data || [])]);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const filtered = list.filter(i => {
    if (kw && !i.name.toLowerCase().includes(kw.toLowerCase())) return false;
    if (cat !== '全部' && i.category !== cat) return false;
    if (onlyAllergen && !i.isAllergen) return false;
    return true;
  });

  const stats = {
    total: list.length,
    allergen: list.filter(i => i.isAllergen).length,
    categories: cats.length - 1,
    avgCal: list.length ? Math.round(list.reduce((s, i) => s + i.calories, 0) / list.length) : 0
  };

  const openEdit = (i: Ingredient) => {
    setEditingId(i.id);
    setForm({ ...i, allergenTags: [...i.allergenTags] });
    setShowForm(true);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
  };

  const submit = async () => {
    if (!form.name?.trim()) return alert('请输入食材名称');
    setSubmitting(true);
    try {
      const payload: any = {
        ...form,
        name: form.name!.trim(),
        isAllergen: form.allergenTags!.length > 0 || form.isAllergen
      };
      if (editingId) {
        await http.put(`/ingredients/${editingId}`, payload);
      } else {
        await http.post('/ingredients', payload);
      }
      setShowForm(false);
      fetch();
    } finally { setSubmitting(false); }
  };

  const del = async (id: number, name: string) => {
    if (!confirm(`确定删除食材「${name}」？关联的食谱可能受影响`)) return;
    await http.delete(`/ingredients/${id}`);
    fetch();
  };

  const toggleTag = (tag: string) => {
    setForm(f => {
      const tags = f.allergenTags!.includes(tag)
        ? f.allergenTags!.filter(t => t !== tag)
        : [...f.allergenTags!, tag];
      return { ...f, allergenTags: tags, isAllergen: tags.length > 0 };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-2xl md:text-3xl text-ink-800 flex items-center gap-2">
            <Carrot size={26} className="text-brand-500" />食材库管理
          </h1>
          <p className="text-ink-500 mt-1 text-sm">管理食材营养数据与过敏原信息，仅管理员可操作</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus size={16}/>新增食材</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { l: '食材总数', v: stats.total, emoji: '🥗', c: 'text-brand-600', bg: 'from-brand-50' },
          { l: '过敏原种类', v: stats.allergen, emoji: '⚠️', c: 'text-danger-600', bg: 'from-danger-50' },
          { l: '分类数量', v: stats.categories, emoji: '📂', c: 'text-info-600', bg: 'from-info-50' },
          { l: '平均热量', v: `${stats.avgCal}kcal`, emoji: '🔥', c: 'text-warm-600', bg: 'from-warm-50' }
        ].map((s, i) => (
          <div key={i} className={`card p-5 bg-gradient-to-br ${s.bg}`}>
            <div className="text-2xl mb-2">{s.emoji}</div>
            <div className={`font-display text-3xl font-bold ${s.c} num`}>{s.v}</div>
            <div className="text-xs text-ink-500 mt-1">{s.l}</div>
          </div>
        ))}
      </div>

      <div className="card p-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-ink-500"><Filter size={16}/>筛选：</div>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400"/>
          <input value={kw} onChange={e=>setKw(e.target.value)} className="input !pl-10 w-full" placeholder="搜索食材名称..."/>
        </div>
        <select value={cat} onChange={e=>setCat(e.target.value)} className="input !py-2 max-w-[160px]">
          {cats.map(c=><option key={c}>{c}</option>)}
        </select>
        <label className="flex items-center gap-2 cursor-pointer text-sm text-ink-600">
          <input type="checkbox" checked={onlyAllergen} onChange={e=>setOnlyAllergen(e.target.checked)}
            className="w-4 h-4 rounded text-brand-500 border-ink-300"/>
          仅显示含过敏原
        </label>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50 text-ink-600 text-sm">
              <tr>
                <th className="text-left px-5 py-3 font-medium">食材</th>
                <th className="text-left px-5 py-3 font-medium">分类</th>
                <th className="text-right px-5 py-3 font-medium num">热量</th>
                <th className="text-right px-5 py-3 font-medium num">蛋白质</th>
                <th className="text-right px-5 py-3 font-medium num">碳水</th>
                <th className="text-right px-5 py-3 font-medium num">脂肪</th>
                <th className="text-left px-5 py-3 font-medium">膳食纤维</th>
                <th className="text-left px-5 py-3 font-medium">维A</th>
                <th className="text-left px-5 py-3 font-medium">维C</th>
                <th className="text-left px-5 py-3 font-medium">钙</th>
                <th className="text-left px-5 py-3 font-medium">铁</th>
                <th className="text-left px-5 py-3 font-medium">过敏原</th>
                <th className="text-center px-5 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {loading ? [...Array(8)].map((_,i)=>(
                <tr key={i}><td colSpan={13} className="px-5 py-4"><div className="h-5 bg-ink-100 rounded animate-pulse"/></td></tr>
              )) : filtered.map((ing, idx) => (
                <tr key={ing.id} className="hover:bg-ink-50 transition animate-fade-up" style={{animationDelay: `${idx*20}ms`}}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-50 to-brand-100 flex items-center justify-center text-lg">🥗</div>
                      <div className="font-medium text-ink-800">{ing.name}</div>
                    </div>
                  </td>
                  <td className="px-5 py-3"><span className="chip bg-ink-50 text-ink-600 text-xs">{ing.category}</span></td>
                  <td className="px-5 py-3 text-right num font-medium text-warm-600">{ing.calories}</td>
                  <td className="px-5 py-3 text-right num text-info-600">{ing.protein}g</td>
                  <td className="px-5 py-3 text-right num text-warm-500">{ing.carbs}g</td>
                  <td className="px-5 py-3 text-right num text-pink-600">{ing.fat}g</td>
                  <td className="px-5 py-3 num text-ink-600">{ing.fiber}g</td>
                  <td className="px-5 py-3 num text-ink-500 text-xs">{ing.vitaminA ?? '—'}μg</td>
                  <td className="px-5 py-3 num text-ink-500 text-xs">{ing.vitaminC ?? '—'}mg</td>
                  <td className="px-5 py-3 num text-ink-500 text-xs">{ing.calcium ?? '—'}mg</td>
                  <td className="px-5 py-3 num text-ink-500 text-xs">{ing.iron ?? '—'}mg</td>
                  <td className="px-5 py-3">
                    {ing.isAllergen ? (
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {ing.allergenTags.slice(0,3).map(t=>(
                          <span key={t} className="px-1.5 py-0.5 text-[10px] rounded bg-danger-100 text-danger-600">{t}</span>
                        ))}
                        {ing.allergenTags.length > 3 && <span className="text-[10px] text-danger-500">+{ing.allergenTags.length-3}</span>}
                      </div>
                    ) : <span className="text-xs text-ink-300">—</span>}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={()=>openEdit(ing)} className="p-2 rounded-lg hover:bg-brand-50 text-ink-400 hover:text-brand-600 transition"><Edit2 size={15}/></button>
                      <button onClick={()=>del(ing.id, ing.name)} className="p-2 rounded-lg hover:bg-danger-50 text-ink-400 hover:text-danger-600 transition"><Trash2 size={15}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && !loading && (
          <div className="py-16 text-center">
            <div className="text-5xl mb-3">🥬</div>
            <div className="text-ink-500">没有符合条件的食材</div>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={()=>setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e=>e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-ink-100 flex items-center justify-between">
              <h3 className="font-display font-semibold text-xl text-ink-800 flex items-center gap-2">
                {editingId ? <><Edit2 size={20} className="text-brand-500"/>编辑食材</> : <><Plus size={20} className="text-brand-500"/>新增食材</>}
              </h3>
              <button onClick={()=>setShowForm(false)} className="text-ink-400 hover:text-ink-700"><X size={20}/></button>
            </div>
            <div className="flex-1 overflow-auto p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="label">食材名称 *</label>
                  <input value={form.name} onChange={e=>setForm(f=>({...f, name: e.target.value}))} className="input mt-2" placeholder="例如：鸡胸肉"/>
                </div>
                <div>
                  <label className="label">分类</label>
                  <select value={form.category} onChange={e=>setForm(f=>({...f, category: e.target.value}))} className="input mt-2">
                    {categories.slice(1).map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label flex items-center gap-2">
                    <Flame size={14} className="text-warm-500"/>热量 (kcal/100g) *
                  </label>
                  <input type="number" value={form.calories||''} onChange={e=>setForm(f=>({...f, calories: parseFloat(e.target.value)||0}))} className="input mt-2 num"/>
                </div>
              </div>

              <div>
                <label className="label">宏量营养素 (g/100g)</label>
                <div className="grid grid-cols-4 gap-3 mt-2">
                  <div>
                    <div className="text-xs text-info-600 mb-1">蛋白质</div>
                    <input type="number" step="0.1" value={form.protein||''} onChange={e=>setForm(f=>({...f, protein: parseFloat(e.target.value)||0}))} className="input text-sm num !py-2"/>
                  </div>
                  <div>
                    <div className="text-xs text-warm-600 mb-1">碳水</div>
                    <input type="number" step="0.1" value={form.carbs||''} onChange={e=>setForm(f=>({...f, carbs: parseFloat(e.target.value)||0}))} className="input text-sm num !py-2"/>
                  </div>
                  <div>
                    <div className="text-xs text-pink-600 mb-1">脂肪</div>
                    <input type="number" step="0.1" value={form.fat||''} onChange={e=>setForm(f=>({...f, fat: parseFloat(e.target.value)||0}))} className="input text-sm num !py-2"/>
                  </div>
                  <div>
                    <div className="text-xs text-brand-600 mb-1">纤维</div>
                    <input type="number" step="0.1" value={form.fiber||''} onChange={e=>setForm(f=>({...f, fiber: parseFloat(e.target.value)||0}))} className="input text-sm num !py-2"/>
                  </div>
                </div>
              </div>

              <div>
                <label className="label">微量营养素</label>
                <div className="grid grid-cols-4 gap-3 mt-2">
                  <div>
                    <div className="text-xs text-ink-500 mb-1">维A (μg)</div>
                    <input type="number" value={form.vitaminA ?? ''} onChange={e=>{ const v = e.target.value; setForm(f=>({...f, vitaminA: v === '' ? undefined : (parseFloat(v) ?? 0)})); }} className="input text-sm num !py-2"/>
                  </div>
                  <div>
                    <div className="text-xs text-ink-500 mb-1">维C (mg)</div>
                    <input type="number" value={form.vitaminC ?? ''} onChange={e=>{ const v = e.target.value; setForm(f=>({...f, vitaminC: v === '' ? undefined : (parseFloat(v) ?? 0)})); }} className="input text-sm num !py-2"/>
                  </div>
                  <div>
                    <div className="text-xs text-ink-500 mb-1">钙 (mg)</div>
                    <input type="number" value={form.calcium ?? ''} onChange={e=>{ const v = e.target.value; setForm(f=>({...f, calcium: v === '' ? undefined : (parseFloat(v) ?? 0)})); }} className="input text-sm num !py-2"/>
                  </div>
                  <div>
                    <div className="text-xs text-ink-500 mb-1">铁 (mg)</div>
                    <input type="number" step="0.1" value={form.iron ?? ''} onChange={e=>{ const v = e.target.value; setForm(f=>({...f, iron: v === '' ? undefined : (parseFloat(v) ?? 0)})); }} className="input text-sm num !py-2"/>
                  </div>
                </div>
              </div>

              <div>
                <label className="label flex items-center gap-2">
                  <AlertTriangle size={14} className="text-danger-500"/>过敏原标签
                </label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {allergenTags.map(t => {
                    const sel = form.allergenTags!.includes(t);
                    return (
                      <button key={t} onClick={()=>toggleTag(t)} type="button"
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${sel?'bg-danger-500 text-white shadow-soft':'bg-ink-100 text-ink-600 hover:bg-ink-200'}`}>
                        {sel && <CheckCircle size={10} className="inline mr-1"/>}{t}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-ink-100 flex justify-end gap-3">
              <button onClick={()=>setShowForm(false)} className="btn-ghost">取消</button>
              <button onClick={submit} disabled={submitting} className="btn-primary disabled:opacity-60">
                <Save size={16}/>{submitting ? '保存中...' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
