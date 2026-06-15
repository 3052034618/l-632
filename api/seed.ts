import bcrypt from 'bcryptjs';
import { findMany, insertRow, findOne, nextId, db } from './db.js';

interface RawIngredient {
  name: string; category: string; calories: number; protein: number; carbs: number;
  fat: number; fiber: number; isAllergen: number; allergenTags: string;
}

const INGREDIENTS: RawIngredient[] = [
  { name: '白米饭', category: '主食', calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, isAllergen: 0, allergenTags: '[]' },
  { name: '糙米饭', category: '主食', calories: 111, protein: 2.6, carbs: 23, fat: 0.9, fiber: 1.8, isAllergen: 0, allergenTags: '[]' },
  { name: '全麦面包', category: '主食', calories: 247, protein: 13, carbs: 41, fat: 4.2, fiber: 7, isAllergen: 1, allergenTags: '["麸质"]' },
  { name: '燕麦片', category: '主食', calories: 389, protein: 17, carbs: 66, fat: 7, fiber: 11, isAllergen: 1, allergenTags: '["麸质"]' },
  { name: '红薯', category: '主食', calories: 86, protein: 1.6, carbs: 20, fat: 0.1, fiber: 3, isAllergen: 0, allergenTags: '[]' },
  { name: '玉米', category: '主食', calories: 112, protein: 4, carbs: 22.8, fat: 1.2, fiber: 2.9, isAllergen: 0, allergenTags: '[]' },
  { name: '鸡胸肉', category: '肉类', calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, isAllergen: 0, allergenTags: '[]' },
  { name: '牛肉(瘦)', category: '肉类', calories: 250, protein: 26, carbs: 0, fat: 15, fiber: 0, isAllergen: 0, allergenTags: '[]' },
  { name: '猪肉(瘦)', category: '肉类', calories: 143, protein: 20.3, carbs: 1.5, fat: 6.2, fiber: 0, isAllergen: 0, allergenTags: '[]' },
  { name: '三文鱼', category: '肉类', calories: 208, protein: 20, carbs: 0, fat: 13, fiber: 0, isAllergen: 1, allergenTags: '["海鲜"]' },
  { name: '虾', category: '肉类', calories: 99, protein: 24, carbs: 0.2, fat: 0.3, fiber: 0, isAllergen: 1, allergenTags: '["海鲜"]' },
  { name: '鸡蛋', category: '蛋奶', calories: 155, protein: 13, carbs: 1.1, fat: 11, fiber: 0, isAllergen: 1, allergenTags: '["蛋奶"]' },
  { name: '牛奶', category: '蛋奶', calories: 42, protein: 3.4, carbs: 5, fat: 1, fiber: 0, isAllergen: 1, allergenTags: '["蛋奶"]' },
  { name: '酸奶', category: '蛋奶', calories: 59, protein: 10, carbs: 3.6, fat: 0.7, fiber: 0, isAllergen: 1, allergenTags: '["蛋奶"]' },
  { name: '奶酪', category: '蛋奶', calories: 402, protein: 25, carbs: 1.3, fat: 33, fiber: 0, isAllergen: 1, allergenTags: '["蛋奶"]' },
  { name: '西兰花', category: '蔬菜', calories: 34, protein: 2.8, carbs: 7, fat: 0.4, fiber: 2.6, isAllergen: 0, allergenTags: '[]' },
  { name: '菠菜', category: '蔬菜', calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2, isAllergen: 0, allergenTags: '[]' },
  { name: '番茄', category: '蔬菜', calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2, isAllergen: 0, allergenTags: '[]' },
  { name: '黄瓜', category: '蔬菜', calories: 16, protein: 0.7, carbs: 3.6, fat: 0.1, fiber: 0.5, isAllergen: 0, allergenTags: '[]' },
  { name: '胡萝卜', category: '蔬菜', calories: 41, protein: 0.9, carbs: 9.6, fat: 0.2, fiber: 2.8, isAllergen: 0, allergenTags: '[]' },
  { name: '生菜', category: '蔬菜', calories: 15, protein: 1.4, carbs: 2.9, fat: 0.2, fiber: 1.3, isAllergen: 0, allergenTags: '[]' },
  { name: '彩椒', category: '蔬菜', calories: 27, protein: 0.9, carbs: 6.3, fat: 0.3, fiber: 2.1, isAllergen: 0, allergenTags: '[]' },
  { name: '洋葱', category: '蔬菜', calories: 40, protein: 1.1, carbs: 9.3, fat: 0.1, fiber: 1.7, isAllergen: 0, allergenTags: '[]' },
  { name: '蘑菇', category: '蔬菜', calories: 22, protein: 3.1, carbs: 3.3, fat: 0.3, fiber: 1, isAllergen: 0, allergenTags: '[]' },
  { name: '豆腐', category: '豆类', calories: 76, protein: 8, carbs: 1.9, fat: 4.8, fiber: 0.3, isAllergen: 1, allergenTags: '["大豆"]' },
  { name: '黄豆', category: '豆类', calories: 446, protein: 36, carbs: 30, fat: 19, fiber: 9.3, isAllergen: 1, allergenTags: '["大豆"]' },
  { name: '红豆', category: '豆类', calories: 324, protein: 20, carbs: 60, fat: 0.6, fiber: 7.7, isAllergen: 0, allergenTags: '[]' },
  { name: '绿豆', category: '豆类', calories: 316, protein: 21, carbs: 55, fat: 0.8, fiber: 6.4, isAllergen: 0, allergenTags: '[]' },
  { name: '花生', category: '坚果', calories: 567, protein: 26, carbs: 16, fat: 49, fiber: 8.5, isAllergen: 1, allergenTags: '["花生","坚果"]' },
  { name: '核桃', category: '坚果', calories: 654, protein: 15, carbs: 14, fat: 65, fiber: 6.7, isAllergen: 1, allergenTags: '["坚果"]' },
  { name: '杏仁', category: '坚果', calories: 579, protein: 21, carbs: 22, fat: 50, fiber: 12, isAllergen: 1, allergenTags: '["坚果"]' },
  { name: '苹果', category: '水果', calories: 52, protein: 0.3, carbs: 14, fat: 0.2, fiber: 2.4, isAllergen: 0, allergenTags: '[]' },
  { name: '香蕉', category: '水果', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, fiber: 2.6, isAllergen: 0, allergenTags: '[]' },
  { name: '蓝莓', category: '水果', calories: 57, protein: 0.7, carbs: 14, fat: 0.3, fiber: 2.4, isAllergen: 0, allergenTags: '[]' },
  { name: '草莓', category: '水果', calories: 32, protein: 0.7, carbs: 7.7, fat: 0.3, fiber: 2, isAllergen: 0, allergenTags: '[]' },
  { name: '橙子', category: '水果', calories: 47, protein: 0.9, carbs: 12, fat: 0.1, fiber: 2.4, isAllergen: 0, allergenTags: '[]' },
  { name: '牛油果', category: '水果', calories: 160, protein: 2, carbs: 9, fat: 15, fiber: 7, isAllergen: 0, allergenTags: '[]' },
  { name: '橄榄油', category: '油脂', calories: 884, protein: 0, carbs: 0, fat: 100, fiber: 0, isAllergen: 0, allergenTags: '[]' },
  { name: '花生油', category: '油脂', calories: 899, protein: 0, carbs: 0, fat: 100, fiber: 0, isAllergen: 1, allergenTags: '["花生"]' },
  { name: '黄油', category: '油脂', calories: 717, protein: 0.9, carbs: 0.1, fat: 81, fiber: 0, isAllergen: 1, allergenTags: '["蛋奶"]' },
  { name: '酱油', category: '调味品', calories: 53, protein: 8, carbs: 5, fat: 0.3, fiber: 0, isAllergen: 1, allergenTags: '["大豆"]' },
  { name: '醋', category: '调味品', calories: 21, protein: 0.3, carbs: 5, fat: 0, fiber: 0, isAllergen: 0, allergenTags: '[]' },
  { name: '蜂蜜', category: '调味品', calories: 304, protein: 0.3, carbs: 82, fat: 0, fiber: 0.2, isAllergen: 0, allergenTags: '[]' },
  { name: '盐', category: '调味品', calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, isAllergen: 0, allergenTags: '[]' },
  { name: '黑胡椒', category: '调味品', calories: 251, protein: 10, carbs: 64, fat: 3.3, fiber: 25, isAllergen: 0, allergenTags: '[]' },
  { name: '鸡胸肉肠', category: '肉类', calories: 120, protein: 18, carbs: 3, fat: 4, fiber: 0, isAllergen: 0, allergenTags: '[]' },
  { name: '金枪鱼罐头', category: '肉类', calories: 116, protein: 26, carbs: 0, fat: 1, fiber: 0, isAllergen: 1, allergenTags: '["海鲜"]' },
  { name: '紫菜', category: '蔬菜', calories: 35, protein: 29, carbs: 47, fat: 1.7, fiber: 21.6, isAllergen: 1, allergenTags: '["海鲜"]' },
  { name: '芝麻', category: '坚果', calories: 573, protein: 21, carbs: 23, fat: 49, fiber: 14, isAllergen: 1, allergenTags: '["坚果"]' },
  { name: '藜麦', category: '主食', calories: 368, protein: 14, carbs: 64, fat: 6, fiber: 7, isAllergen: 0, allergenTags: '[]' }
];

