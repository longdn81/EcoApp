# EcoSave Backend (`/backend`)

Node.js + Express.js + TypeScript + Prisma ORM (SQLite mặc định, sẵn sàng chuyển PostgreSQL) + JWT Auth + Zod validation.

## Khởi chạy nhanh

```bash
cd backend
npm install
npx prisma db push
npm run seed
npm run dev
```

Server mặc định chạy tại `http://localhost:3000` (khớp với `API_BASE_URL` trong Frontend `src/services/api/client.ts`).

## REST API Endpoints
- `GET /api/health` — Kiểm tra trạng thái server
- `POST /api/auth/register` & `POST /api/auth/login` — Đăng ký / Đăng nhập JWT (`demo@ecosave.vn` / `123456`)
- `POST /api/listings` — Đăng tin giải cứu mới (`D01–D10`)
- `GET /api/listings/my` — Danh sách tin đã đăng (`D11`)
- `PATCH /api/listings/:id/status` — Chỉnh sửa / Tạm dừng / Kích hoạt tin (`D12`)
- `POST /api/orders` — Tạo đơn đặt giữ mới có `qrCodeToken` unique (`D15–D18`)
- `GET /api/orders/my` — Danh sách đơn hàng & lịch sử (`D19`, `D24`)
- `PATCH /api/orders/:id/approve` — Duyệt / Từ chối yêu cầu (`D13–D14`)
- `POST /api/orders/verify-qr` — Đối soát mã QR tại `D22` → cập nhật `COMPLETED`, cộng EcoPoints & ghi `ImpactLog` (`E01–E02`)
- `POST /api/orders/:id/review` — Gửi đánh giá 1–5 sao (`D25`)
- `GET /api/impact/summary` — Tổng hợp CO₂e, kg thực phẩm, tiền tiết kiệm & EcoPoints (`E01–E02`)
- `POST /api/rewards/redeem` — Đổi thưởng Voucher & trừ EcoPoints (`E03`)
