import { Router } from 'express';
import { z } from 'zod';

import { isValidObjectId, prisma } from '../lib/prisma';
import type { AuthenticatedRequest } from '../middleware/auth';

const impactRouter = Router();
const rewardsRouter = Router();

const redeemSchema = z.object({
  rewardId: z.string().min(1),
});

function computeMemberTier(ecoPoints: number) {
  if (ecoPoints < 500) {
    return { level: 1, levelTitle: 'Hạt Mầm Xanh', nextLevelPoints: 500 };
  }
  if (ecoPoints < 1500) {
    return { level: 2, levelTitle: 'Xanh Bạc', nextLevelPoints: 1500 };
  }
  if (ecoPoints < 3000) {
    return { level: 3, levelTitle: 'Xanh Vàng', nextLevelPoints: 3000 };
  }
  return { level: 4, levelTitle: 'Tiên Phong Xanh', nextLevelPoints: 5000 };
}

function formatViDateLabel(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

impactRouter.get('/summary', async (req: AuthenticatedRequest, res) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const [user, logs, completedOrdersCount, rewards] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.userId } }),
    prisma.impactLog.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
    }),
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
  const ecoPoints = user?.ecoPoints ?? 0;
  const tier = computeMemberTier(ecoPoints);

  const pointHistory = logs
    .filter((item) => item.ecoPointsDelta !== 0)
    .slice(0, 30)
    .map((item) => ({
      id: item.id,
      title: item.note || 'Giao dịch EcoPoints',
      pointsDelta: item.ecoPointsDelta,
      createdAt: item.createdAt.toISOString(),
      dateLabel: formatViDateLabel(item.createdAt),
    }));

  res.json({
    impact: {
      mealsRescued: completedOrdersCount,
      foodSavedKg,
      co2SavedKg,
      moneySavedVnd,
      treesEquivalent: Math.max(0, Math.floor(co2SavedKg / 14)),
      ecoPoints,
      level: tier.level,
      levelTitle: tier.levelTitle,
      nextLevelPoints: tier.nextLevelPoints,
    },
    rewards,
    pointHistory,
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
