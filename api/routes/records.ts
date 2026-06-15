import { Router } from 'express';
import { findById, findMany, insertRow, updateRow, deleteRow, nextId, all } from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { calcAchievementRate, calcNutritionTargets } from '../services/nutrition.js';
import type { DietRecord, DailyStats } from '../../shared/types.js';

const router = Router();

function mapRecord(row: any): DietRecord {
  return {
    id: row.id, userId: row.user_id, mealType: row.meal_type,
    recipeId: row.recipe_id, recipeName: row.recipe_name,
    ingredientId: row.ingredient_id, ingredientName: row.ingredient_name,
    amount: row.amount, unit: row.unit, servingAmount: row.serving_amount, weightGram: row.weight_gram,
    calories: row.calories, protein: row.protein,
    carbs: row.carbs, fat: row.fat, recordDate: row.record_date, createdAt: row.created_at
  };
}
function todayStr(): string { return new Date().toISOString().split('T')[0]; }
function daysAgoStr(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
}

router.get('/range', authMiddleware, (req: AuthRequest, res) => {
  const { start, end } = req.query as { start?: string; end?: string };
  const startDate = start || daysAgoStr(6);
  const endDate = end || todayStr();
  const rows = findMany<any>('diet_records', (r: any) =>
    r.user_id === req.userId && r.record_date >= startDate && r.record_date <= endDate
  ).sort((a: any, b: any) => a.record_date.localeCompare(b.record_date));

  const byDay: Record<string, any> = {};
  const dayList: string[] = [];
  const sd = new Date(startDate), ed = new Date(endDate);
  for (let d = new Date(sd); d <= ed; d.setDate(d.getDate() + 1)) {
    const ds = d.toISOString().split('T')[0];
    dayList.push(ds);
    byDay[ds] = { date: ds, calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 };
  }
  for (const r of rows) {
    const d = byDay[r.record_date];
    if (d) {
      d.calories += r.calories || 0; d.protein += r.protein || 0;
      d.carbs += r.carbs || 0; d.fat += r.fat || 0; d.count += 1;
    }
  }
  const days = dayList.map(ds => byDay[ds]);
  res.json({ code: 0, message: 'ok', data: { days, startDate, endDate } });
});

router.get('/today', authMiddleware, (req: AuthRequest, res) => {
  const date = (req.query.date as string) || todayStr();
  const rows = findMany<any>('diet_records', (r: any) => r.user_id === req.userId && r.record_date === date)
    .sort((a: any, b: any) => a.meal_type.localeCompare(b.meal_type) || a.created_at.localeCompare(b.created_at));
  res.json({ code: 0, message: 'ok', data: rows.map(mapRecord) });
});

