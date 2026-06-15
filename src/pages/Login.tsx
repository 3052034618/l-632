import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../store/useAuth';
import { Leaf, Eye, EyeOff, ArrowRight, UserPlus } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('user@health.com');
  const [password, setPassword] = useState('user123');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const nav = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setErr('');
    try { await login(email, password); nav('/'); }
    catch (e: any) { setErr(e.message || '登录失败'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-stretch">
      <div className="hidden lg:flex w-1/2 relative bg-gradient-to-br from-brand-500 via-brand-400 to-info-500 p-12 text-white flex-col justify-between overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-10 -left-20 w-72 h-72 rounded-full bg-warm-400/30 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center"><Leaf size={28} /></div>
          <div>
            <div className="font-display font-bold text-2xl">健康食谱平台</div>
            <div className="text-xs text-white/70 tracking-wider">HEALTHY RECIPE ECOSYSTEM</div>
          </div>
        </div>
        <div className="relative space-y-6">
          <h2 className="font-display font-bold text-5xl leading-tight">吃得对<br />活得更精彩</h2>
          <p className="text-white/80 text-lg max-w-md leading-relaxed">基于您的身体数据与健康目标，智能生成专属每日食谱，科学记录每一餐的营养摄入。</p>
          <div className="grid grid-cols-3 gap-4 max-w-lg pt-4">
            {[['50+', '优质食材库'], ['20+', '专家推荐食谱'], ['10秒', '极速记录饮食']].map(([a, b]) => (
              <div key={b} className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20">
                <div className="text-3xl font-bold">{a}</div>
                <div className="text-xs text-white/70 mt-1">{b}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-sm text-white/60">© 2026 健康食谱 · 科学饮食 · 健康生活</div>
      </div>
      <div className="flex-1 flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-md space-y-7 animate-fade-up">
          <div>
            <h1 className="font-display font-bold text-3xl text-ink-800">欢迎回来 👋</h1>
            <p className="text-ink-500 mt-2 text-sm">登录账号，开始今日的健康饮食之旅</p>
          </div>
          {err && <div className="p-3 rounded-xl bg-danger-50 border border-danger-500/20 text-danger-600 text-sm">{err}</div>}
          <div className="space-y-4">
            <div>
              <label className="label">邮箱</label>
              <input className="input" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" />
            </div>
            <div>
              <label className="label">密码</label>
              <div className="relative">
                <input className="input pr-12" type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600">
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>
          <button disabled={loading} className="btn-primary w-full !py-3 text-base">
            {loading ? '登录中...' : (<>登录账号 <ArrowRight size={18} /></>)}
          </button>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <button type="button" onClick={() => { setEmail('user@health.com'); setPassword('user123'); }} className="chip bg-brand-50 text-brand-700 hover:bg-brand-100 justify-center py-2">👤 普通用户</button>
            <button type="button" onClick={() => { setEmail('dietitian@health.com'); setPassword('diet123'); }} className="chip bg-info-50 text-info-700 hover:bg-info-100 justify-center py-2">🥼 营养师</button>
            <button type="button" onClick={() => { setEmail('admin@health.com'); setPassword('admin123'); }} className="chip bg-warm-50 text-warm-700 hover:bg-warm-100 justify-center py-2">⚙️ 管理员</button>
          </div>
          <div className="text-center text-sm text-ink-500">
            还没有账号？<Link to="/register" className="text-brand-600 font-medium hover:underline inline-flex items-center gap-1">立即注册 <UserPlus size={14} /></Link>
          </div>
        </form>
      </div>
    </div>
  );
}
