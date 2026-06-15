import { useEffect, useState } from 'react';
import { http } from '../lib/api';
import { useAuth } from '../store/useAuth';
import { goalLabel, roleLabel, formatNum } from '../lib/constants';
import { Ruler, Scale, Target, AlertTriangle, Save, Edit2, CheckCircle, Heart, UtensilsCrossed, Award, Calendar, X, Search } from 'lucide-react';
import type { Ingredient } from '../../shared/types';

const goals = [
  { k: 'lose', n: '减脂', desc: '摄入低于消耗，降低体脂率', emoji: '🔥' },
  { k: 'gain', n: '增肌', desc: '高蛋白摄入，配合力量训练', emoji: '💪' },
  { k: 'maintain', n: '保持', desc: '摄入消耗平衡，维持体重', emoji: '⚖️' },
  { k: 'balance', n: '均衡营养', desc: '全面营养素，健康优先', emoji: '🌈' }
];

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState<any>({});
  const [allergies, setAllergies] = useState<Ingredient[]>([]);
  const [userAllergies, setUserAllergies] = useState<number[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showAllergies, setShowAllergies] = useState(false);
  const [allergyKw, setAllergyKw] = useState('');
  const [stats, setStats] = useState<any>({ records: 0, favorites: 0, recipes: 0, streak: 7 });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name, email: user.email,
        height: user.height, weight: user.weight,
        age: user.age || 25, gender: user.gender || 'male',
        healthGoal: user.healthGoal, dailyCalorieTarget: user.dailyCalorieTarget
      });
      setUserAllergies([...user.allergies]);
    }
    http.get<Ingredient[]>('/ingredients/all').then(r => setAllergies(r.data || [])).catch(()=>{});
    http.get<any>('/records/today').then(r => setStats(s => ({ ...s, records: r.data?.length || 0 }))).catch(()=>{});
    http.get<any>('/recipes/favorites').then(r => setStats(s => ({ ...s, favorites: r.data?.length || 0 }))).catch(()=>{});
  }, [user]);

  const bmi = form.weight && form.height ? (form.weight / Math.pow(form.height / 100, 2)).toFixed(1) : '0';
  const bmiLevel = (() => {
    const v = parseFloat(bmi);
    if (v < 18.5) return { label: '偏瘦', cls: 'text-info-600 bg-info-50' };
    if (v < 24) return { label: '正常', cls: 'text-brand-600 bg-brand-50' };
    if (v < 28) return { label: '超重', cls: 'text-warm-600 bg-warm-50' };
    return { label: '肥胖', cls: 'text-danger-600 bg-danger-50' };
  })();

  const save = async () => {
    if (!form.name?.trim()) return alert('请输入昵称');
    if (form.height < 50 || form.height > 250) return alert('身高范围 50-250 cm');
    if (form.weight < 20 || form.weight > 300) return alert('体重范围 20-300 kg');
    setSaving(true);
    try {
      await updateProfile({ ...form, allergies: userAllergies });
      setEditing(false);
    } finally { setSaving(false); }
  };

  const toggleAllergy = (id: number) => {
    setUserAllergies(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);
  };

  const selectedAllergenNames = allergies.filter(a => userAllergies.includes(a.id)).map(a => a.name);
  const filteredAllergies = allergies.filter(a =>
    !allergyKw || a.name.toLowerCase().includes(allergyKw.toLowerCase())
  ).slice(0, 60);
  const initial = user?.name?.charAt(0) || 'U';
  const target = (form.dailyCalorieTarget || user?.dailyCalorieTarget || 2000);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="card overflow-hidden">
        <div className="h-36 bg-gradient-to-br from-brand-400 via-brand-500 to-emerald-500 relative">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-6 left-10 text-5xl">🥗</div>
            <div className="absolute top-10 right-20 text-4xl">🍎</div>
            <div className="absolute bottom-4 left-1/3 text-3xl">🥕</div>
          </div>
          <div className="absolute -bottom-14 left-8">
            <div className="w-28 h-28 rounded-2xl bg-white p-1.5 shadow-xl">
              <div className="w-full h-full rounded-xl bg-gradient-to-br from-brand-300 via-brand-400 to-brand-600 flex items-center justify-center text-white text-5xl font-display font-bold shadow-inner">{initial}</div>
            </div>
          </div>
          <button onClick={() => editing ? setEditing(false) : setEditing(true)}
            className="absolute top-5 right-5 bg-white/95 backdrop-blur px-4 py-2 rounded-xl text-sm font-medium text-ink-700 hover:bg-white transition shadow-soft">
            {editing ? <><X size={14}/>取消编辑</> : <><Edit2 size={14}/>编辑资料</>}
          </button>
        </div>
        <div className="pt-20 px-8 pb-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-display font-bold text-2xl text-ink-800">{user?.name}</h2>
                <span className={`chip ${roleLabel[user?.role || 'user'].cls}`}>{roleLabel[user?.role || 'user'].cn}</span>
              </div>
              <div className="text-ink-500 text-sm mt-1">{user?.email} · 加入于 {new Date(user?.createdAt || Date.now()).toLocaleDateString('zh-CN')}</div>
            </div>
            <div className="flex items-center gap-3">
              <div className={`chip px-4 py-2 ${bmiLevel.cls}`}>
                BMI {bmi} · {bmiLevel.label}
              </div>
              <div className="chip px-4 py-2 bg-warm-50 text-warm-600">
                🎯 {goalLabel[form.healthGoal || user?.healthGoal || 'balance']}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4 mt-8">
            {[
              { i: <Calendar className="text-info-500" size={20}/>, l: '连续打卡', v: `${stats.streak}天`, c: 'text-info-600' },
              { i: <UtensilsCrossed className="text-brand-500" size={20}/>, l: '今日记录', v: `${stats.records}条`, c: 'text-brand-600' },
              { i: <Heart className="text-danger-500" size={20}/>, l: '收藏食谱', v: `${stats.favorites}个`, c: 'text-danger-600' },
              { i: <Award className="text-warm-500" size={20}/>, l: '每日目标', v: `${target}kcal`, c: 'text-warm-600' }
            ].map((s, i) => (
              <div key={i} className="p-4 rounded-xl bg-gradient-to-br from-ink-50 to-white border border-ink-100">
                <div className="flex items-center gap-2 text-ink-400 text-xs mb-2">{s.i}{s.l}</div>
                <div className={`font-display text-2xl font-bold num ${s.c}`}>{s.v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="card p-6 space-y-5">
          <h3 className="font-display font-semibold text-lg text-ink-800 border-b border-ink-100 pb-3">👤 基本信息</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">昵称</label>
                <input value={form.name||''} disabled={!editing} onChange={e=>setForm(f=>({...f, name:e.target.value}))} className="input mt-2 disabled:bg-ink-50 disabled:cursor-not-allowed"/>
              </div>
              <div>
                <label className="label">邮箱</label>
                <input value={form.email||''} disabled className="input mt-2 bg-ink-50 cursor-not-allowed text-ink-400"/>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label flex items-center gap-1"><Ruler size={12} className="text-brand-500"/>身高 (cm)</label>
                <input type="number" value={form.height||''} disabled={!editing} onChange={e=>setForm(f=>({...f, height:parseFloat(e.target.value)||0}))} className="input mt-2 num disabled:bg-ink-50"/>
              </div>
              <div>
                <label className="label flex items-center gap-1"><Scale size={12} className="text-brand-500"/>体重 (kg)</label>
                <input type="number" step="0.1" value={form.weight||''} disabled={!editing} onChange={e=>setForm(f=>({...f, weight:parseFloat(e.target.value)||0}))} className="input mt-2 num disabled:bg-ink-50"/>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">年龄</label>
                <input type="number" value={form.age||''} disabled={!editing} onChange={e=>setForm(f=>({...f, age:parseInt(e.target.value)||0}))} className="input mt-2 num disabled:bg-ink-50"/>
              </div>
              <div>
                <label className="label">性别</label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {[{k:'male',n:'👨 男'},{k:'female',n:'👩 女'}].map(g=>(
                    <button key={g.k} disabled={!editing} onClick={()=>setForm(f=>({...f, gender:g.k}))}
                      className={`py-2 rounded-lg text-sm transition ${form.gender===g.k?'bg-brand-500 text-white':'bg-ink-100 text-ink-600'} ${!editing?'opacity-70 cursor-not-allowed':'hover:bg-ink-200'}`}>{g.n}</button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <label className="label flex items-center gap-1"><Target size={12} className="text-warm-500"/>健康目标</label>
              <div className="grid grid-cols-2 gap-2.5 mt-2">
                {goals.map(g => (
                  <button key={g.k} disabled={!editing} onClick={()=>setForm(f=>({...f, healthGoal:g.k}))}
                    className={`p-3 rounded-xl text-left transition border-2 ${form.healthGoal===g.k?'border-brand-400 bg-brand-50':'border-transparent bg-ink-50 hover:bg-ink-100'} ${!editing?'opacity-70 cursor-not-allowed':''}`}>
                    <div className="text-xl mb-1">{g.emoji}</div>
                    <div className="font-medium text-sm text-ink-800">{g.n}</div>
                    <div className="text-[10px] text-ink-400 mt-0.5">{g.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-6">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <h3 className="font-display font-semibold text-lg text-ink-800 flex items-center gap-2">
                <AlertTriangle size={18} className="text-danger-500"/>过敏原设置
              </h3>
              {editing && <button onClick={()=>setShowAllergies(true)} className="text-xs text-brand-600 hover:underline">管理过敏原</button>}
            </div>
            <div className="mt-4">
              {!selectedAllergenNames.length ? (
                <div className="py-8 text-center">
                  <div className="text-4xl mb-2">✅</div>
                  <div className="text-ink-500 text-sm">暂无过敏原设置</div>
                  {editing && <div className="text-xs text-ink-400 mt-1">点击右上角添加需要规避的过敏原</div>}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedAllergenNames.map((n,i)=>(
                    <span key={i} className="px-3 py-1.5 rounded-full bg-danger-50 text-danger-600 text-xs font-medium flex items-center gap-1">
                      <AlertTriangle size={10}/>{n}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card p-6 bg-gradient-to-br from-brand-50 via-white to-warm-50">
            <h3 className="font-display font-semibold text-lg text-ink-800 mb-4">💡 每日营养目标</h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-ink-600">每日热量目标</span>
                  <span className="font-semibold text-brand-600 num">{target} kcal</span>
                </div>
                <div className="h-2.5 rounded-full bg-white overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-full w-3/4"/>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-brand-100">
                <div className="text-center p-2 rounded-lg bg-white/60">
                  <div className="font-bold text-info-600 num">{Math.round(target*0.3/4)}g</div>
                  <div className="text-[10px] text-ink-500">蛋白质 · 30%</div>
                </div>
                <div className="text-center p-2 rounded-lg bg-white/60">
                  <div className="font-bold text-warm-600 num">{Math.round(target*0.5/4)}g</div>
                  <div className="text-[10px] text-ink-500">碳水 · 50%</div>
                </div>
                <div className="text-center p-2 rounded-lg bg-white/60">
                  <div className="font-bold text-pink-600 num">{Math.round(target*0.2/9)}g</div>
                  <div className="text-[10px] text-ink-500">脂肪 · 20%</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <div className="sticky bottom-6 flex justify-end">
          <button onClick={save} disabled={saving} className="btn-primary px-8 shadow-xl disabled:opacity-60">
            <Save size={16}/>{saving ? '保存中...' : '保存修改'}
          </button>
        </div>
      )}

      {showAllergies && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={()=>setShowAllergies(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={e=>e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-ink-100 flex items-center justify-between">
              <h3 className="font-display font-semibold text-xl text-ink-800 flex items-center gap-2"><AlertTriangle size={20} className="text-danger-500"/>选择过敏原</h3>
              <button onClick={()=>setShowAllergies(false)} className="text-ink-400 hover:text-ink-700"><X size={20}/></button>
            </div>
            <div className="p-4 border-b border-ink-50">
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400"/>
                <input value={allergyKw} onChange={e=>setAllergyKw(e.target.value)} className="input !pl-10" placeholder="搜索食材..."/>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-3">
              <div className="grid sm:grid-cols-2 gap-2">
                {filteredAllergies.map(i => {
                  const sel = userAllergies.includes(i.id);
                  return (
                    <div key={i.id} onClick={()=>toggleAllergy(i.id)}
                      className={`p-3 rounded-xl cursor-pointer transition ${sel?'bg-brand-50 border-2 border-brand-300':'hover:bg-ink-50 border-2 border-transparent'}`}>
                      <div className="flex items-center justify-between">
                        <div className="font-medium text-ink-800 text-sm">{i.name}</div>
                        {sel && <CheckCircle size={16} className="text-brand-500"/>}
                      </div>
                      {i.isAllergen && i.allergenTags.length > 0 && (
                        <div className="text-[10px] text-danger-500 mt-1">含：{i.allergenTags.join('、')}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-ink-100">
              <button onClick={()=>setShowAllergies(false)} className="btn-primary w-full"><CheckCircle size={16}/>确认选择 ({userAllergies.length})</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
