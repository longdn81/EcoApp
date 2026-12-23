import { Router } from 'express';
import { z } from 'zod';

import { haversineKm } from '../lib/geo';
import { isValidObjectId, prisma } from '../lib/prisma';
import type { AuthenticatedRequest } from '../middleware/auth';

const listingsRouter = Router();

const DEFAULT_LAT = 16.0055;
const DEFAULT_LNG = 108.2625;

const createListingSchema = z.object({
  merchantName: z.string().trim().min(1).optional().default('EcoSave Partner'),
  title: z.string().min(2),
  description: z.string().min(2),
  category: z.string().trim().optional().default('Bánh mì'),
  icon: z.string().trim().optional().default('other'),
  pantryItemId: z.string().trim().optional(),
  shareType: z.enum(['free', 'discount', 'surprise_bag']).default('discount'),
  imageUrl: z.string().url().optional().default('https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1100&q=80'),
  quantity: z.number().int().min(1),
  originalPrice: z.number().int().min(0),
  rescuePrice: z.number().int().min(0),
  pickupSlot: z.string().min(2),
  pickupAddress: z.string().min(2),
  address: z.string().trim().optional(),
  pickupNotes: z.string().optional().default(''),
  latitude: z.number().min(-90).max(90).optional().default(DEFAULT_LAT),
  longitude: z.number().min(-180).max(180).optional().default(DEFAULT_LNG),
});

const updateStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'PAUSED', 'PENDING_APPROVAL', 'SOLD_OUT']).optional(),
  title: z.string().min(2).optional(),
  imageUrl: z.string().url().optional(),
  quantity: z.number().int().min(0).optional(),
  rescuePrice: z.number().int().min(0).optional(),
  pickupSlot: z.string().min(2).optional(),
});

listingsRouter.get('/', async (req, res) => {
  const latRaw = req.query.lat;
  const lngRaw = req.query.lng;
  const radiusRaw = req.query.radiusKm;

  const lat = typeof latRaw === 'string' ? Number(latRaw) : NaN;
  const lng = typeof lngRaw === 'string' ? Number(lngRaw) : NaN;
  const parsedRadius = typeof radiusRaw === 'string' ? Number(radiusRaw) : 5;
  const radiusKm = Number.isFinite(parsedRadius) && parsedRadius > 0 ? parsedRadius : 5;
  const hasOrigin = Number.isFinite(lat) && Number.isFinite(lng);

  const rows = await prisma.foodListing.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { createdAt: 'desc' },
  });

  if (!hasOrigin) {
    res.json(
      rows.map((item) => ({
        ...item,
        address: item.address || item.pickupAddress,
        distanceKm: 0,
        distanceMeters: 0,
      }))
    );
    return;
  }

  const withDistance = rows
    .map((item) => {
      const dKm = Number(haversineKm(lat, lng, item.latitude, item.longitude).toFixed(2));
      return {
        ...item,
        address: item.address || item.pickupAddress,
        distanceKm: dKm,
        distanceMeters: Math.round(dKm * 1000),
      };
    })
    .filter((item) => item.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  res.json(withDistance);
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

  const { address, pantryItemId, ...rest } = parsed.data;
  const pointsAwarded = rest.shareType === 'free' ? 10 : 5;

  const { created, updatedUser } = await prisma.$transaction(async (tx) => {
    const listing = await tx.foodListing.create({
      data: {
        sellerId: req.userId!,
        ...rest,
        address: address && address.length > 0 ? address : rest.pickupAddress,
        remainingQuantity: rest.quantity,
        status: 'ACTIVE',
      },
    });

    const user = await tx.user.update({
      where: { id: req.userId! },
      data: { ecoPoints: { increment: pointsAwarded } },
    });

    await tx.impactLog.create({
      data: {
        userId: req.userId!,
        co2SavedKg: 0,
        foodSavedKg: 0,
        moneySaved: 0,
        ecoPointsDelta: pointsAwarded,
        note: `Đăng tin giải cứu: ${rest.title}`,
      },
    });

    return { created: listing, updatedUser: user };
  });

  if (pantryItemId && isValidObjectId(pantryItemId)) {
    try {
      const pantryItem = await prisma.pantryItem.findUnique({
        where: { id: pantryItemId },
      });
      if (pantryItem && pantryItem.userId === req.userId) {
        const nextQty = Number((pantryItem.quantity - rest.quantity).toFixed(2));
        if (nextQty <= 0) {
          await prisma.pantryItem.delete({ where: { id: pantryItem.id } });
        } else {
          await prisma.pantryItem.update({
            where: { id: pantryItem.id },
            data: { quantity: nextQty },
          });
        }
      }
    } catch (error) {
      console.warn(
        '[listings.create] pantry sync skipped:',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  res.status(201).json({
    ...created,
    ecoPointsAwarded: pointsAwarded,
    ecoPointsTotal: updatedUser.ecoPoints,
  });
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