export function initDatabase(): void { /* no-op for lowdb */ }

export function seedDatabase(): void {
  if (findMany<any>('users', () => true).length > 0) return;

  const hash = (pw: string) => bcrypt.hashSync(pw, 10);

  const insertUser = (data: any) => insertRow('users', { ...data, password_hash: hash(data.password) });

  insertUser({ id: nextId('users'), email: 'admin@health.com', password: 'admin123', name: '系统管理员', role: 'admin', height: 175, weight: 70, age: 35, gender: 'male', allergies: '[]', health_goal: 'balance', daily_calorie_target: 2200, bmi: 22.9 });
  insertUser({ id: nextId('users'), email: 'dietitian@health.com', password: 'diet123', name: '李营养师', role: 'dietitian', height: 168, weight: 58, age: 30, gender: 'female', allergies: '[]', health_goal: 'maintain', daily_calorie_target: 1800, bmi: 20.5 });
  insertUser({ id: nextId('users'), email: 'user@health.com', password: 'user123', name: '张三', role: 'user', height: 170, weight: 75, age: 28, gender: 'male', allergies: '[]', health_goal: 'lose', daily_calorie_target: 1800, bmi: 25.9 });

  const ingIds: Record<string, number> = {};
  INGREDIENTS.forEach(ing => {
    const id = nextId('ingredients');
    ingIds[ing.name] = id;
    insertRow('ingredients', {
      id, name: ing.name, category: ing.category, calories: ing.calories, protein: ing.protein,
      carbs: ing.carbs, fat: ing.fat, fiber: ing.fiber, vitamin_a: null, vitamin_c: null, calcium: null, iron: null,
      is_allergen: ing.isAllergen, allergen_tags: ing.allergenTags, image: null
    });
  });

  const recipes = [
    { name: '减脂鸡胸肉沙拉', desc: '高蛋白低脂肪，清爽可口适合减脂期', meal: 'breakfast', prep: 10, cook: 15, servings: 1, cals: 320, pro: 42, carb: 15, fat: 10, steps: ['鸡胸肉切块，加黑胡椒腌制10分钟', '平底锅煎至两面金黄', '生菜、番茄、彩椒、黄瓜洗净切好', '所有材料混合，淋橄榄油和醋汁拌匀'], ings: [{ n: '鸡胸肉', a: 150 }, { n: '生菜', a: 80 }, { n: '番茄', a: 100 }, { n: '彩椒', a: 50 }, { n: '黄瓜', a: 60 }, { n: '橄榄油', a: 8 }, { n: '黑胡椒', a: 1 }], rec: 1, fav: 328, view: 2156 },
    { name: '燕麦牛奶水果碗', desc: '富含膳食纤维，早晨能量满满', meal: 'breakfast', prep: 5, cook: 5, servings: 1, cals: 380, pro: 18, carb: 55, fat: 10, steps: ['燕麦片加牛奶微波炉2分钟', '香蕉切片，蓝莓洗净', '淋蜂蜜，撒杏仁碎点缀'], ings: [{ n: '燕麦片', a: 50 }, { n: '牛奶', a: 250 }, { n: '香蕉', a: 80 }, { n: '蓝莓', a: 50 }, { n: '杏仁', a: 10 }, { n: '蜂蜜', a: 8 }], rec: 1, fav: 512, view: 3892 },
    { name: '全麦三明治', desc: '营养均衡，便携上班族首选', meal: 'breakfast', prep: 8, cook: 5, servings: 1, cals: 420, pro: 28, carb: 45, fat: 14, steps: ['全麦面包烤至微金黄', '铺生菜、番茄片', '放鸡胸肉片、奶酪、鸡蛋', '对角切开即可'], ings: [{ n: '全麦面包', a: 80 }, { n: '鸡胸肉肠', a: 50 }, { n: '鸡蛋', a: 50 }, { n: '奶酪', a: 20 }, { n: '生菜', a: 30 }, { n: '番茄', a: 40 }], rec: 0, fav: 246, view: 1823 },
    { name: '牛油果鸡蛋吐司', desc: '好脂肪优质蛋白，网红早餐', meal: 'breakfast', prep: 5, cook: 5, servings: 1, cals: 395, pro: 18, carb: 35, fat: 22, steps: ['全麦面包烘烤', '牛油果压泥抹面包', '煎溏心蛋放在上方', '撒黑胡椒、盐即可'], ings: [{ n: '全麦面包', a: 60 }, { n: '牛油果', a: 80 }, { n: '鸡蛋', a: 60 }, { n: '黑胡椒', a: 1 }, { n: '盐', a: 1 }], rec: 1, fav: 421, view: 3102 },
    { name: '希腊酸奶水果碗', desc: '高蛋白益生菌，肠道友好', meal: 'breakfast', prep: 5, cook: 0, servings: 1, cals: 290, pro: 25, carb: 40, fat: 4, steps: ['酸奶倒入碗中', '草莓、蓝莓洗净摆放', '撒核桃碎、淋蜂蜜'], ings: [{ n: '酸奶', a: 200 }, { n: '草莓', a: 80 }, { n: '蓝莓', a: 40 }, { n: '核桃', a: 15 }, { n: '蜂蜜', a: 10 }], rec: 0, fav: 198, view: 1456 },
    { name: '藜麦鸡胸肉碗', desc: '超级食物搭配，增肌减脂双优', meal: 'lunch', prep: 15, cook: 20, servings: 1, cals: 520, pro: 52, carb: 48, fat: 12, steps: ['藜麦洗净煮15分钟', '鸡胸肉调味煎熟切片', '西兰花焯水', '所有食材组装，淋橄榄油酱油'], ings: [{ n: '藜麦', a: 80 }, { n: '鸡胸肉', a: 180 }, { n: '西兰花', a: 150 }, { n: '胡萝卜', a: 50 }, { n: '橄榄油', a: 10 }, { n: '酱油', a: 10 }], rec: 1, fav: 456, view: 3420 },
    { name: '糙米饭三文鱼套餐', desc: 'Omega-3+优质碳水，脑力充能', meal: 'lunch', prep: 10, cook: 25, servings: 1, cals: 580, pro: 42, carb: 56, fat: 18, steps: ['糙米提前浸泡蒸熟', '三文鱼煎至两面微焦', '菠菜清炒', '味增汤佐餐'], ings: [{ n: '糙米饭', a: 200 }, { n: '三文鱼', a: 150 }, { n: '菠菜', a: 120 }, { n: '橄榄油', a: 8 }, { n: '酱油', a: 8 }], rec: 1, fav: 389, view: 2890 },
    { name: '牛肉西兰花炒饭', desc: '高蛋白增肌餐，铁锅炒制更香', meal: 'lunch', prep: 10, cook: 15, servings: 1, cals: 545, pro: 44, carb: 52, fat: 15, steps: ['牛肉切片腌制', '热锅爆炒牛肉盛出', '炒蔬菜丁', '加入米饭和牛肉炒匀调味'], ings: [{ n: '糙米饭', a: 220 }, { n: '牛肉(瘦)', a: 150 }, { n: '西兰花', a: 100 }, { n: '胡萝卜', a: 40 }, { n: '洋葱', a: 40 }, { n: '橄榄油', a: 10 }], rec: 0, fav: 278, view: 2045 },
    { name: '豆腐蔬菜煲', desc: '素食友好，低卡高蛋白', meal: 'lunch', prep: 10, cook: 20, servings: 1, cals: 380, pro: 28, carb: 42, fat: 10, steps: ['豆腐切块煎至金黄', '蘑菇、彩椒、胡萝卜切块', '加水和酱油炖煮10分钟', '勾芡撒葱花'], ings: [{ n: '豆腐', a: 200 }, { n: '蘑菇', a: 80 }, { n: '彩椒', a: 60 }, { n: '胡萝卜', a: 50 }, { n: '糙米饭', a: 180 }, { n: '酱油', a: 12 }], rec: 0, fav: 167, view: 1234 },
    { name: '金枪鱼寿司碗', desc: '日式风味，简餐便捷', meal: 'lunch', prep: 15, cook: 10, servings: 1, cals: 480, pro: 36, carb: 55, fat: 12, steps: ['白米饭煮熟', '金枪鱼撕碎拌酱油', '黄瓜、胡萝卜切丝', '所有食材摆盘，撒芝麻海苔'], ings: [{ n: '白米饭', a: 200 }, { n: '金枪鱼罐头', a: 120 }, { n: '黄瓜', a: 60 }, { n: '胡萝卜', a: 40 }, { n: '紫菜', a: 3 }, { n: '芝麻', a: 5 }, { n: '酱油', a: 10 }], rec: 1, fav: 312, view: 2378 },
    { name: '虾仁时蔬意面', desc: '海鲜低卡版意面，饱腹不胖', meal: 'dinner', prep: 10, cook: 15, servings: 1, cals: 485, pro: 40, carb: 52, fat: 14, steps: ['意面煮至八分熟', '虾仁炒至变色', '加番茄、洋葱、彩椒炒香', '加入意面和奶酪粉翻拌'], ings: [{ n: '糙米饭', a: 80 }, { n: '虾', a: 150 }, { n: '番茄', a: 120 }, { n: '洋葱', a: 40 }, { n: '彩椒', a: 50 }, { n: '奶酪', a: 15 }, { n: '橄榄油', a: 10 }], rec: 1, fav: 345, view: 2689 },
    { name: '清蒸鸡胸肉蔬菜', desc: '最朴素的减脂晚餐，零负担', meal: 'dinner', prep: 10, cook: 20, servings: 1, cals: 340, pro: 46, carb: 22, fat: 8, steps: ['鸡胸肉调味腌制', '西兰花、胡萝卜、红薯切好', '一起上锅蒸15-20分钟', '出锅淋少许酱油'], ings: [{ n: '鸡胸肉', a: 180 }, { n: '西兰花', a: 150 }, { n: '胡萝卜', a: 60 }, { n: '红薯', a: 100 }, { n: '酱油', a: 6 }], rec: 1, fav: 467, view: 3567 },
    { name: '番茄牛肉蔬菜汤', desc: '暖胃低卡，晚餐轻食', meal: 'dinner', prep: 15, cook: 40, servings: 1, cals: 395, pro: 38, carb: 32, fat: 12, steps: ['牛肉切块焯水', '番茄去皮切块炒出汁', '加洋葱、胡萝卜、牛肉炖30分钟', '最后加土豆煮熟调味'], ings: [{ n: '牛肉(瘦)', a: 150 }, { n: '番茄', a: 200 }, { n: '洋葱', a: 50 }, { n: '胡萝卜', a: 60 }, { n: '红薯', a: 60 }, { n: '糙米饭', a: 100 }, { n: '橄榄油', a: 8 }], rec: 0, fav: 234, view: 1890 },
    { name: '三文鱼牛油果沙拉', desc: '轻食主义，生酮友好', meal: 'dinner', prep: 10, cook: 10, servings: 1, cals: 460, pro: 36, carb: 18, fat: 28, steps: ['三文鱼煎熟', '生菜、番茄、黄瓜切好', '牛油果切片', '所有材料组合，淋特制酱汁'], ings: [{ n: '三文鱼', a: 140 }, { n: '牛油果', a: 80 }, { n: '生菜', a: 80 }, { n: '番茄', a: 80 }, { n: '黄瓜', a: 60 }, { n: '核桃', a: 10 }, { n: '橄榄油', a: 10 }], rec: 1, fav: 389, view: 2945 },
    { name: '红豆薏米粥', desc: '去水肿神器，养生晚餐', meal: 'dinner', prep: 30, cook: 60, servings: 1, cals: 320, pro: 14, carb: 62, fat: 2, steps: ['红豆、绿豆、薏米浸泡4小时', '大火烧开转小火炖1小时', '加蜂蜜调味', '可搭配煮鸡蛋'], ings: [{ n: '红豆', a: 50 }, { n: '绿豆', a: 30 }, { n: '蜂蜜', a: 10 }, { n: '鸡蛋', a: 50 }], rec: 0, fav: 189, view: 1423 },
    { name: '能量蛋白棒', desc: '运动前后补充，便携小食', meal: 'snack', prep: 10, cook: 0, servings: 1, cals: 220, pro: 18, carb: 22, fat: 8, steps: ['燕麦、花生酱、蜂蜜混合', '加入杏仁碎、芝麻', '压入模具冷藏1小时', '切块即可'], ings: [{ n: '燕麦片', a: 30 }, { n: '花生', a: 15 }, { n: '蜂蜜', a: 12 }, { n: '杏仁', a: 10 }, { n: '芝麻', a: 5 }], rec: 1, fav: 412, view: 3012 },
    { name: '坚果水果酸奶杯', desc: '下午茶点心，营养加分', meal: 'snack', prep: 5, cook: 0, servings: 1, cals: 260, pro: 16, carb: 30, fat: 9, steps: ['酸奶打底', '铺一层麦片', '加香蕉、草莓', '撒核桃碎淋蜂蜜'], ings: [{ n: '酸奶', a: 150 }, { n: '燕麦片', a: 20 }, { n: '香蕉', a: 60 }, { n: '草莓', a: 50 }, { n: '核桃', a: 10 }, { n: '蜂蜜', a: 6 }], rec: 0, fav: 278, view: 2012 },
    { name: '增肌奶昔', desc: '训练后补充，高蛋白好吸收', meal: 'snack', prep: 3, cook: 0, servings: 1, cals: 420, pro: 32, carb: 48, fat: 8, steps: ['牛奶、酸奶倒入搅拌机', '加香蕉、花生酱', '加燕麦片', '高速搅拌30秒'], ings: [{ n: '牛奶', a: 250 }, { n: '酸奶', a: 100 }, { n: '香蕉', a: 100 }, { n: '花生', a: 15 }, { n: '燕麦片', a: 30 }], rec: 0, fav: 156, view: 1134 },
    { name: '玉米番茄沙拉', desc: '低卡加餐，维生素丰富', meal: 'snack', prep: 8, cook: 0, servings: 1, cals: 180, pro: 6, carb: 35, fat: 3, steps: ['玉米粒沥干', '番茄、黄瓜切丁', '加少许橄榄油和盐', '混合均匀即可'], ings: [{ n: '玉米', a: 150 }, { n: '番茄', a: 100 }, { n: '黄瓜', a: 80 }, { n: '橄榄油', a: 5 }, { n: '盐', a: 1 }], rec: 0, fav: 134, view: 987 },
    { name: '烤红薯酸奶', desc: '甜口加餐，碳水友好', meal: 'snack', prep: 5, cook: 30, servings: 1, cals: 245, pro: 10, carb: 45, fat: 2, steps: ['红薯包纸烤箱200度30分钟', '切开对半', '淋上酸奶', '撒蓝莓点缀'], ings: [{ n: '红薯', a: 200 }, { n: '酸奶', a: 100 }, { n: '蓝莓', a: 30 }], rec: 0, fav: 201, view: 1567 }
  ];

  recipes.forEach(r => {
    const id = nextId('recipes');
    insertRow('recipes', {
      id, name: r.name, description: r.desc, meal_type: r.meal, prep_time: r.prep, cook_time: r.cook,
      servings: r.servings, calories: r.cals, protein: r.pro, carbs: r.carb, fat: r.fat,
      steps: JSON.stringify(r.steps), image: null, author_id: 1, is_custom: 0, audit_status: 'approved',
      audit_remark: null, is_recommended: r.rec, favorite_count: r.fav, view_count: r.view
    });
    r.ings.forEach(i => {
      if (ingIds[i.n]) {
        insertRow('recipe_ingredients', { id: nextId('recipe_ingredients'), recipe_id: id, ingredient_id: ingIds[i.n], amount: i.a });
      }
    });
  });

  const today = new Date();
  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const d = new Date(today); d.setDate(d.getDate() - dayOffset);
    const dateStr = d.toISOString().split('T')[0];
    const meals = [
      { t: 'breakfast', rid: 2, name: '燕麦牛奶水果碗', cal: 380, pro: 18, carb: 55, fat: 10 },
      { t: 'lunch', rid: 6, name: '藜麦鸡胸肉碗', cal: 520, pro: 52, carb: 48, fat: 12 },
      { t: 'dinner', rid: 12, name: '清蒸鸡胸肉蔬菜', cal: 340, pro: 46, carb: 22, fat: 8 }
    ];
    if (dayOffset === 0) {
      insertRow('diet_records', { id: nextId('diet_records'), user_id: 3, meal_type: meals[0].t, recipe_id: meals[0].rid, recipe_name: meals[0].name, ingredient_id: null, ingredient_name: null, amount: 1, calories: meals[0].cal, protein: meals[0].pro, carbs: meals[0].carb, fat: meals[0].fat, record_date: dateStr });
      insertRow('diet_records', { id: nextId('diet_records'), user_id: 3, meal_type: meals[1].t, recipe_id: meals[1].rid, recipe_name: meals[1].name, ingredient_id: null, ingredient_name: null, amount: 1, calories: meals[1].cal, protein: meals[1].pro, carbs: meals[1].carb, fat: meals[1].fat, record_date: dateStr });
    } else {
      meals.forEach(m => {
        const j = 0.85 + Math.random() * 0.3;
        insertRow('diet_records', { id: nextId('diet_records'), user_id: 3, meal_type: m.t, recipe_id: m.rid, recipe_name: m.name, ingredient_id: null, ingredient_name: null, amount: 1, calories: Math.round(m.cal * j), protein: Math.round(m.pro * j), carbs: Math.round(m.carb * j), fat: Math.round(m.fat * j * 10) / 10, record_date: dateStr });
      });
    }
  }
  [2, 4, 6, 7, 12, 16].forEach(rid => {
    insertRow('favorites', { id: nextId('favorites'), user_id: 3, recipe_id: rid });
  });
}
