import { Router } from 'express';
import { findById, findOne, findMany, insertRow, updateRow, deleteRow, all, nextId, db } from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import type { Recipe, RecommendReason } from '../../shared/types.js';

const router = Router();

function loadIngredients(recipeId: number): any[] {
  const allIngs = all<any>('ingredients');
  return findMany<any>('recipe_ingredients', (r: any) => r.recipe_id === recipeId)
    .map((ri: any) => ({
      recipe_id: ri.recipe_id, ingredient_id: ri.ingredient_id, amount: ri.amount,
      ingredient_name: allIngs.find((i: any) => i.id === ri.ingredient_id)?.name
    }));
}

function mapRecipe(row: any, ings: any[], userId?: number): Recipe {
  const isFav = userId ? !!findOne('favorites', (f: any) => f.user_id === userId && f.recipe_id === row.id) : false;
  const author = row.author_id ? findById('users', row.author_id) : null;
  return {
    id: row.id, name: row.name, description: row.description, mealType: row.meal_type,
    prepTime: row.prep_time, cookTime: row.cook_time, servings: row.servings,
    calories: row.calories, protein: row.protein, carbs: row.carbs, fat: row.fat,
    steps: JSON.parse(row.steps || '[]'), image: row.image, authorId: row.author_id,
    authorName: (author as any)?.name, isCustom: !!row.is_custom, auditStatus: row.audit_status,
    auditRemark: row.audit_remark, isRecommended: !!row.is_recommended, favoriteCount: row.favorite_count,
    viewCount: row.view_count, createdAt: row.created_at, ingredients: ings.map((i: any) => ({
      ingredientId: i.ingredient_id, ingredientName: i.ingredient_name, amount: i.amount
    })), isFavorite: isFav
  };
}

