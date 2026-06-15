import { Router } from 'express';
import { all, findById, insertRow, updateRow, deleteById, nextId, findMany } from '../db.js';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth.js';
import type { Ingredient } from '../../shared/types.js';

const router = Router();

function mapIng(row: any): Ingredient {
  return {
    id: row.id, name: row.name, category: row.category,
    calories: row.calories, protein: row.protein, carbs: row.carbs, fat: row.fat, fiber: row.fiber,
    vitaminA: row.vitamin_a, vitaminC: row.vitamin_c, calcium: row.calcium, iron: row.iron,
    isAllergen: !!row.is_allergen, allergenTags: JSON.parse(row.allergen_tags || '[]'), image: row.image
  };
}

router.get('/', authMiddleware, (req, res) => {
  const { category, keyword, page = 1, size = 50 } = req.query as any;
  let rows = all<any>('ingredients');
  if (category && category !== 'all') rows = rows.filter((r: any) => r.category === category);
  if (keyword) rows = rows.filter((r: any) => r.name.includes(keyword));
  rows = [...rows].sort((a: any, b: any) => a.id - b.id);
  const total = rows.length;
  const offset = (Number(page) - 1) * Number(size);
  const paged = rows.slice(offset, offset + Number(size));
  res.json({ code: 0, message: 'ok', data: paged.map(mapIng) });
});

router.get('/all', authMiddleware, (_req, res) => {
  const rows = [...all<any>('ingredients')].sort((a: any, b: any) => a.category.localeCompare(b.category) || a.id - b.id);
  res.json({ code: 0, message: 'ok', data: rows.map(mapIng) });
});

router.get('/categories', authMiddleware, (_req, res) => {
  const set = new Set(all<any>('ingredients').map((r: any) => r.category));
  res.json({ code: 0, message: 'ok', data: [...set].sort() });
});

router.post('/', authMiddleware, roleMiddleware('admin'), (req: AuthRequest, res) => {
  const { name, category, calories, protein, carbs, fat, fiber, vitaminA, vitaminC, calcium, iron, isAllergen, allergenTags } = req.body;
  if (!name || !category || calories == null) { res.status(400).json({ code: 400, message: '必填项不完整' }); return; }
  const id = nextId('ingredients');
  insertRow('ingredients', {
    id, name, category, calories, protein: protein || 0, carbs: carbs || 0, fat: fat || 0,
    fiber: fiber || 0, vitamin_a: vitaminA || null, vitamin_c: vitaminC || null, calcium: calcium || null, iron: iron || null,
    is_allergen: isAllergen ? 1 : 0, allergen_tags: JSON.stringify(allergenTags || []), image: null
  });
  res.json({ code: 0, message: '添加成功', data: { id } });
});

router.put('/:id', authMiddleware, roleMiddleware('admin'), (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const row = findById('ingredients', id) as any;
  if (!row) { res.status(404).json({ code: 404, message: '食材不存在' }); return; }
  const { name, category, calories, protein, carbs, fat, fiber, vitaminA, vitaminC, calcium, iron, isAllergen, allergenTags } = req.body;
  updateRow('ingredients', id, {
    name: name ?? row.name, category: category ?? row.category, calories: calories ?? row.calories,
    protein: protein ?? row.protein, carbs: carbs ?? row.carbs, fat: fat ?? row.fat, fiber: fiber ?? row.fiber,
    vitamin_a: vitaminA ?? row.vitamin_a, vitamin_c: vitaminC ?? row.vitamin_c,
    calcium: calcium ?? row.calcium, iron: iron ?? row.iron,
    is_allergen: isAllergen != null ? (isAllergen ? 1 : 0) : row.is_allergen,
    allergen_tags: JSON.stringify(allergenTags ?? JSON.parse(row.allergen_tags || '[]'))
  });
  res.json({ code: 0, message: '更新成功' });
});

router.delete('/:id', authMiddleware, roleMiddleware('admin'), (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!deleteById('ingredients', id)) { res.status(404).json({ code: 404, message: '食材不存在' }); return; }
  res.json({ code: 0, message: '删除成功' });
});

export default router;
