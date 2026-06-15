import { Router } from 'express';
import { all, findById, findMany } from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { calcAchievementRate, calcNutritionTargets } from '../services/nutrition.js';

const router = Router();

router.get('/summary', authMiddleware, (req: AuthRequest, res) => {
  const userId = req.userId!;
  const user = findById('users', userId) as any;
  const today = new Date().toISOString().split('T')[0];

  const rows = findMany<any>('diet_records', (r: any) => r.user_id === userId && r.record_date === today);
  const actual = rows.reduce((acc: any, r: any) => ({
    calories: acc.calories + (r.calories || 0), protein: acc.protein + (r.protein || 0),
    carbs: acc.carbs + (r.carbs || 0), fat: acc.fat + (r.fat || 0), fiber: 0
  }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  const target = calcNutritionTargets(user.daily_calorie_target);
  const { rate, warnings } = calcAchievementRate(target, actual);

  const types = ['breakfast', 'lunch', 'dinner'];
  const recommend: any[] = [];
  const allIngs = all<any>('ingredients');
  for (const meal of types) {
    const row = all<any>('recipes').filter((r: any) => r.audit_status === 'approved' && r.meal_type === meal)
      .sort((a: any, b: any) => (b.is_recommended - a.is_recommended) || (b.favorite_count - a.favorite_count))[0];
    if (row) {
      const ings = findMany<any>('recipe_ingredients', (r: any) => r.recipe_id === row.id).map((ri: any) => ({
        ingredient_id: ri.ingredient_id, amount: ri.amount,
        ingredient_name: allIngs.find((i: any) => i.id === ri.ingredient_id)?.name
      }));
      const isFav = !!findMany<any>('favorites', (f: any) => f.user_id === userId && f.recipe_id === row.id).length;
      recommend.push({
        id: row.id, name: row.name, description: row.description, mealType: row.meal_type,
        prepTime: row.prep_time, cookTime: row.cook_time, servings: row.servings,
        calories: row.calories, protein: row.protein, carbs: row.carbs, fat: row.fat,
        image: row.image, isRecommended: !!row.is_recommended, favoriteCount: row.favorite_count,
        ingredients: ings, isFavorite: isFav
      });
    }
  }

  const users = all<any>('users').reduce((acc: any, u: any) => ({ ...acc, [u.id]: u.name }), {});
  const recent = findMany<any>('diet_records', (r: any) => r.record_date === today)
    .sort((a: any, b: any) => b.created_at.localeCompare(a.created_at))
    .slice(0, 20).map((r: any) => ({ ...r, user_name: users[r.user_id] || '未知用户' }));

  res.json({
    code: 0, message: 'ok',
    data: {
      user: { id: userId, name: user.name, role: user.role },
      recommend, stats: { date: today, target, actual, achievementRate: rate, warnings },
      recentRecords: recent, lastUpdateTime: new Date().toISOString()
    }
  });
});

router.get('/trending', (_req, res) => {
  const rows = [...all<any>('recipes').filter((r: any) => r.audit_status === 'approved')]
    .sort((a: any, b: any) => (b.favorite_count - a.favorite_count) || (b.view_count - a.view_count))
    .slice(0, 10);
  res.json({
    code: 0, message: 'ok',
    data: rows.map((r: any, idx: number) => ({
      rank: idx + 1, id: r.id, name: r.name, image: r.image,
      favoriteCount: r.favorite_count, calories: r.calories,
      mealType: r.meal_type, isRecommended: !!r.is_recommended
    }))
  });
});

export default router;
