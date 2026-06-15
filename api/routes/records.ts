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
    amount: row.amount, calories: row.calories, protein: row.protein,
    carbs: row.carbs, fat: row.fat, recordDate: row.record_date, createdAt: row.created_at
  };
}
function todayStr(): string { return new Date().toISOString().split('T')[0]; }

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
  const { mealType, recipeId, ingredientId, amount } = req.body;
  if (!mealType || (!recipeId && !ingredientId) || !amount) {
    res.status(400).json({ code: 400, message: '必填项不完整' }); return;
  }
  let cal = 0, pro = 0, carb = 0, fat = 0, name = '';
  if (recipeId) {
    const r = findById('recipes', recipeId) as any;
    if (!r) { res.status(404).json({ code: 404, message: '食谱不存在' }); return; }
    cal = Math.round(r.calories * amount); pro = Math.round(r.protein * amount * 10) / 10;
    carb = Math.round(r.carbs * amount * 10) / 10; fat = Math.round(r.fat * amount * 10) / 10; name = r.name;
  } else {
    const ing = findById('ingredients', ingredientId) as any;
    if (!ing) { res.status(404).json({ code: 404, message: '食材不存在' }); return; }
    const factor = amount / 100;
    cal = Math.round(ing.calories * factor); pro = Math.round(ing.protein * factor * 10) / 10;
    carb = Math.round(ing.carbs * factor * 10) / 10; fat = Math.round(ing.fat * factor * 10) / 10; name = ing.name;
  }
  const date = todayStr();
  const row = insertRow('diet_records', {
    id: nextId('diet_records'), user_id: req.userId, meal_type: mealType,
    recipe_id: recipeId || null, recipe_name: recipeId ? name : null,
    ingredient_id: ingredientId || null, ingredient_name: ingredientId ? name : null,
    amount, calories: cal, protein: pro, carbs: carb, fat: fat, record_date: date
  });
  res.json({ code: 0, message: '添加成功', data: { id: row.id, calories: cal, protein: pro, carbs: carb, fat: fat } });
});

router.put('/:id', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const { amount } = req.body;
  const row = findMany<any>('diet_records', (r: any) => r.id === id && r.user_id === req.userId)[0];
  if (!row) { res.status(404).json({ code: 404, message: '记录不存在' }); return; }
  let cal = 0, pro = 0, carb = 0, fat = 0;
  if (row.recipe_id) {
    const r = findById('recipes', row.recipe_id) as any;
    cal = Math.round(r.calories * amount); pro = Math.round(r.protein * amount * 10) / 10;
    carb = Math.round(r.carbs * amount * 10) / 10; fat = Math.round(r.fat * amount * 10) / 10;
  } else {
    const ing = findById('ingredients', row.ingredient_id) as any;
    const factor = amount / 100;
    cal = Math.round(ing.calories * factor); pro = Math.round(ing.protein * factor * 10) / 10;
    carb = Math.round(ing.carbs * factor * 10) / 10; fat = Math.round(ing.fat * factor * 10) / 10;
  }
  updateRow('diet_records', id, { amount, calories: cal, protein: pro, carbs: carb, fat: fat });
  res.json({ code: 0, message: '更新成功', data: { id, calories: cal, protein: pro, carbs: carb, fat: fat } });
});

router.delete('/:id', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const n = deleteRow('diet_records', (r: any) => r.id === id && r.user_id === req.userId);
  if (!n) { res.status(404).json({ code: 404, message: '记录不存在' }); return; }
  res.json({ code: 0, message: '删除成功' });
});

export default router;
