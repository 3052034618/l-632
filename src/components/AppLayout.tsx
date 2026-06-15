import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, BookOpen, UtensilsCrossed, Heart, PlusCircle, Carrot, ClipboardCheck, User, LogOut, Bell
} from 'lucide-react';
import { useAuth } from '../store/useAuth';
import { roleLabel } from '../lib/constants';
import { useEffect, useState } from 'react';
import { http } from '../lib/api';

interface Props { children: React.ReactNode; }

export default function AppLayout({ children }: Props) {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const [push, setPush] = useState<any>(null);

  useEffect(() => {
    http.get<any>('/push/latest').then(r => setPush(r.data)).catch(() => {});
  }, []);

  const menu = [
    { to: '/', label: '首页大屏', icon: LayoutDashboard, roles: ['user', 'dietitian', 'admin'] },
    { to: '/recipes', label: '食谱广场', icon: BookOpen, roles: ['user', 'dietitian', 'admin'] },
    { to: '/records', label: '饮食记录', icon: UtensilsCrossed, roles: ['user', 'dietitian', 'admin'] },
    { to: '/favorites', label: '我的收藏', icon: Heart, roles: ['user', 'dietitian', 'admin'] },
    { to: '/recipes/create', label: '自定义食谱', icon: PlusCircle, roles: ['user', 'dietitian', 'admin'] },
    { to: '/audit', label: '审核中心', icon: ClipboardCheck, roles: ['dietitian', 'admin'] },
    { to: '/ingredients', label: '食材库', icon: Carrot, roles: ['admin'] },
    { to: '/profile', label: '个人中心', icon: User, roles: ['user', 'dietitian', 'admin'] }
  ].filter(m => !user || m.roles.includes(user.role));

  const active = (to: string) =>
    to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to);

  const initial = user?.name?.charAt(0) || 'U';

  return (
    <div className="min-h-screen flex bg-ink-50 grain">
      <aside className="w-64 shrink-0 bg-white/80 backdrop-blur border-r border-ink-100 flex flex-col">
        <Link to="/" className="px-6 py-5 border-b border-ink-100 flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xl shadow-glow">🥗</div>
          <div>
            <div className="font-display font-bold text-lg text-ink-800">健康食谱</div>
            <div className="text-[10px] text-ink-400 tracking-wider">HEALTHY RECIPES</div>
          </div>
        </Link>
        <nav className="flex-1 p-3 space-y-1 overflow-auto scroll-slim">
          {menu.map((m, i) => {
            const Icon = m.icon;
            return (
              <Link key={m.to} to={m.to}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all
                  ${active(m.to) ? 'bg-brand-500 text-white shadow-soft' : 'text-ink-600 hover:bg-ink-100'}`}
                style={{ animation: `fadeUp .4s ease ${i * 40}ms both` }}>
                <Icon size={18} />{m.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-ink-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-300 to-brand-500 text-white flex items-center justify-center font-bold">{initial}</div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-ink-800 truncate">{user?.name}</div>
              <span className={`chip ${roleLabel[user?.role || 'user'].cls}`}>{roleLabel[user?.role || 'user'].cn}</span>
            </div>
          </div>
          <button onClick={() => { logout(); nav('/login'); }} className="w-full btn-ghost text-danger-500 !py-2 border-danger-100 hover:border-danger-300">
            <LogOut size={16} />退出登录
          </button>
        </div>
      </aside>
      <main className="flex-1 flex flex-col min-w-0">
        {push && (
          <div className="px-6 py-3 bg-gradient-to-r from-brand-50 via-warm-50 to-brand-50 border-b border-ink-100 flex items-center gap-3">
            <Bell size={18} className="text-warm-500 animate-pulse" />
            <div className="flex-1 text-sm">
              <span className="font-semibold text-ink-700">{push.title || '系统通知'}：</span>
              <span className="text-ink-600">{push.message}</span>
            </div>
            <button onClick={() => setPush(null)} className="text-xs text-ink-400 hover:text-ink-600">关闭</button>
          </div>
        )}
        <div className="flex-1 overflow-auto scroll-slim p-6 md:p-8">{children}</div>
      </main>
    </div>
  );
}
