import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

import { prisma } from '../lib/prisma';

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

const JWT_SECRET = process.env.JWT_SECRET ?? 'ecosave-dev-secret-key';

export function signToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

export async function resolveUserMiddleware(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const payload = jwt.verify(token, JWT_SECRET) as { userId?: string };
      if (payload.userId) {
        req.userId = payload.userId;
        next();
        return;
      }
    } catch {
      // Fallback to demo user below in dev mode
    }
  }

  // Dev fallback to seeded demo user so local mobile app works without manual login
  const demoUser = await prisma.user.findUnique({
    where: { email: 'demo@ecosave.vn' },
  });
  if (demoUser) {
    req.userId = demoUser.id;
  }
  next();
}
