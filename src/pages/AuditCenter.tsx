import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { http } from '../lib/api';
import { mealLabel, formatNum, roleLabel } from '../lib/constants';
import { useAuth } from '../store/useAuth';
import { ClipboardCheck, Clock, CheckCircle, XCircle, Filter, Search, Eye, X, Save, Flame, AlertTriangle } from 'lucide-react';
import type { Recipe } from '../../shared/types';

type Tab = 'pending' | 'my' | 'all';

export default function AuditCenter() {
  const [tab, setTab] = useState<Tab>('pending');
  const [list, setList] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<Recipe | null>(null);
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();
  const nav = useNavigate();

  const fetch = async () => {
    setLoading(true);
    try {
      const url = tab === 'pending' ? '/audit/pending' : tab === 'my' ? '/audit/my' : '/recipes';
      const r = await http.get<Recipe[]>(url);
      setList(r.data || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [tab]);

  const pendingCount = tab === 'pending' ? list.length : (tab === 'all' ? list.filter(r => r.auditStatus === 'pending').length : 0);
  const approvedCount = tab === 'all' ? list.filter(r => r.auditStatus === 'approved').length : 0;
  const rejectedCount = tab === 'all' ? list.filter(r => r.auditStatus === 'rejected').length : 0;

  const statusMap: Record<string, { cls: string; label: string; icon: any }> = {
    pending: { cls: 'bg-warm-50 text-warm-600', label: '待审核', icon: Clock },
    approved: { cls: 'bg-brand-50 text-brand-600', label: '已通过', icon: CheckCircle },
    rejected: { cls: 'bg-danger-50 text-danger-600', label: '已拒绝', icon: XCircle }
  };

  const audit = async (status: 'approved' | 'rejected') => {
    if (!detail) return;
    if (status === 'rejected' && !remark.trim()) return alert('请填写拒绝原因');
    setSubmitting(true);
    try {
      await http.put(`/audit/${detail.id}`, { status, remark: remark.trim(), isRecommended: false });
      setDetail(null); setRemark('');
      fetch();
    } finally { setSubmitting(false); }
  };

  const gradMap: Record<string, string> = {
    breakfast: 'from-warm-300 via-warm-400 to-orange-400',
    lunch: 'from-brand-300 via-brand-400 to-emerald-500',
    dinner: 'from-info-300 via-info-400 to-indigo-400',
    snack: 'from-pink-300 via-pink-400 to-rose-400'
  };

  const tabs = ([
    { k: 'pending' as Tab, n: '待审核', roles: ['dietitian', 'admin'] },
    { k: 'my' as Tab, n: '我提交的', roles: ['user', 'dietitian', 'admin'] },
    { k: 'all' as Tab, n: '全部食谱', roles: ['admin'] }
  ] as { k: Tab; n: string; roles: string[] }[]).filter(t => t.roles.includes(user?.role || 'user'));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl md:text-3xl text-ink-800 flex items-center gap-2">
          <ClipboardCheck size={26} className="text-info-500" />审核中心
        </h1>
        <p className="text-ink-500 mt-1 text-sm">
          {user?.role === 'admin' ? '作为管理员管理全部食谱审核流程' : user?.role === 'dietitian' ? '审核用户提交的自定义食谱' : '查看我提交的食谱审核进度'}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-5 bg-gradient-to-br from-warm-50 to-orange-50">
          <div className="text-2xl mb-2">⏳</div>
          <div className="font-display text-3xl font-bold text-warm-600 num">{pendingCount}</div>
          <div className="text-xs text-ink-500 mt-1">待审核</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-brand-50">
          <div className="text-2xl mb-2">✅</div>
          <div className="font-display text-3xl font-bold text-brand-600 num">{approvedCount || (tab==='my'?list.filter(r=>r.auditStatus==='approved').length:0)}</div>
          <div className="text-xs text-ink-500 mt-1">已通过</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-danger-50">
          <div className="text-2xl mb-2">❌</div>
          <div className="font-display text-3xl font-bold text-danger-600 num">{rejectedCount || (tab==='my'?list.filter(r=>r.auditStatus==='rejected').length:0)}</div>
          <div className="text-xs text-ink-500 mt-1">已拒绝</div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-info-50">
          <div className="text-2xl mb-2">📊</div>
          <div className="font-display text-3xl font-bold text-info-600 num">{list.length}</div>
          <div className="text-xs text-ink-500 mt-1">当前列表</div>
        </div>
      </div>

      <div className="card p-2 inline-flex gap-1">
        {tabs.map(t => (
          <button key={t.k} onClick={() => setTab(t.k)}
            className={`px-5 py-2 rounded-xl text-sm font-medium transition ${tab===t.k?'bg-brand-500 text-white shadow-soft':'text-ink-600 hover:bg-ink-100'}`}>
            {t.n}
            {t.k === 'pending' && pendingCount > 0 && <span className="ml-2 px-2 py-0.5 rounded-full bg-white/20 text-xs">{pendingCount}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_,i)=>(
            <div key={i} className="card animate-pulse"><div className="h-36 bg-ink-100"/><div className="p-4 space-y-3"><div className="h-5 bg-ink-100 rounded w-3/4"/></div></div>
          ))}
        </div>
      ) : list.length ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((r, i) => {
            const ml = mealLabel[r.mealType];
            const s = statusMap[r.auditStatus];
            const SIcon = s.icon;
            return (
              <div key={r.id} className={`card card-hover overflow-hidden group animate-fade-up`} style={{animationDelay: `${i*40}ms`}}>
                <div className={`h-36 bg-gradient-to-br ${gradMap[r.mealType]} relative flex items-center justify-center`}>
                  <div className="text-6xl drop-shadow-xl">{ml.emoji}</div>
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="chip bg-white/95 backdrop-blur text-ink-700">{ml.cn}</span>
                    <span className={`chip ${s.cls}`}><SIcon size={10}/>{s.label}</span>
                  </div>
                  {r.isRecommended && <div className="absolute top-3 right-3 chip bg-warm-500 text-white text-xs">营养师推荐</div>}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-ink-800 line-clamp-1">{r.name}</h3>
                  <p className="text-xs text-ink-500 mt-1 line-clamp-2 h-8">{r.description}</p>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-ink-100 text-xs">
                    <span className="flex items-center gap-1 text-warm-600 num"><Flame size={12}/>{r.calories} kcal</span>
                    <span className="text-ink-400">by {r.authorName}</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={()=>nav(`/recipes/${r.id}`)} className="flex-1 btn-ghost !py-1.5 text-xs">
                      <Eye size={12}/>详情
                    </button>
                    {(tab === 'pending' && (user?.role === 'dietitian' || user?.role === 'admin')) && (
                      <button onClick={()=>setDetail(r)} className="flex-1 btn-primary !py-1.5 text-xs">
                        <ClipboardCheck size={12}/>审核
                      </button>
                    )}
                  </div>
                  {r.auditRemark && (
                    <div className="mt-3 p-2 rounded-lg bg-ink-50 text-xs text-ink-600 flex items-start gap-1.5">
                      <AlertTriangle size={12} className="text-warm-500 shrink-0 mt-0.5"/>
                      <span>备注：{r.auditRemark}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card p-16 text-center">
          <div className="text-6xl mb-3">📋</div>
          <h3 className="font-display text-xl font-semibold text-ink-800 mb-2">暂无需要处理的内容</h3>
          <p className="text-ink-500 text-sm">
            {tab === 'pending' ? '太好了，所有食谱都已审核完毕！' : tab === 'my' ? '您还没有提交过自定义食谱，去创建一个吧？' : '还没有任何食谱'}
          </p>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={()=>setDetail(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col" onClick={e=>e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-ink-100 flex items-center justify-between">
              <h3 className="font-display font-semibold text-xl text-ink-800 flex items-center gap-2">
                <ClipboardCheck size={20} className="text-info-500"/>审核食谱
              </h3>
              <button onClick={()=>setDetail(null)} className="text-ink-400 hover:text-ink-700"><X size={20}/></button>
            </div>
            <div className="flex-1 overflow-auto p-6 space-y-5">
              <div className="flex items-start gap-4">
                <div className={`w-20 h-20 rounded-xl bg-gradient-to-br ${gradMap[detail.mealType]} flex items-center justify-center text-4xl shrink-0 shadow-soft`}>
                  {mealLabel[detail.mealType].emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-semibold text-2xl text-ink-800">{detail.name}</h4>
                  <div className="flex items-center gap-2 mt-2 text-xs text-ink-500">
                    <span className="chip bg-ink-100">{mealLabel[detail.mealType].cn}</span>
                    <span>作者：{detail.authorName}</span>
                    <span>· 耗时 {detail.prepTime + detail.cookTime}分钟</span>
                    <span className="num">· {detail.servings}人份</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display text-2xl font-bold text-warm-600 num">{detail.calories}</div>
                  <div className="text-xs text-ink-400">kcal/份</div>
                </div>
              </div>

              <p className="text-sm text-ink-600 p-4 rounded-xl bg-ink-50 leading-relaxed">{detail.description}</p>

              <div>
                <div className="font-semibold text-ink-700 mb-2 text-sm">营养成分</div>
                <div className="grid grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-warm-50 text-center">
                    <div className="font-bold text-warm-600 num">{detail.calories}</div>
                    <div className="text-[10px] text-ink-500">热量 kcal</div>
                  </div>
                  <div className="p-3 rounded-xl bg-info-50 text-center">
                    <div className="font-bold text-info-600 num">{detail.protein.toFixed(1)}g</div>
                    <div className="text-[10px] text-ink-500">蛋白质</div>
                  </div>
                  <div className="p-3 rounded-xl bg-warm-50/50 text-center">
                    <div className="font-bold text-warm-500 num">{detail.carbs.toFixed(1)}g</div>
                    <div className="text-[10px] text-ink-500">碳水</div>
                  </div>
                  <div className="p-3 rounded-xl bg-pink-50 text-center">
                    <div className="font-bold text-pink-600 num">{detail.fat.toFixed(1)}g</div>
                    <div className="text-[10px] text-ink-500">脂肪</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="font-semibold text-ink-700 mb-2 text-sm">食材 ({detail.ingredients.length}种)</div>
                <div className="flex flex-wrap gap-2">
                  {detail.ingredients.map((ing, i) => (
                    <span key={i} className="px-3 py-1.5 rounded-full bg-brand-50 text-brand-700 text-xs">
                      {ing.ingredientName} {ing.amount}g
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-semibold text-ink-700 mb-2 text-sm">审核备注 <span className="text-danger-500">（拒绝时必填）</span></div>
                <textarea value={remark} onChange={e=>setRemark(e.target.value)} rows={3}
                  className="input resize-none mt-2" placeholder="请输入审核意见，例如：建议减少盐分、食材搭配合理..."/>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-ink-100 flex justify-end gap-3">
              <button onClick={()=>setDetail(null)} className="btn-ghost">取消</button>
              <button onClick={()=>audit('rejected')} disabled={submitting} className="btn-danger disabled:opacity-60">
                <XCircle size={16}/>拒绝
              </button>
              <button onClick={()=>audit('approved')} disabled={submitting} className="btn-primary disabled:opacity-60">
                <CheckCircle size={16}/>通过并推荐
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
