export type UserRole = 'user' | 'dietitian' | 'admin';
export type HealthGoal = 'lose' | 'gain' | 'maintain' | 'balance';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type AuditStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  id: number;
  email: string;
  passwordHash?: string;
  name: string;
  role: UserRole;
  height: number;
  weight: number;
  age?: number;
  gender?: 'male' | 'female';
  allergies: string[];
  healthGoal: HealthGoal;
  dailyCalorieTarget: number;
  bmi?: number;
  avatar?: string;
  createdAt: string;
}

export interface Ingredient {
  id: number;
  name: string;
  category: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  vitaminA?: number;
  vitaminC?: number;
  calcium?: number;
  iron?: number;
  isAllergen: boolean;
  allergenTags: string[];
  image?: string;
}

export interface RecipeIngredient {
  ingredientId: number;
  ingredientName?: string;
  amount: number;
}

export interface Recipe {
  id: number;
  name: string;
  description: string;
  mealType: MealType;
  ingredients: RecipeIngredient[];
  steps: string[];
  prepTime: number;
  cookTime: number;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  image?: string;
  authorId: number;
  authorName?: string;
  isCustom: boolean;
  auditStatus: AuditStatus;
  auditRemark?: string;
  isRecommended: boolean;
  favoriteCount: number;
  viewCount: number;
  createdAt: string;
  isFavorite?: boolean;
}

export interface DietRecord {
  id: number;
  userId: number;
  mealType: MealType;
  recipeId?: number;
  recipeName?: string;
  ingredientId?: number;
  ingredientName?: string;
  amount: number;
  unit?: 'serving' | 'gram';
  servingAmount?: number;
  weightGram?: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  recordDate: string;
  createdAt: string;
}

export interface Favorite {
  id: number;
  userId: number;
  recipeId: number;
  createdAt: string;
}

export interface NutritionTarget {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface DailyStats {
  date: string;
  target: NutritionTarget;
  actual: NutritionTarget;
  achievementRate: number;
  warnings: {
    type: 'over' | 'under';
    nutrient: string;
    message: string;
  }[];
}

export interface DailyTrendItem {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  count: number;
}

export interface RecommendReason {
  positive: string[];
  avoided: string[];
  goalMatch: string;
}

export interface RecommendedRecipeWithReason {
  recipe: Recipe;
  reason: RecommendReason;
}

export interface DashboardSummary {
  todayRecommend: Recipe[];
  stats: DailyStats;
  lastUpdateTime: string;
}

export interface TrendingRecipe {
  id: number;
  name: string;
  image?: string;
  favoriteCount: number;
  calories: number;
  mealType: MealType;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data?: T;
}
