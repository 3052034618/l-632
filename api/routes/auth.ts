import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { findOne, insertRow, updateRow, findById } from '../db.js';
import { authMiddleware, JWT_SECRET, AuthRequest } from '../middleware/auth.js';
import { calcBMI, calcDailyCalorie, calcNutritionTargets } from '../services/nutrition.js';
import type { User } from '../../shared/types.js';

const router = Router();

function mapUser(row: any): Omit<User, 'passwordHash'> {
  return {
    id: row.id, email: row.email, name: row.name, role: row.role,
    height: row.height, weight: row.weight, age: row.age, gender: row.gender,
    allergies: JSON.parse(row.allergies || '[]'), healthGoal: row.health_goal,
    dailyCalorieTarget: row.daily_calorie_target, bmi: row.bmi, avatar: row.avatar,
    createdAt: row.created_at
  };
}

router.post('/register', (req, res) => {
  const { email, password, name, height, weight, age, gender, allergies, healthGoal } = req.body;
  if (!email || !password || !name || !height || !weight || !healthGoal) {
    res.status(400).json({ code: 400, message: '必填项不完整' }); return;
  }
  const existing = findOne('users', (u: any) => u.email === email);
  if (existing) { res.status(409).json({ code: 409, message: '邮箱已被注册' }); return; }
  const bmi = calcBMI(height, weight);
  const calTarget = calcDailyCalorie(height, weight, age || 25, gender, healthGoal);
  const hash = bcrypt.hashSync(password, 10);
  const row = insertRow('users', {
    email, password_hash: hash, name, role: 'user', height, weight,
    age: age || null, gender: gender || null, allergies: JSON.stringify(allergies || []),
    health_goal: healthGoal, daily_calorie_target: calTarget, bmi
  });
  const userId = row.id;
  const token = jwt.sign({ id: userId, role: 'user' }, JWT_SECRET, { expiresIn: '7d' });
  const user = mapUser(findById('users', userId));
  res.json({ code: 0, message: '注册成功', data: { token, user, targets: calcNutritionTargets(calTarget) } });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const row = findOne('users', (u: any) => u.email === email) as any;
  if (!row || !bcrypt.compareSync(password || '', row.password_hash)) {
    res.status(401).json({ code: 401, message: '邮箱或密码错误' }); return;
  }
  const token = jwt.sign({ id: row.id, role: row.role }, JWT_SECRET, { expiresIn: '7d' });
  const user = mapUser(row);
  res.json({ code: 0, message: '登录成功', data: { token, user, targets: calcNutritionTargets(row.daily_calorie_target) } });
});

router.get('/profile', authMiddleware, (req: AuthRequest, res) => {
  const row = findById('users', req.userId!);
  if (!row) { res.status(404).json({ code: 404, message: '用户不存在' }); return; }
  const user = mapUser(row as any);
  res.json({ code: 0, message: 'ok', data: { user, targets: calcNutritionTargets((row as any).daily_calorie_target) } });
});

router.put('/profile', authMiddleware, (req: AuthRequest, res) => {
  const { name, height, weight, age, gender, allergies, healthGoal } = req.body;
  const current = findById('users', req.userId!) as any;
  if (!current) { res.status(404).json({ code: 404, message: '用户不存在' }); return; }
  const newHeight = height ?? current.height;
  const newWeight = weight ?? current.weight;
  const newAge = age ?? current.age ?? 25;
  const newGender = gender ?? current.gender;
  const newGoal = healthGoal ?? current.health_goal;
  const bmi = calcBMI(newHeight, newWeight);
  const calTarget = calcDailyCalorie(newHeight, newWeight, newAge, newGender, newGoal);
  updateRow('users', req.userId!, {
    name: name ?? current.name, height: newHeight, weight: newWeight, age: newAge, gender: newGender,
    allergies: JSON.stringify(allergies ?? JSON.parse(current.allergies || '[]')),
    health_goal: newGoal, daily_calorie_target: calTarget, bmi
  });
  const row = findById('users', req.userId!);
  const user = mapUser(row as any);
  res.json({ code: 0, message: '更新成功', data: { user, targets: calcNutritionTargets(calTarget) } });
});

export default router;
