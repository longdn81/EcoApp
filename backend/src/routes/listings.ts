import { Router } from 'express';
import { z } from 'zod';

import { isValidObjectId, prisma } from '../lib/prisma';
import type { AuthenticatedRequest } from '../middleware/auth';

const listingsRouter = Router();

const createListingSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(2),
  shareType: z.enum(['free', 'discount', 'surprise_bag']).default('discount'),
  imageUrl: z.string().url().optional().default('https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1100&q=80'),
  quantity: z.number().int().min(1),
  originalPrice: z.number().int().min(0),
  rescuePrice: z.number().int().min(0),
  pickupSlot: z.string().min(2),
  pickupAddress: z.string().min(2),
  pickupNotes: z.string().optional().default(''),
});

const updateStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'PAUSED', 'PENDING_APPROVAL', 'SOLD_OUT']).optional(),
  title: z.string().min(2).optional(),
  imageUrl: z.string().url().optional(),
  quantity: z.number().int().min(0).optional(),
  rescuePrice: z.number().int().min(0).optional(),
  pickupSlot: z.string().min(2).optional(),
});

listingsRouter.post('/', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }
  const parsed = createListingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const created = await prisma.foodListing.create({
    data: {
      sellerId: req.userId,
      ...parsed.data,
      remainingQuantity: parsed.data.quantity,
      status: 'ACTIVE',
    },
  });

  res.status(201).json(created);
});

listingsRouter.get('/my', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const listings = await prisma.foodListing.findMany({
    where: { sellerId: req.userId },
    orderBy: { createdAt: 'desc' },
  });

  res.json(listings);
});

listingsRouter.patch('/:id/status', async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id);
  if (!isValidObjectId(id)) {
    res.status(400).json({ error: 'ID tin đăng không hợp lệ (ObjectId)' });
    return;
  }
  const parsed = updateStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.foodListing.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Không tìm thấy tin đăng' });
    return;
  }

  const updated = await prisma.foodListing.update({
    where: { id },
    data: {
      ...parsed.data,
      remainingQuantity:
        parsed.data.quantity !== undefined
          ? parsed.data.quantity
          : existing.remainingQuantity,
    },
  });

  res.json(updated);
});

export { listingsRouter };
