import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ code: 0, message: '健康食谱平台 API 运行正常', time: new Date().toISOString() });
});

import authRoutes from './routes/auth.ts';
import recipeRoutes from './routes/recipes.ts';
import recordRoutes from './routes/records.ts';
import ingredientRoutes from './routes/ingredients.ts';
import auditRoutes from './routes/audit.ts';
import dashboardRoutes from './routes/dashboard.ts';

app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/ingredients', ingredientRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ code: 404, message: '接口不存在' });
});

export default app;
