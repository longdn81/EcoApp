import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';

import { isValidObjectId, prisma } from '../lib/prisma';
import type { AuthenticatedRequest } from '../middleware/auth';

const ordersRouter = Router();

const createOrderSchema = z.object({
  listingId: z.string().optional(),
  title: z.string().min(2),
  merchantName: z.string().min(2),
  pickupAddress: z.string().min(2),
  pickupSlot: z.string().min(2),
  quantity: z.number().int().min(1).default(1),
  totalPrice: z.number().int().min(0).default(0),
  paymentMethod: z.enum(['CASH', 'MOMO', 'ZALOPAY', 'ECOPOINTS']).default('MOMO'),
  co2SavedKg: z.number().min(0).default(1.4),
  foodSavedKg: z.number().min(0).default(0.8),
  moneySavedVnd: z.number().int().min(0).default(40000),
});

const approveSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
});

const verifyQrSchema = z.object({
  qrCodeToken: z.string().min(4),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(1).max(500),
});

ordersRouter.post('/', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const rand = crypto.randomInt(1000, 9999);
  const stamp = String(Date.now()).slice(-4);
  const orderCode = `#ECO-${stamp}-${rand}`;
  const qrCodeToken = `ECO-${stamp}-${rand}`;

  const listingId =
    parsed.data.listingId && isValidObjectId(parsed.data.listingId)
      ? parsed.data.listingId
      : undefined;

  const isPointsPayment = parsed.data.paymentMethod === 'ECOPOINTS';
  const pointsRequired = isPointsPayment
    ? Math.max(0, Math.round(parsed.data.totalPrice / 50))
    : 0;

  if (isPointsPayment && pointsRequired > 0) {
    const buyer = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!buyer || buyer.ecoPoints < pointsRequired) {
      res.status(400).json({
        error: 'Số dư EcoPoints không đủ để thanh toán đơn hàng này',
      });
      return;
    }

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          buyerId: req.userId!,
          listingId,
          orderCode,
          qrCodeToken,
          title: parsed.data.title,
          merchantName: parsed.data.merchantName,
          pickupAddress: parsed.data.pickupAddress,
          pickupSlot: parsed.data.pickupSlot,
          quantity: parsed.data.quantity,
          totalPrice: parsed.data.totalPrice,
          paymentMethod: parsed.data.paymentMethod,
          ecoPointsSpent: pointsRequired,
          status: 'CONFIRMED',
          co2SavedKg: parsed.data.co2SavedKg,
          foodSavedKg: parsed.data.foodSavedKg,
          moneySavedVnd: parsed.data.moneySavedVnd,
        },
      });

      await tx.user.update({
        where: { id: req.userId! },
        data: { ecoPoints: { decrement: pointsRequired } },
      });

      await tx.impactLog.create({
        data: {
          userId: req.userId!,
          orderId: created.id,
          co2SavedKg: 0,
          foodSavedKg: 0,
          moneySaved: 0,
          ecoPointsDelta: -pointsRequired,
          note: `Thanh toán đơn ${orderCode} bằng EcoPoints`,
        },
      });

      return created;
    });

    res.status(201).json(order);
    return;
  }

  const order = await prisma.order.create({
    data: {
      buyerId: req.userId,
      listingId,
      orderCode,
      qrCodeToken,
      title: parsed.data.title,
      merchantName: parsed.data.merchantName,
      pickupAddress: parsed.data.pickupAddress,
      pickupSlot: parsed.data.pickupSlot,
      quantity: parsed.data.quantity,
      totalPrice: parsed.data.totalPrice,
      paymentMethod: parsed.data.paymentMethod,
      ecoPointsSpent: 0,
      status: 'CONFIRMED',
      co2SavedKg: parsed.data.co2SavedKg,
      foodSavedKg: parsed.data.foodSavedKg,
      moneySavedVnd: parsed.data.moneySavedVnd,
    },
  });

  res.status(201).json(order);
});

ordersRouter.get('/my', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const orders = await prisma.order.findMany({
    where: { buyerId: req.userId },
    include: { review: true },
    orderBy: { createdAt: 'desc' },
  });

  res.json(orders);
});

