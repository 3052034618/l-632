import type { HealthGoal, NutritionTarget } from '../../shared/types.ts';

export function calcBMI(height: number, weight: number): number {
  const h = height / 100;
  return Math.round((weight / (h * h)) * 10) / 10;
}

export function calcBMR(height: number, weight: number, age: number, gender?: 'male' | 'female'): number {
  if (gender === 'female') {
    return Math.round(655 + 9.6 * weight + 1.8 * height - 4.7 * (age || 25));
  }
  return Math.round(66 + 13.7 * weight + 5 * height - 6.8 * (age || 25));
}

export function calcDailyCalorie(height: number, weight: number, age: number, gender: 'male' | 'female' | undefined, goal: HealthGoal): number {
  const bmr = calcBMR(height, weight, age, gender);
  const activity = 1.375;
  const maintain = bmr * activity;
  switch (goal) {
    case 'lose': return Math.round(maintain * 0.8);
    case 'gain': return Math.round(maintain * 1.15);
    case 'maintain': return Math.round(maintain);
    case 'balance': return Math.round(maintain);
    default: return Math.round(maintain);
  }
}

export function calcNutritionTargets(calories: number): NutritionTarget {
  return {
    calories,
    protein: Math.round(calories * 0.3 / 4),
    carbs: Math.round(calories * 0.45 / 4),
    fat: Math.round(calories * 0.25 / 9),
    fiber: Math.round(calories / 1000 * 14)
  };
}

export function calcAchievementRate(target: NutritionTarget, actual: NutritionTarget): {
  rate: number;
  warnings: Array<{ type: 'over' | 'under'; nutrient: string; message: string }>;
} {
  const nutrients = [
    { key: 'calories' as const, name: '热量', unit: 'kcal' },
    { key: 'protein' as const, name: '蛋白质', unit: 'g' },
    { key: 'carbs' as const, name: '碳水', unit: 'g' },
    { key: 'fat' as const, name: '脂肪', unit: 'g' }
  ];
  let totalScore = 0;
  const warnings: Array<{ type: 'over' | 'under'; nutrient: string; message: string }> = [];
  nutrients.forEach(n => {
    const t = target[n.key];
    const a = actual[n.key];
    const ratio = a / t;
    if (ratio >= 0.9 && ratio <= 1.1) {
      totalScore += 100;
    } else if (ratio < 0.9) {
      totalScore += Math.round(ratio / 0.9 * 100);
      if (ratio < 0.7) {
        warnings.push({ type: 'under', nutrient: n.name, message: `${n.name}摄入不足（仅${Math.round(ratio * 100)}%），建议补充${n.unit === 'kcal' ? '能量食物' : `富含${n.name}的食物`}` });
      }
    } else {
      totalScore += Math.round(Math.max(0, 100 - (ratio - 1) * 300));
      if (ratio > 1.2) {
        warnings.push({ type: 'over', nutrient: n.name, message: `${n.name}超标${Math.round((ratio - 1) * 100)}%，建议减少摄入` });
      }
    }
  });
  return { rate: Math.round(totalScore / nutrients.length), warnings };
}
