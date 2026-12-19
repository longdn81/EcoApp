import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('123456', 10);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@ecosave.vn' },
    update: {},
    create: {
      email: 'demo@ecosave.vn',
      passwordHash,
      name: 'Nguyễn Minh Anh',
      role: 'MERCHANT',
      ecoPoints: 1250,
    },
  });

  const existingListings = await prisma.foodListing.count();
  let mainListingId: string | undefined;

  if (existingListings === 0) {
    const l1 = await prisma.foodListing.create({
      data: {
        sellerId: demoUser.id,
        title: 'Hộp Bánh Ngọt Artisan Cứu Trợ (3-4 món)',
        description: 'Croissant và bánh mì nguyên cám nướng trong ngày tại Thảo Điền.',
        shareType: 'discount',
        imageUrl:
          'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1100&q=80',
        quantity: 6,
        remainingQuantity: 3,
        originalPrice: 85000,
        rescuePrice: 24000,
        pickupSlot: '18:00 – 19:30',
        pickupAddress: '48 Thảo Điền, P. Thảo Điền, TP. Thủ Đức',
        pickupNotes: 'Xuất trình mã QR tại quầy nhận nhanh EcoSave.',
        status: 'ACTIVE',
        co2PerPortionKg: 1.4,
      },
    });
    mainListingId = l1.id;

    await prisma.foodListing.create({
      data: {
        sellerId: demoUser.id,
        title: 'Giỏ Rau Củ Đà Lạt Chia Sẻ 0đ',
        description: 'Cải bó xôi, cà chua bi nhà trồng gửi xuống dư, còn rất tươi.',
        shareType: 'free',
        imageUrl:
          'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=80',
        quantity: 3,
        remainingQuantity: 1,
        originalPrice: 50000,
        rescuePrice: 0,
        pickupSlot: '16:30 – 18:30',
        pickupAddress: 'Sảnh B Masteri Thảo Điền, TP. Thủ Đức',
        pickupNotes: 'Nhắn trước 5 phút khi tới sảnh B.',
        status: 'ACTIVE',
        co2PerPortionKg: 1.2,
      },
    });
  }

  await prisma.order.upsert({
    where: { qrCodeToken: 'ECO-8892-9472' },
    update: {},
    create: {
      orderCode: '#ECO-8892-ORD',
      buyerId: demoUser.id,
      listingId: mainListingId,
      title: 'Hộp Bánh Ngọt Artisan Cứu Trợ',
      merchantName: 'Maison Artisan Bakery',
      pickupAddress: '48 Thảo Điền, P. Thảo Điền, TP. Thủ Đức',
      pickupSlot: '18:00 – 18:30 Hôm nay',
      quantity: 1,
      totalPrice: 24000,
      paymentMethod: 'MOMO',
      qrCodeToken: 'ECO-8892-9472',
      status: 'CONFIRMED',
      co2SavedKg: 1.4,
      foodSavedKg: 0.8,
      moneySavedVnd: 61000,
    },
  });

  await prisma.order.upsert({
    where: { qrCodeToken: 'ECO-8893-1024' },
    update: {},
    create: {
      orderCode: '#ECO-8893-ORD',
      buyerId: demoUser.id,
      title: 'Giỏ Rau Củ Hữu Cơ Vườn Nhà 0đ',
      merchantName: 'Chị Mai Lan',
      pickupAddress: 'Sảnh B Masteri, P. Thảo Điền, TP. Thủ Đức',
      pickupSlot: '17:00 – 17:30 Hôm nay',
      quantity: 1,
      totalPrice: 0,
      paymentMethod: 'CASH',
      qrCodeToken: 'ECO-8893-1024',
      status: 'PENDING',
      co2SavedKg: 1.2,
      foodSavedKg: 1.0,
      moneySavedVnd: 60000,
    },
  });

  const existingLogs = await prisma.impactLog.count();
  if (existingLogs === 0) {
    await prisma.impactLog.create({
      data: {
        userId: demoUser.id,
        co2SavedKg: 42.8,
        foodSavedKg: 24.5,
        moneySaved: 850000,
        ecoPointsDelta: 1250,
        note: 'Tích lũy hành trình giải cứu 38 bữa ăn EcoSave',
      },
    });
  }

  const vouchers = [
    {
      title: 'Giảm 20.000đ Hóa Đơn F&B Xanh',
      partner: 'Maison Artisan Bakery',
      category: 'Ẩm thực xanh',
      pointsCost: 200,
      remainingCount: 42,
      description: 'Áp dụng cho mọi hóa đơn mang ly/túi cá nhân tại chi nhánh Thảo Điền.',
      voucherCode: 'ECO-MAISON-20K',
      expiryDate: '31/12/2026',
    },
    {
      title: 'Túi Vải Canvas EcoSave Limited',
      partner: 'EcoSave Official',
      category: 'Quà tặng',
      pointsCost: 450,
      remainingCount: 18,
      description: 'Túi vải cotton tái chế chịu lực 10kg dùng khi đi nhận đồ giải cứu.',
      voucherCode: 'ECO-TOTE-2026',
      expiryDate: '31/12/2026',
    },
    {
      title: 'Quyên Góp 1 Bữa Ăn Cộng Đồng',
      partner: 'Quỹ Bữa Cơm Xanh',
      category: 'Cộng đồng',
      pointsCost: 300,
      remainingCount: 99,
      description: 'EcoSave thay bạn trao gửi 1 suất cơm dinh dưỡng tới người cần.',
      voucherCode: 'ECO-SHARE-MEAL',
      expiryDate: '31/12/2026',
    },
  ];

  for (const v of vouchers) {
    await prisma.rewardVoucher.upsert({
      where: { voucherCode: v.voucherCode },
      update: {},
      create: v,
    });
  }

  console.log('Seeded EcoSave MongoDB Atlas database successfully.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