router.get('/stats', authMiddleware, (req: AuthRequest, res) => {
  const date = (req.query.date as string) || todayStr();
  const user = findById('users', req.userId!) as any;
  const rows = findMany<any>('diet_records', (r: any) => r.user_id === req.userId && r.record_date === date);
  const byMealAgg: any = {};
  rows.forEach((r: any) => {
    if (!byMealAgg[r.meal_type]) byMealAgg[r.meal_type] = { calories: 0, protein: 0, carbs: 0, fat: 0 };
    byMealAgg[r.meal_type].calories += r.calories || 0;
    byMealAgg[r.meal_type].protein += r.protein || 0;
    byMealAgg[r.meal_type].carbs += r.carbs || 0;
    byMealAgg[r.meal_type].fat += r.fat || 0;
  });
  const total = rows.reduce((acc: any, r: any) => ({
    calories: acc.calories + (r.calories || 0), protein: acc.protein + (r.protein || 0),
    carbs: acc.carbs + (r.carbs || 0), fat: acc.fat + (r.fat || 0)
  }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  const target = calcNutritionTargets(user.daily_calorie_target);
  const { rate, warnings } = calcAchievementRate(target, total);
  const breakdown = Object.entries(byMealAgg).map(([meal_type, sums]: any) => ({ meal_type, ...sums }));
  const byMeal: any = { breakfast: {}, lunch: {}, dinner: {}, snack: {} };
  Object.assign(byMeal, byMealAgg);
  const data: DailyStats & { byMeal: any; mealBreakdown: any[] } = {
    date, target, actual: total, achievementRate: rate, warnings, byMeal, mealBreakdown: breakdown
  };
  res.json({ code: 0, message: 'ok', data });
});

router.post('/', authMiddleware, (req: AuthRequest, res) => {
  const { mealType, recipeId, ingredientId, amount, calories, protein, carbs, fat: reqFat, unit, weightGram } = req.body;
  if (!mealType || (!recipeId && !ingredientId) || !amount) {
    res.status(400).json({ code: 400, message: '必填项不完整' }); return;
  }
  let cal = 0, pro = 0, carb = 0, fatVal = 0, name = '';
  const displayAmount = weightGram || amount;
  if (recipeId) {
    const r = findById('recipes', recipeId) as any;
    if (!r) { res.status(404).json({ code: 404, message: '食谱不存在' }); return; }
    const servings = r.servings || 1;
    if (calories != null) {
      cal = Math.round(calories); pro = Math.round(protein * 10) / 10;
      carb = Math.round(carbs * 10) / 10; fatVal = Math.round(reqFat * 10) / 10;
    } else {
      cal = Math.round(r.calories / servings * amount); pro = Math.round(r.protein / servings * amount * 10) / 10;
      carb = Math.round(r.carbs / servings * amount * 10) / 10; fatVal = Math.round(r.fat / servings * amount * 10) / 10;
    }
    name = r.name;
  } else {
    const ing = findById('ingredients', ingredientId) as any;
    if (!ing) { res.status(404).json({ code: 404, message: '食材不存在' }); return; }
    if (calories != null) {
      cal = Math.round(calories); pro = Math.round(protein * 10) / 10;
      carb = Math.round(carbs * 10) / 10; fatVal = Math.round(reqFat * 10) / 10;
    } else {
      const factor = amount / 100;
      cal = Math.round(ing.calories * factor); pro = Math.round(ing.protein * factor * 10) / 10;
      carb = Math.round(ing.carbs * factor * 10) / 10; fatVal = Math.round(ing.fat * factor * 10) / 10;
    }
    name = ing.name;
  }
  const date = todayStr();
  const row = insertRow('diet_records', {
    id: nextId('diet_records'), user_id: req.userId, meal_type: mealType,
    recipe_id: recipeId || null, recipe_name: recipeId ? name : null,
    ingredient_id: ingredientId || null, ingredient_name: ingredientId ? name : null,
    amount: displayAmount, unit: unit || (recipeId ? 'serving' : 'gram'),
    serving_amount: recipeId ? amount : null,
    weight_gram: weightGram || null,
    calories: cal, protein: pro, carbs: carb, fat: fatVal, record_date: date
  });
  res.json({ code: 0, message: '添加成功', data: { id: row.id, calories: cal, protein: pro, carbs: carb, fat: fatVal } });
});

router.put('/:id', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const { amount, weightGram, calories, protein, carbs, fat: reqFat } = req.body;
  const row = findMany<any>('diet_records', (r: any) => r.id === id && r.user_id === req.userId)[0];
  if (!row) { res.status(404).json({ code: 404, message: '记录不存在' }); return; }
  let cal = 0, pro = 0, carb = 0, fatVal = 0, displayAmount = amount;
  if (calories != null) {
    cal = Math.round(calories); pro = Math.round(protein * 10) / 10;
    carb = Math.round(carbs * 10) / 10; fatVal = Math.round(reqFat * 10) / 10;
    displayAmount = weightGram || amount;
  } else if (row.recipe_id) {
    const r = findById('recipes', row.recipe_id) as any;
    const servings = r.servings || 1;
    cal = Math.round(r.calories / servings * amount); pro = Math.round(r.protein / servings * amount * 10) / 10;
    carb = Math.round(r.carbs / servings * amount * 10) / 10; fatVal = Math.round(r.fat / servings * amount * 10) / 10;
  } else {
    const ing = findById('ingredients', row.ingredient_id) as any;
    const factor = amount / 100;
    cal = Math.round(ing.calories * factor); pro = Math.round(ing.protein * factor * 10) / 10;
    carb = Math.round(ing.carbs * factor * 10) / 10; fatVal = Math.round(ing.fat * factor * 10) / 10;
  }
  updateRow('diet_records', id, { amount: displayAmount, calories: cal, protein: pro, carbs: carb, fat: fatVal });
  res.json({ code: 0, message: '更新成功', data: { id, calories: cal, protein: pro, carbs: carb, fat: fatVal } });
});

router.delete('/:id', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const n = deleteRow('diet_records', (r: any) => r.id === id && r.user_id === req.userId);
  if (!n) { res.status(404).json({ code: 404, message: '记录不存在' }); return; }
  res.json({ code: 0, message: '删除成功' });
});

export default router;
