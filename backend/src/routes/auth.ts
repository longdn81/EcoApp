import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../lib/prisma';
import {
  resolveUserMiddleware,
  signToken,
  type AuthenticatedRequest,
} from '../middleware/auth';

const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  phone: z.string().trim().max(24).optional().default(''),
  address: z.string().trim().optional().default(''),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(80).optional(),
  phone: z.string().trim().max(24).optional(),
  address: z.string().trim().max(200).optional(),
  avatar: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^https?:\/\//i.test(v),
      'URL ảnh đại diện không hợp lệ'
    )
    .optional(),
});

function formatPublicUser(user: {
  id: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  avatar: string;
  role: string;
  ecoPoints: number;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    address: user.address,
    avatar: user.avatar,
    role: user.role,
    ecoPoints: user.ecoPoints,
  };
}

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existing) {
    res.status(409).json({ error: 'Email đã được đăng ký' });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      passwordHash,
      name: parsed.data.name,
      phone: parsed.data.phone,
      address: parsed.data.address,
    },
  });

  res.status(201).json({
    token: signToken(user.id),
    user: formatPublicUser(user),
  });
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (!user) {
    res.status(401).json({ error: 'Sai email hoặc mật khẩu' });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Sai email hoặc mật khẩu' });
    return;
  }

  res.json({
    token: signToken(user.id),
    user: formatPublicUser(user),
  });
});

authRouter.get(
  '/me',
  resolveUserMiddleware,
  async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({ error: 'Chưa xác thực người dùng' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
    });
    if (!user) {
      res.status(404).json({ error: 'Không tìm thấy người dùng' });
      return;
    }

    res.json({ user: formatPublicUser(user) });
  }
);

authRouter.patch(
  '/profile',
  resolveUserMiddleware,
  async (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({ error: 'Chưa xác thực người dùng' });
      return;
    }

    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: req.userId },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
        ...(parsed.data.address !== undefined
          ? { address: parsed.data.address }
          : {}),
        ...(parsed.data.avatar !== undefined ? { avatar: parsed.data.avatar } : {}),
      },
    });

    res.json({ user: formatPublicUser(updated) });
  }
);

export { authRouter };
