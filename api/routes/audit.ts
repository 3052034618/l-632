import { Router } from 'express';
import { findById, findMany, insertRow, updateRow, all, nextId } from '../db.js';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth.js';
import type { Recipe } from '../../shared/types.js';

const router = Router();

function loadIngredients(recipeId: number): any[] {
  const allIngs = all<any>('ingredients');
  return findMany<any>('recipe_ingredients', (r: any) => r.recipe_id === recipeId)
    .map((ri: any) => ({
      ingredient_id: ri.ingredient_id, amount: ri.amount,
      ingredient_name: allIngs.find((i: any) => i.id === ri.ingredient_id)?.name
    }));
}

function mapRecipe(row: any): Recipe {
  const author = row.author_id ? findById('users', row.author_id) : null;
  return {
    id: row.id, name: row.name, description: row.description, mealType: row.meal_type,
    prepTime: row.prep_time, cookTime: row.cook_time, servings: row.servings,
    calories: row.calories, protein: row.protein, carbs: row.carbs, fat: row.fat,
    steps: JSON.parse(row.steps || '[]'), image: row.image, authorId: row.author_id,
    authorName: (author as any)?.name, isCustom: !!row.is_custom, auditStatus: row.audit_status,
    auditRemark: row.audit_remark, isRecommended: !!row.is_recommended, favoriteCount: row.favorite_count,
    viewCount: row.view_count, createdAt: row.created_at, ingredients: loadIngredients(row.id).map((i: any) => ({
      ingredientId: i.ingredient_id, ingredientName: i.ingredient_name, amount: i.amount
    }))
  };
}

router.get('/pending', authMiddleware, roleMiddleware('dietitian', 'admin'), (_req: AuthRequest, res) => {
  const rows = all<any>('recipes').filter((r: any) => r.audit_status === 'pending')
    .sort((a: any, b: any) => b.created_at.localeCompare(a.created_at));
  res.json({ code: 0, message: 'ok', data: rows.map(mapRecipe) });
});

router.get('/all', authMiddleware, roleMiddleware('dietitian', 'admin'), (_req: AuthRequest, res) => {
  const rows = all<any>('recipes')
    .sort((a: any, b: any) => b.created_at.localeCompare(a.created_at));
  res.json({ code: 0, message: 'ok', data: rows.map(mapRecipe) });
});

router.get('/my', authMiddleware, (req: AuthRequest, res) => {
  const rows = all<any>('recipes').filter((r: any) => r.author_id === req.userId)
    .sort((a: any, b: any) => b.created_at.localeCompare(a.created_at));
  res.json({ code: 0, message: 'ok', data: rows.map(mapRecipe) });
});

router.put('/:id', authMiddleware, roleMiddleware('dietitian', 'admin'), (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const { status, remark, isRecommended } = req.body;
  if (!['approved', 'rejected'].includes(status)) { res.status(400).json({ code: 400, message: '无效的审核状态' }); return; }
  const row = findById('recipes', id) as any;
  if (!row || row.audit_status !== 'pending') { res.status(404).json({ code: 404, message: '审核项不存在或已处理' }); return; }
  const recommended = status === 'approved' ? (isRecommended ? 1 : 0) : 0;
  updateRow('recipes', id, { audit_status: status, audit_remark: remark || '', is_recommended: recommended });
  res.json({ code: 0, message: `审核已${status === 'approved' ? '通过' : '驳回'}` });
});

export default router;
