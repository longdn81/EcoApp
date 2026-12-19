import { Router } from 'express';
import { z } from 'zod';

import { isValidObjectId, prisma } from '../lib/prisma';
import type { AuthenticatedRequest } from '../middleware/auth';

const impactRouter = Router();
const rewardsRouter = Router();

const redeemSchema = z.object({
  rewardId: z.string().min(1),
});

impactRouter.get('/summary', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const [user, logs, completedOrdersCount, rewards] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.userId } }),
    prisma.impactLog.findMany({ where: { userId: req.userId } }),
    prisma.order.count({
      where: { buyerId: req.userId, status: 'COMPLETED' },
    }),
    prisma.rewardVoucher.findMany({ orderBy: { pointsCost: 'asc' } }),
  ]);

  const co2SavedKg = Number(
    logs.reduce((acc, item) => acc + item.co2SavedKg, 0).toFixed(1)
  );
  const foodSavedKg = Number(
    logs.reduce((acc, item) => acc + item.foodSavedKg, 0).toFixed(1)
  );
  const moneySavedVnd = logs.reduce((acc, item) => acc + item.moneySaved, 0);

  res.json({
    impact: {
      mealsRescued: 38 + completedOrdersCount,
      foodSavedKg,
      co2SavedKg,
      moneySavedVnd,
      treesEquivalent: Math.max(1, Math.floor(co2SavedKg / 14)),
      ecoPoints: user?.ecoPoints ?? 0,
      level: 3,
      levelTitle: 'Hiệp Sĩ Xanh Cấp 3',
      nextLevelPoints: 2000,
    },
    rewards,
  });
});

rewardsRouter.post('/redeem', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const parsed = redeemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  if (!isValidObjectId(parsed.data.rewardId)) {
    res.status(400).json({ error: 'ID phần quà không hợp lệ (ObjectId)' });
    return;
  }

  const [user, reward] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.userId } }),
    prisma.rewardVoucher.findUnique({ where: { id: parsed.data.rewardId } }),
  ]);

  if (!user || !reward) {
    res.status(404).json({ error: 'Không tìm thấy người dùng hoặc phần quà' });
    return;
  }

  if (reward.remainingCount <= 0) {
    res.status(400).json({ error: 'Phần quà đã hết lượt đổi' });
    return;
  }

  if (user.ecoPoints < reward.pointsCost) {
    res.status(400).json({ error: 'Số dư EcoPoints không đủ' });
    return;
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: user.id },
      data: { ecoPoints: { decrement: reward.pointsCost } },
    });

    const updatedReward = await tx.rewardVoucher.update({
      where: { id: reward.id },
      data: {
        remainingCount: { decrement: 1 },
        redeemed: true,
        redeemedByUserId: user.id,
        redeemedAt: new Date(),
      },
    });

    await tx.impactLog.create({
      data: {
        userId: user.id,
        co2SavedKg: 0,
        foodSavedKg: 0,
        moneySaved: 0,
        ecoPointsDelta: -reward.pointsCost,
        note: `Đổi voucher ${reward.title}`,
      },
    });

    return { updatedUser, updatedReward };
  });

  res.json({
    reward: result.updatedReward,
    ecoPoints: result.updatedUser.ecoPoints,
  });
});

export { impactRouter, rewardsRouter };