router.get('/recommend', authMiddleware, (req: AuthRequest, res) => {
  const user = findById('users', req.userId!) as any;
  const userAllergies: string[] = JSON.parse(user?.allergies || '[]');
  const today = new Date().toISOString().split('T')[0];
  const types = ['breakfast', 'lunch', 'dinner'];
  const result: { recipe: Recipe; reason: RecommendReason }[] = [];
  const allIngs = all<any>('ingredients');
  const exclude: number[] = [];
  for (const meal of types) {
    let rows = all<any>('recipes').filter((r: any) => r.audit_status === 'approved' && r.meal_type === meal && !exclude.includes(r.id));
    if (user.health_goal === 'lose') {
      rows = rows.filter((r: any) => r.calories < 500);
      rows = rows.sort((a: any, b: any) => a.calories - b.calories || (b.is_recommended - a.is_recommended) || (b.protein - a.protein));
    } else if (user.health_goal === 'gain') {
      rows = rows.filter((r: any) => r.calories > 400);
      rows = rows.sort((a: any, b: any) => b.protein - a.protein || (b.is_recommended - a.is_recommended) || (b.calories - a.calories));
    } else {
      rows = rows.sort((a: any, b: any) => (b.is_recommended - a.is_recommended) || (b.favorite_count - a.favorite_count));
    }
    const safeRows: any[] = [];
    for (const r of rows) {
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
    const chosen = safeRows[0];
    if (chosen) {
      const recipe = mapRecipe(chosen, loadIngredients(chosen.id), req.userId);
      const reason = buildReason(chosen, user, userAllergies, allIngs);
      result.push({ recipe, reason });
      exclude.push(chosen.id);
    } else {
      result.push({
        recipe: null as any,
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
  res.json({ code: 0, message: 'ok', data: { recommend: result, date: today } });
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

router.get('/', (req: AuthRequest, res) => {
  const { page = 1, size = 20, mealType, keyword, sort = 'hot' } = req.query as any;
  let rows = all<any>('recipes').filter((r: any) => r.audit_status === 'approved');
  if (mealType) rows = rows.filter((r: any) => r.meal_type === mealType);
  if (keyword) rows = rows.filter((r: any) => r.name.includes(keyword) || r.description.includes(keyword));
  const total = rows.length;
  if (sort === 'new') rows = [...rows].sort((a: any, b: any) => b.created_at.localeCompare(a.created_at));
  else if (sort === 'calLow') rows = [...rows].sort((a: any, b: any) => a.calories - b.calories);
  else rows = [...rows].sort((a: any, b: any) => (b.is_recommended - a.is_recommended) || (b.favorite_count - a.favorite_count));
  const offset = (Number(page) - 1) * Number(size);
  const paged = rows.slice(offset, offset + Number(size));
  const data = paged.map((r: any) => mapRecipe(r, loadIngredients(r.id), req.userId));
  res.json({ code: 0, message: 'ok', data: { list: data, total, page: Number(page), size: Number(size) } });
});

router.get('/favorites', authMiddleware, (req: AuthRequest, res) => {
  const favs = findMany<any>('favorites', (f: any) => f.user_id === req.userId).sort((a: any, b: any) => b.created_at.localeCompare(a.created_at));
  const rows = favs.map((f: any) => findById('recipes', f.recipe_id)).filter(Boolean);
  const data = rows.map((r: any) => mapRecipe(r, loadIngredients(r.id), req.userId));
  res.json({ code: 0, message: 'ok', data });
});

router.get('/:id', (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const row = findById('recipes', id);
  if (!row) { res.status(404).json({ code: 404, message: '食谱不存在' }); return; }
  updateRow('recipes', id, { view_count: (row as any).view_count + 1 });
  res.json({ code: 0, message: 'ok', data: mapRecipe(row, loadIngredients(id), req.userId) });
});

router.post('/', authMiddleware, (req: AuthRequest, res) => {
  const { name, description, mealType, prepTime, cookTime, servings, steps, ingredients } = req.body;
  if (!name || !mealType || !ingredients?.length) { res.status(400).json({ code: 400, message: '必填项不完整' }); return; }
  let totalCal = 0, totalPro = 0, totalCarb = 0, totalFat = 0;
  for (const ing of ingredients) {
    const info = findById('ingredients', ing.ingredientId) as any;
    if (info) {
      const factor = ing.amount / 100;
      totalCal += info.calories * factor; totalPro += info.protein * factor;
      totalCarb += info.carbs * factor; totalFat += info.fat * factor;
    }
  }
  const id = nextId('recipes');
  insertRow('recipes', {
    id, name, description: description || '', meal_type: mealType, prep_time: prepTime || 0, cook_time: cookTime || 0,
    servings: servings || 1, calories: Math.round(totalCal), protein: Math.round(totalPro * 10) / 10,
    carbs: Math.round(totalCarb * 10) / 10, fat: Math.round(totalFat * 10) / 10, steps: JSON.stringify(steps || []),
    image: null, author_id: req.userId, is_custom: 1, audit_status: 'pending',
    audit_remark: null, is_recommended: 0, favorite_count: 0, view_count: 0
  });
  ingredients.forEach((ing: any) => {
    insertRow('recipe_ingredients', { id: nextId('recipe_ingredients'), recipe_id: id, ingredient_id: ing.ingredientId, amount: ing.amount });
  });
  res.json({ code: 0, message: '提交成功，等待营养师审核', data: { id } });
});

router.post('/:id/favorite', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = findOne('favorites', (f: any) => f.user_id === req.userId && f.recipe_id === id) as any;
  const recipe = findById('recipes', id) as any;
  if (existing) {
    deleteRow('favorites', (f: any) => f.id === existing.id);
    updateRow('recipes', id, { favorite_count: Math.max(0, recipe.favorite_count - 1) });
    res.json({ code: 0, message: '已取消收藏', data: { isFavorite: false } });
  } else {
    insertRow('favorites', { id: nextId('favorites'), user_id: req.userId, recipe_id: id });
    updateRow('recipes', id, { favorite_count: recipe.favorite_count + 1 });
    res.json({ code: 0, message: '已收藏', data: { isFavorite: true } });
  }
});

router.get('/share/:token', (_req, res) => {
  const token = _req.params.token;
  try {
    const decoded = Buffer.from(token, 'base64').toString();
    const parts = decoded.split(':');
    if (parts[0] !== 'recipe' || !parts[1]) { res.status(400).json({ code: 400, message: '无效的分享链接' }); return; }
    const id = Number(parts[1]);
    const row = findById('recipes', id);
    if (!row) { res.status(404).json({ code: 404, message: '食谱不存在' }); return; }
    res.json({ code: 0, message: 'ok', data: { recipeId: id, recipe: mapRecipe(row, loadIngredients(id)) } });
  } catch {
    res.status(400).json({ code: 400, message: '无效的分享链接' });
  }
});

router.post('/:id/share', authMiddleware, (_req: AuthRequest, res) => {
  const id = Number(_req.params.id);
  const token = Buffer.from(`recipe:${id}:${Date.now()}`).toString('base64');
  res.json({ code: 0, message: 'ok', data: { shareUrl: `/recipes/share/${token}`, shareId: id, token } });
});

export default router;
