import { Router } from 'express';
import { all, findById, findMany } from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { calcAchievementRate, calcNutritionTargets } from '../services/nutrition.js';
import type { RecommendReason } from '../../shared/types.js';

const router = Router();

router.get('/summary', authMiddleware, (req: AuthRequest, res) => {
  const userId = req.userId!;
  const user = findById('users', userId) as any;
  const userAllergies: string[] = JSON.parse(user?.allergies || '[]');
  const today = new Date().toISOString().split('T')[0];

  const rows = findMany<any>('diet_records', (r: any) => r.user_id === userId && r.record_date === today);
  const actual = rows.reduce((acc: any, r: any) => ({
    calories: acc.calories + (r.calories || 0), protein: acc.protein + (r.protein || 0),
    carbs: acc.carbs + (r.carbs || 0), fat: acc.fat + (r.fat || 0), fiber: 0
  }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  const target = calcNutritionTargets(user.daily_calorie_target);
  const { rate, warnings } = calcAchievementRate(target, actual);

  const allIngs = all<any>('ingredients');
  const types = ['breakfast', 'lunch', 'dinner'];
  const recommend: { recipe: any; reason: RecommendReason }[] = [];
  const exclude: number[] = [];
  for (const meal of types) {
    let recipeRows = all<any>('recipes').filter((r: any) => r.audit_status === 'approved' && r.meal_type === meal && !exclude.includes(r.id));
    if (user.health_goal === 'lose') {
      recipeRows = recipeRows.filter((r: any) => r.calories < 500);
      recipeRows = recipeRows.sort((a: any, b: any) => a.calories - b.calories || (b.is_recommended - a.is_recommended) || (b.protein - a.protein));
    } else if (user.health_goal === 'gain') {
      recipeRows = recipeRows.filter((r: any) => r.calories > 400);
      recipeRows = recipeRows.sort((a: any, b: any) => b.protein - a.protein || (b.is_recommended - a.is_recommended) || (b.calories - a.calories));
    } else {
      recipeRows = recipeRows.sort((a: any, b: any) => (b.is_recommended - a.is_recommended) || (b.favorite_count - a.favorite_count));
    }
    const safeRows: any[] = [];
    for (const r of recipeRows) {
      if (userAllergies.length === 0) { safeRows.push(r); continue; }
      const recipeIngIds = findMany<any>('recipe_ingredients', (ri: any) => ri.recipe_id === r.id).map((ri: any) => ri.ingredient_id);
      const recipeAllergenTags = new Set<string>();
      for (const ingId of recipeIngIds) {
        const ing = allIngs.find((i: any) => i.id === ingId);
        if (ing) {
          const tags: string[] = JSON.parse(ing.allergen_tags || '[]');
          tags.forEach(t => recipeAllergenTags.add(t));
        }
      }
      const hasAllergen = userAllergies.some((ua: string) => recipeAllergenTags.has(ua));
      if (!hasAllergen) safeRows.push(r);
    }
    const row = safeRows[0];
    if (row) {
      const ings = findMany<any>('recipe_ingredients', (r: any) => r.recipe_id === row.id).map((ri: any) => ({
        ingredient_id: ri.ingredient_id, amount: ri.amount,
        ingredient_name: allIngs.find((i: any) => i.id === ri.ingredient_id)?.name
      }));
      const isFav = !!findMany<any>('favorites', (f: any) => f.user_id === userId && f.recipe_id === row.id).length;
      const recipe = {
        id: row.id, name: row.name, description: row.description, mealType: row.meal_type,
        prepTime: row.prep_time, cookTime: row.cook_time, servings: row.servings,
        calories: row.calories, protein: row.protein, carbs: row.carbs, fat: row.fat,
        image: row.image, isRecommended: !!row.is_recommended, favoriteCount: row.favorite_count,
        ingredients: ings, isFavorite: isFav
      };
      const reason = buildReason(row, user, userAllergies, allIngs);
      recommend.push({ recipe, reason });
      exclude.push(row.id);
    } else {
      recommend.push({
        recipe: null,
        reason: {
          positive: [],
          avoided: [],
          goalMatch: user.health_goal === 'lose'
            ? '未找到热量<500kcal且不含过敏原的合适食谱'
            : user.health_goal === 'gain'
            ? '未找到热量>400kcal且不含过敏原的合适食谱'
            : '未找到不含过敏原的合适食谱'
        }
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

function buildReason(recipe: any, user: any, userAllergies: string[], allIngs: any[]): RecommendReason {
  const positive: string[] = [];
  const avoided: string[] = [];
  const recipeIngIds = findMany<any>('recipe_ingredients', (ri: any) => ri.recipe_id === recipe.id).map((ri: any) => ri.ingredient_id);
  const recipeAllergenTags = new Set<string>();
  for (const ingId of recipeIngIds) {
    const ing = allIngs.find((i: any) => i.id === ingId);
    if (ing) {
      const tags: string[] = JSON.parse(ing.allergen_tags || '[]');
      tags.forEach(t => recipeAllergenTags.add(t));
    }
  }
  const avoidedAllergens = userAllergies.filter((a: string) => !recipeAllergenTags.has(a));
  if (avoidedAllergens.length > 0) {
    avoided.push(`已避开过敏原：${avoidedAllergens.join('、')}`);
  }
  if (recipe.is_recommended) positive.push('营养师推荐');
  if (recipe.protein > 25) positive.push('高蛋白，适合肌肉修复');
  if (recipe.calories < 400) positive.push('低热量，适合减脂期');
  if (recipe.fat < 10) positive.push('低脂，清淡健康');
  const goalMatch = user.health_goal === 'lose'
    ? `热量 ${recipe.calories} kcal < 500 kcal，符合减脂目标（低热量优先）`
    : user.health_goal === 'gain'
    ? `蛋白质 ${recipe.protein.toFixed(1)} g，符合增肌目标（高蛋白优先）`
    : `热量适中，营养均衡，符合维持目标`;
  return { positive, avoided, goalMatch };
}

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
