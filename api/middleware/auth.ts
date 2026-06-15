import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from '../../shared/types.ts';

export const JWT_SECRET = process.env.JWT_SECRET || 'health-recipe-secret-key-2024';

export interface AuthRequest extends Request {
  userId?: number;
  userRole?: UserRole;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ code: 401, message: '未提供认证令牌' });
    return;
  }
  try {
    const token = authHeader.substring(7);
    const payload = jwt.verify(token, JWT_SECRET) as { id: number; role: UserRole };
    req.userId = payload.id;
    req.userRole = payload.role;
    next();
  } catch {
    res.status(401).json({ code: 401, message: '令牌已过期或无效' });
  }
}

export function roleMiddleware(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.userRole || !allowedRoles.includes(req.userRole)) {
      res.status(403).json({ code: 403, message: '权限不足' });
      return;
    }
    next();
  };
}
