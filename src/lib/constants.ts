export const mealLabel: Record<string, { cn: string; emoji: string; color: string }> = {
  breakfast: { cn: '早餐', emoji: '🌅', color: 'text-warm-500 bg-warm-50' },
  lunch: { cn: '午餐', emoji: '☀️', color: 'text-brand-600 bg-brand-50' },
  dinner: { cn: '晚餐', emoji: '🌙', color: 'text-info-500 bg-blue-50' },
  snack: { cn: '加餐', emoji: '🍎', color: 'text-pink-500 bg-pink-50' }
};

export const goalLabel: Record<string, string> = {
  lose: '减脂', gain: '增肌', maintain: '保持', balance: '均衡营养'
};

export const roleLabel: Record<string, { cn: string; cls: string }> = {
  user: { cn: '普通用户', cls: 'bg-ink-100 text-ink-600' },
  dietitian: { cn: '营养师', cls: 'bg-info-50 text-info-600' },
  admin: { cn: '管理员', cls: 'bg-warm-50 text-warm-600' }
};

export const nutrientConfig = [
  { key: 'calories', label: '热量', unit: 'kcal', color: 'bg-brand-500', textColor: 'text-brand-600', target: 2000 },
  { key: 'protein', label: '蛋白质', unit: 'g', color: 'bg-info-500', textColor: 'text-info-600', target: 60 },
  { key: 'carbs', label: '碳水', unit: 'g', color: 'bg-warm-500', textColor: 'text-warm-600', target: 250 },
  { key: 'fat', label: '脂肪', unit: 'g', color: 'bg-pink-500', textColor: 'text-pink-600', target: 60 }
];

export const mealIcons = { breakfast: '🍳', lunch: '🥗', dinner: '🍽️', snack: '🍎' };

export const rankBadge = (rank: number) => {
  if (rank === 1) return { bg: 'bg-gradient-to-br from-yellow-300 to-amber-500', text: '🥇', shadow: 'shadow-amber-200' };
  if (rank === 2) return { bg: 'bg-gradient-to-br from-slate-200 to-slate-400', text: '🥈', shadow: 'shadow-slate-200' };
  if (rank === 3) return { bg: 'bg-gradient-to-br from-orange-300 to-amber-700', text: '🥉', shadow: 'shadow-orange-200' };
  return { bg: 'bg-ink-100 text-ink-500', text: `#${rank}`, shadow: '' };
};

export const formatNum = (n: number, digits = 0) => {
  if (!isFinite(n)) return '0';
  return n.toLocaleString('zh-CN', { maximumFractionDigits: digits });
};
