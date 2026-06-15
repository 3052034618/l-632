import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../store/useAuth';
import { Leaf, ArrowLeft, ArrowRight } from 'lucide-react';
import { goalLabel } from '../lib/constants';
import type { HealthGoal } from '../../shared/types';

export default function Register() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<any>({
    email: '', password: '', name: '',
    height: 170, weight: 65, age: 25, gender: 'male',
    allergies: [] as string[], healthGoal: 'balance' as HealthGoal
  });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const nav = useNavigate();

  const update = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));
  const toggleAllergy = (tag: string) => setForm(f => ({
    ...f, allergies: f.allergies.includes(tag) ? f.allergies.filter((x: string) => x !== tag) : [...f.allergies, tag]
  }));

  const submit = async () => {
    setLoading(true); setErr('');
    try { await register(form); nav('/'); }
    catch (e: any) { setErr(e.message || '注册失败'); setLoading(false); }
  };

  const goals: { k: HealthGoal; desc: string; emoji: string }[] = [
    { k: 'lose', desc: '科学减脂，降低体脂率', emoji: '🏃' },
    { k: 'gain', desc: '增肌塑形，提升力量', emoji: '💪' },
    { k: 'maintain', desc: '保持当前体型状态', emoji: '⚖️' },
    { k: 'balance', desc: '全面均衡营养摄入', emoji: '🌿' }
  ];

  const allergens = [
    { tag: '花生', emoji: '🥜' }, { tag: '海鲜', emoji: '�' },
    { tag: '蛋奶', emoji: '🥚' }, { tag: '麸质', emoji: '🌾' },
    { tag: '大豆', emoji: '🫘' }, { tag: '坚果', emoji: '🌰' },
    { tag: '鱼类', emoji: '🐟' }, { tag: '甲壳类', emoji: '🦀' },
    { tag: '芝麻', emoji: '🟡' }, { tag: '芹菜', emoji: '�' },
    { tag: '芥末', emoji: '🟢' }, { tag: '硫磺', emoji: '💛' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-warm-50 grain">
      <div className="max-w-3xl mx-auto p-6 md:p-10">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-ink-500 hover:text-brand-600 mb-8">
          <ArrowLeft size={16} />返回登录
        </Link>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white shadow-glow"><Leaf size={26} /></div>
          <div>
            <h1 className="font-display font-bold text-2xl md:text-3xl text-ink-800">创建健康档案</h1>
            <p className="text-sm text-ink-500">只需 3 步，开启个性化健康饮食之旅</p>
          </div>
        </div>
        <div className="flex gap-3 mb-8">
          {[1, 2, 3].map(s => (
            <div key={s} className={`flex-1 h-2 rounded-full transition ${s <= step ? 'bg-brand-500' : 'bg-ink-200'}`} />
          ))}
        </div>
        <div className="card p-6 md:p-8 animate-fade-up">
          {err && <div className="p-3 rounded-xl bg-danger-50 border border-danger-500/20 text-danger-600 text-sm mb-6">{err}</div>}
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="font-display font-semibold text-xl text-ink-800 mb-4">基本信息</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="label">昵称</label><input className="input" value={form.name} onChange={e => update('name', e.target.value)} placeholder="如何称呼您" /></div>
                <div><label className="label">邮箱</label><input type="email" className="input" value={form.email} onChange={e => update('email', e.target.value)} placeholder="your@email.com" /></div>
              </div>
              <div><label className="label">登录密码</label><input type="password" className="input" value={form.password} onChange={e => update('password', e.target.value)} placeholder="至少6位密码" /></div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div><label className="label">身高(cm)</label><input type="number" className="input" value={form.height} onChange={e => update('height', +e.target.value)} /></div>
                <div><label className="label">体重(kg)</label><input type="number" className="input" value={form.weight} onChange={e => update('weight', +e.target.value)} /></div>
                <div><label className="label">年龄</label><input type="number" className="input" value={form.age} onChange={e => update('age', +e.target.value)} /></div>
                <div>
                  <label className="label">性别</label>
                  <select className="input" value={form.gender} onChange={e => update('gender', e.target.value)}>
                    <option value="male">男</option><option value="female">女</option>
                  </select>
                </div>
              </div>
              <button onClick={() => setStep(2)} disabled={!form.name || !form.email || !form.password} className="btn-primary ml-auto">下一步<ArrowRight size={16} /></button>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-5">
              <h2 className="font-display font-semibold text-xl text-ink-800 mb-4">健康目标</h2>
              <p className="text-sm text-ink-500 mb-4">选择您的主要健康目标，我们将为您匹配最合适的饮食方案</p>
              <div className="grid md:grid-cols-2 gap-4">
                {goals.map(g => (
                  <button key={g.k} type="button" onClick={() => update('healthGoal', g.k)}
                    className={`text-left p-5 rounded-2xl border-2 transition-all ${form.healthGoal === g.k ? 'border-brand-400 bg-brand-50 shadow-soft' : 'border-ink-100 hover:border-brand-200'}`}>
                    <div className="text-3xl mb-2">{g.emoji}</div>
                    <div className="font-semibold text-ink-800 mb-1">{goalLabel[g.k]}</div>
                    <div className="text-xs text-ink-500">{g.desc}</div>
                  </button>
                ))}
              </div>
              <div className="flex justify-between pt-4">
                <button onClick={() => setStep(1)} className="btn-ghost"><ArrowLeft size={16} />上一步</button>
                <button onClick={() => setStep(3)} className="btn-primary">下一步<ArrowRight size={16} /></button>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-display font-semibold text-xl text-ink-800 mb-4">过敏原信息</h2>
              <p className="text-sm text-ink-500 mb-4">选择您过敏的食物，系统将自动过滤含过敏原的食谱（可多选）</p>
              <div className="flex flex-wrap gap-3">
                {allergens.map(a => (
                  <button key={a.tag} type="button" onClick={() => toggleAllergy(a.tag)}
                    className={`px-5 py-3 rounded-xl border-2 text-sm font-medium transition-all inline-flex items-center gap-2
                      ${form.allergies.includes(a.tag) ? 'border-danger-400 bg-danger-50 text-danger-600' : 'border-ink-100 text-ink-600 hover:border-danger-200'}`}>
                    <span className="text-lg">{a.emoji}</span>{a.tag}
                  </button>
                ))}
              </div>
              <div className="bg-ink-50 p-5 rounded-2xl border border-ink-100">
                <div className="text-xs font-semibold text-ink-500 uppercase mb-3">信息概览</div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div><span className="text-ink-400">姓名：</span><span className="font-medium">{form.name}</span></div>
                  <div><span className="text-ink-400">身高/体重：</span><span className="font-medium">{form.height}cm / {form.weight}kg</span></div>
                  <div><span className="text-ink-400">BMI：</span><span className="font-medium">{(form.weight / ((form.height / 100) ** 2)).toFixed(1)}</span></div>
                  <div><span className="text-ink-400">目标：</span><span className="font-medium text-brand-600">{goalLabel[form.healthGoal]}</span></div>
                </div>
              </div>
              <div className="flex justify-between pt-4">
                <button onClick={() => setStep(2)} className="btn-ghost"><ArrowLeft size={16} />上一步</button>
                <button onClick={submit} disabled={loading} className="btn-primary">{loading ? '创建中...' : (<>完成注册<ArrowRight size={16} /></>)}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
