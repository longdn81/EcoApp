import { Router } from 'express';
import { z } from 'zod';

import { isValidObjectId, prisma } from '../lib/prisma';
import type { AuthenticatedRequest } from '../middleware/auth';

const pantryRouter = Router();

const FOOD_ICON_KEYS = [
  'fish',
  'chicken',
  'meat',
  'egg',
  'vegetable',
  'fruit',
  'milk',
  'bread',
  'drink',
  'spice',
  'other',
] as const;

const createPantryItemSchema = z.object({
  name: z.string().trim().min(1),
  category: z.string().trim().optional().default('Nhập thủ công'),
  icon: z.enum(FOOD_ICON_KEYS).optional().default('other'),
  zone: z.enum(['fridge', 'freezer', 'pantry']).default('fridge'),
  quantity: z.number().positive().default(1),
  unit: z.string().trim().min(1).default('phần'),
  expiryDays: z.number().int().min(0).default(5),
  freshnessPercent: z.number().int().min(0).max(100).default(100),
  iconName: z.string().trim().optional().default('nutrition-outline'),
});

const updatePantryItemSchema = z.object({
  name: z.string().trim().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  icon: z.enum(FOOD_ICON_KEYS).optional(),
  iconName: z.string().trim().min(1).optional(),
  zone: z.enum(['fridge', 'freezer', 'pantry']).optional(),
  quantity: z.number().min(0).optional(),
  unit: z.string().trim().min(1).optional(),
  expiryDays: z.number().int().min(0).optional(),
  freshnessPercent: z.number().int().min(0).max(100).optional(),
});

pantryRouter.get('/', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const items = await prisma.pantryItem.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
  });

  res.json(items);
});

pantryRouter.post('/', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const parsed = createPantryItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const created = await prisma.pantryItem.create({
    data: {
      userId: req.userId,
      ...parsed.data,
    },
  });

  res.status(201).json(created);
});

pantryRouter.patch('/:id', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const id = String(req.params.id);
  if (!isValidObjectId(id)) {
    res.status(400).json({ error: 'ID thực phẩm không hợp lệ (ObjectId)' });
    return;
  }

  const parsed = updatePantryItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.pantryItem.findUnique({ where: { id } });
  if (!existing || existing.userId !== req.userId) {
    res.status(404).json({ error: 'Không tìm thấy thực phẩm' });
    return;
  }

  const updated = await prisma.pantryItem.update({
    where: { id },
    data: parsed.data,
  });

  res.json(updated);
});

pantryRouter.delete('/:id', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const id = String(req.params.id);
  if (!isValidObjectId(id)) {
    res.status(400).json({ error: 'ID thực phẩm không hợp lệ (ObjectId)' });
    return;
  }

  const existing = await prisma.pantryItem.findUnique({ where: { id } });
  if (!existing || existing.userId !== req.userId) {
    res.status(404).json({ error: 'Không tìm thấy thực phẩm' });
    return;
  }

  await prisma.pantryItem.delete({ where: { id } });
  res.json({ deleted: true, id });
});

export { pantryRouter };