ordersRouter.patch('/:id/approve', async (req, res) => {
  const id = String(req.params.id);
  if (!isValidObjectId(id)) {
    res.status(400).json({ error: 'ID đơn hàng không hợp lệ (ObjectId)' });
    return;
  }
  const parsed = approveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const existing = await prisma.order.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
    return;
  }

  const nextStatus =
    parsed.data.decision === 'APPROVED' ? 'CONFIRMED' : 'CANCELLED';

  if (
    nextStatus === 'CANCELLED' &&
    existing.status !== 'CANCELLED' &&
    existing.ecoPointsSpent > 0
  ) {
    const updated = await prisma.$transaction(async (tx) => {
      const cancelledOrder = await tx.order.update({
        where: { id },
        data: { status: 'CANCELLED' },
      });

      await tx.user.update({
        where: { id: existing.buyerId },
        data: { ecoPoints: { increment: existing.ecoPointsSpent } },
      });

      await tx.impactLog.create({
        data: {
          userId: existing.buyerId,
          orderId: existing.id,
          co2SavedKg: 0,
          foodSavedKg: 0,
          moneySaved: 0,
          ecoPointsDelta: existing.ecoPointsSpent,
          note: `Hoàn EcoPoints do hủy đơn ${existing.orderCode}`,
        },
      });

      return cancelledOrder;
    });

    res.json(updated);
    return;
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { status: nextStatus },
  });

  res.json(updated);
});

ordersRouter.post('/verify-qr', async (req, res) => {
  const parsed = verifyQrSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const order = await prisma.order.findUnique({
    where: { qrCodeToken: parsed.data.qrCodeToken.trim().toUpperCase() },
  });
  if (!order) {
    res.status(404).json({ error: 'Mã QR không tồn tại hoặc không hợp lệ' });
    return;
  }

  if (order.status === 'CANCELLED') {
    res.status(400).json({ error: 'Đơn hàng đã bị hủy, không thể xác thực QR' });
    return;
  }

  if (order.status === 'COMPLETED') {
    res.json({ order, ecoPointsAwarded: 0, sellerPointsAwarded: 0, alreadyCompleted: true });
    return;
  }

  const buyerPointsAwarded = 25;
  const sellerBonusPoints = 15;
  const linkedListing = order.listingId
    ? await prisma.foodListing.findUnique({ where: { id: order.listingId } })
    : null;
  const rewardSellerId =
    linkedListing && linkedListing.sellerId !== order.buyerId
      ? linkedListing.sellerId
      : null;

  const result = await prisma.$transaction(async (tx) => {
    const completedOrder = await tx.order.update({
      where: { id: order.id },
      data: { status: 'COMPLETED' },
    });

    const updatedUser = await tx.user.update({
      where: { id: order.buyerId },
      data: { ecoPoints: { increment: buyerPointsAwarded } },
    });

    const impactLog = await tx.impactLog.create({
      data: {
        userId: order.buyerId,
        orderId: order.id,
        co2SavedKg: order.co2SavedKg,
        foodSavedKg: order.foodSavedKg,
        moneySaved: order.moneySavedVnd,
        ecoPointsDelta: buyerPointsAwarded,
        note: `Hoàn tất nhận đơn ${order.orderCode}`,
      },
    });

    if (rewardSellerId) {
      await tx.user.update({
        where: { id: rewardSellerId },
        data: { ecoPoints: { increment: sellerBonusPoints } },
      });

      await tx.impactLog.create({
        data: {
          userId: rewardSellerId,
          orderId: order.id,
          co2SavedKg: 0,
          foodSavedKg: 0,
          moneySaved: 0,
          ecoPointsDelta: sellerBonusPoints,
          note: `Hoàn tất giao đơn ${order.orderCode}`,
        },
      });
    }

    return { completedOrder, updatedUser, impactLog };
  });

  res.json({
    order: result.completedOrder,
    ecoPointsAwarded: buyerPointsAwarded,
    sellerPointsAwarded: rewardSellerId ? sellerBonusPoints : 0,
    ecoPointsTotal: result.updatedUser.ecoPoints,
    impactLog: result.impactLog,
  });
});

ordersRouter.post('/:id/review', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }
  const orderId = String(req.params.id);
  if (!isValidObjectId(orderId)) {
    res.status(400).json({ error: 'ID đơn hàng không hợp lệ (ObjectId)' });
    return;
  }
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    res.status(404).json({ error: 'Không tìm thấy đơn hàng để đánh giá' });
    return;
  }

  const review = await prisma.review.upsert({
    where: { orderId },
    update: {
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    },
    create: {
      orderId,
      userId: req.userId,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    },
  });

  res.status(201).json(review);
});

export { ordersRouter };
