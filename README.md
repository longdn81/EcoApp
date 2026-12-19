# EcoSave — Ứng Dụng Quản Trị Tủ Lạnh Thông Minh & Giải Cứu Thực Phẩm

![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_Prisma_6-47A248?logo=mongodb&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Media-Cloudinary-3448C5?logo=cloudinary&logoColor=white)

> **EcoSave** là nền tảng mobile (ưu tiên Android) giúp hộ gia đình theo dõi hạn sử dụng thực phẩm trong tủ lạnh, kết nối người tiêu dùng với cửa hàng F&B và cộng đồng để giải cứu thực phẩm dư thừa cuối ngày bằng mã QR, giảm thiểu lãng phí và lượng phát thải CO₂e.

---

## 1. Giới thiệu dự án

Mỗi ngày, hàng tấn thực phẩm còn tươi ngon bị bỏ phí ở cả hai đầu: **tủ lạnh hộ gia đình** (quên hạn dùng) và **cửa hàng / tiệm bánh / bếp cộng đồng** (hàng tồn cuối buổi).

**EcoSave** giải quyết bài toán này qua một vòng khép kín:
- **Người dùng hộ gia đình:** Quản lý kho thực phẩm theo ngăn nhiệt độ, nhận cảnh báo SOS trước khi hết hạn, gợi ý công thức nấu ăn giải cứu nguyên liệu và mua **Túi Mù / món giảm 50%–70%** hoặc nhận **đồ 0đ** ngay quanh khu vực sống.
- **Đối tác cửa hàng (Merchant) & người chia sẻ:** Đăng bán thanh lý cuối ngày hoặc cho tặng cộng đồng chỉ trong vài bước, quản lý yêu cầu nhận, quét mã QR đối soát giao món và theo dõi doanh thu giải cứu.
- **Tác động xã hội & môi trường:** Mọi giao dịch QR hoàn tất đều tự động cộng điểm **EcoPoints** và quy đổi ra kg thực phẩm cứu được, lượng khí thải CO₂e giảm thiểu và số cây xanh tương đương.

---

## 2. Chức năng chính của ứng dụng

EcoSave được triển khai thực tế theo **5 phân hệ (Module A – E)**:

| Phân hệ | Mã màn hình | Chức năng đã triển khai |
| :--- | :--- | :--- |
| **Module A — Xác thực & Khởi tạo** | `A01–A15` | Splash/Welcome, Onboarding giới thiệu, Đăng nhập / Đăng ký (JWT + form validation), Quên mật khẩu, Khảo sát thói quen tiêu dùng ban đầu. |
| **Module B — Tủ lạnh Thông minh & AI Scanner** | `B01–B25` | Dashboard tủ lạnh 3 ngăn (**Ngăn mát 4°C**, **Ngăn đông -18°C**, **Tủ đồ khô 24°C**); thanh đo độ tươi (**Freshness Gauge**); thẻ cảnh báo **SOS** món sắp hết hạn; khung quét 3 chế độ (**Camera AI / Mã vạch / Hóa đơn OCR**); duyệt nhập kho hàng loạt (`usePantryStore`); form nhập thủ công; lịch hạn dùng & Zero-Waste; gợi ý công thức nấu ăn kèm **Timer đếm ngược rảnh tay** & tự trừ kho. |
| **Module C — Sàn Giải cứu & Khám phá** | `C01–C25` | Feed khám phá ưu đãi cuối ngày (50%–70%), chia sẻ cộng đồng **0đ**, săn **Túi Mù (Surprise Bags)** có thanh tiến độ giải cứu, gợi ý cá nhân hóa AI; chuyển đổi **Bản đồ Radar & Danh sách** giữ nguyên bộ lọc; tìm kiếm từ khóa nổi bật & lịch sử; **Bộ lọc thông minh** (bán kính `0.5km–10km`, chế độ ăn Chay / Thuần chay / Halal / Không Gluten / Không Lactose, sắp xếp, lọc còn suất); xin quyền vị trí qua `expo-location` + fallback nhập địa chỉ; trạng thái rỗng (`C23`) nới bán kính; **Wishlist** (`C19`), **Đã xem gần đây** (`C20`), trung tâm thông báo (`C25`); chi tiết món & cho tặng (`C12`/`C17`), thư viện ảnh (`C15`), chọn khung giờ (`C16`), địa điểm lấy hàng (`C18`), hồ sơ cửa hàng & đánh giá (`C13`/`C14`). |
| **Module D — Đăng tin, Đặt giữ, Thanh toán & QR** | `D01–D25` | **Nhánh Người chia sẻ (Tab 3):** Wizard tạo tin **10 bước** (`D01–D10`) validate bằng **React Hook Form + Zod**, giữ state Zustand, tải ảnh thật lên **Cloudinary** (`expo-image-picker` + ảnh mẫu fallback); quản lý tin đăng & sửa/tạm dừng (`D11–D12`); duyệt / từ chối yêu cầu nhận (`D13–D14`). <br> **Nhánh Người nhận (Tab 4):** Đặt giữ nối trực tiếp từ `C12`/`C17` (`D15–D18`) kèm chọn thanh toán (**Ví MoMo / Tiền mặt / ZaloPay / EcoPoints**) và **đồng hồ đếm ngược giữ chỗ chạy thật**; chi tiết đơn (`D19`), **mã QR nhận món** có tự làm mới (`D20`), **bản đồ dẫn đường an toàn trên Android** (`D21`), màn **Quét QR phía người bán** có mô phỏng 1 chạm trên Emulator (`D22–D23`), lịch sử đơn (`D24`) và **đánh giá 1–5 sao** (`D25`). |
| **Module E — Tác động xanh, Điểm thưởng & Merchant Mode** | `E01–E05` | Tổng quan tác động (**kg thực phẩm**, **kg CO₂e**, **VNĐ tiết kiệm**, **cây xanh tương đương**, nút khoe tác động); **EcoPoints & Huy hiệu** (thanh tiến độ lên cấp, lịch sử cộng/trừ điểm); **Đổi thưởng Voucher** (trừ điểm thật & lưu mã vào *Voucher của tôi*); **Merchant Mode** (bật/tắt mở cửa, bật/tắt **Túi Mù**, doanh thu tuần, đơn chờ duyệt); Hồ sơ & Cài đặt (upload **avatar Cloudinary**, nhắc nhở HSD lúc **08:00**, cảnh báo Flash Sale, khóa sinh trắc học). |

### Định hướng mở rộng (Roadmap)
- Tích hợp camera quét Barcode / QR / AI Vision / OCR hóa đơn thật trên thiết bị vật lý (hiện hỗ trợ khung UI và nút mô phỏng để chạy mượt trên Android Emulator).
- Push notification nền (Expo Notifications) cho cảnh báo hạn dùng 08:00 và Flash Sale theo khu vực.
- Thanh toán trực tuyến thật qua cổng MoMo / ZaloPay sandbox và Google Maps SDK native khi bổ sung API key.

---

## 3. Công nghệ sử dụng (Tech Stack)

### Mobile App (Frontend — Android First)
| Công nghệ | Vai trò |
| :--- | :--- |
| **React Native `0.88` + Expo SDK `58`** | Nền tảng phát triển mobile đa nền tảng |
| **Expo Router (`src/app/`)** | Điều hướng file-based (Tabs, Stack, dynamic routes) |
| **TypeScript (Strict)** | Kiểm soát kiểu chặt chẽ (0 `any`) |
| **Tamagui + StyleSheet** | Hệ thống UI & tokens (`#10b981`, `#f9f9ff`, `#ffffff`, `#111827`, `#6b7280`) |
| **React Native Paper** | Hỗ trợ theme & thành phần Material Design 3 |
| **Zustand `v5`** | Quản trị state toàn cục (Pantry, Marketplace, Orders/Impact) |
| **TanStack Query `v5`** | Fetch/cache dữ liệu API kết hợp fallback Mock Data |
| **React Hook Form + Zod** | Quản lý form & validate từng bước đăng tin (`D01–D10`) |
| **expo-location & expo-image-picker** | Định vị khu vực giải cứu & chọn/chụp ảnh tải lên Cloudinary |

### Backend (`/backend`)
| Công nghệ | Vai trò |
| :--- | :--- |
| **Node.js + Express.js `v4`** | REST API server |
| **TypeScript `v5` + `tsx`** | Biên dịch type-safe & hot reload khi phát triển |
| **Prisma ORM `v6` + MongoDB Atlas** | Kết nối database `ecoapp` (ObjectId, unique indexes, transactions) |
| **JWT (`jsonwebtoken`) + `bcryptjs`** | Xác thực người dùng & mã hóa mật khẩu |
| **Zod `v3`** | Validate payload đầu vào cho toàn bộ REST API |
| **Cloudinary + Multer** | Upload ảnh trực tiếp từ bộ nhớ (giới hạn 5MB, JPEG/PNG/WEBP) |

---

## 4. Cấu trúc dự án

```text
eco app/
├── assets/                     # Hình ảnh tĩnh, icons & tài nguyên app
├── src/
│   ├── app/                    # File-based routing (Expo Router)
│   │   ├── _layout.tsx         # Root layout (QueryClientProvider + TamaguiProvider)
│   │   ├── (auth)/             # Module A: Welcome, Onboarding, Login, Register, Survey
│   │   ├── (tabs)/             # 5 Tabs chính:
│   │   │   ├── index.tsx       #   Tab 1: Tủ lạnh (B01–B06)
│   │   │   ├── explore.tsx     #   Tab 2: Khám phá & Radar Map (C01–C03, C22, C24)
│   │   │   ├── post.tsx        #   Tab 3: Đăng tin giải cứu 10 bước (D01–D10)
│   │   │   ├── orders.tsx      #   Tab 4: Đơn hàng & Lịch sử (D24)
│   │   │   └── profile.tsx     #   Tab 5: Tác động, Điểm, Quà, Merchant, Cài đặt (E01–E05)
│   │   ├── pantry/             # Route chi tiết Module B (scan, review, item/[id], expiry, recipes, cook)
│   │   ├── explore/            # Route chi tiết Module C (search, [id], segment/[type], merchant/[id], notifications)
│   │   ├── post/               # Quản lý tin & duyệt yêu cầu (my-listings, requests)
│   │   └── orders/             # Đặt giữ, QR, chỉ đường & quét QR (reserve, [id], qr/[id], directions/[id], scan-qr)
│   ├── core/theme/             # Design tokens (colors, spacing, radius, typography)
│   ├── models/                 # Models & Mock Data tĩnh (marketplace.ts, ordersAndImpact.ts)
│   ├── hooks/                  # Controllers & TanStack Query hooks
│   ├── stores/                 # Zustand stores (usePantryStore, useMarketplaceStore, useEcoSaveStore)
│   ├── services/api/           # REST client (client.ts, ecosaveApi.ts)
│   └── shared/components/      # UI components tái sử dụng (Cards, DistanceSlider, FilterBottomSheet, ...)
├── backend/                    # Node.js Express + Prisma MongoDB + Cloudinary API
│   ├── prisma/
│   │   ├── schema.prisma       # 6 models: User, FoodListing, Order, ImpactLog, RewardVoucher, Review
│   │   └── seed.ts             # Script seed dữ liệu mẫu tiếng Việt
│   ├── src/
│   │   ├── config/cloudinary.ts
│   │   ├── lib/prisma.ts       # Prisma client & helper isValidObjectId
│   │   ├── middleware/auth.ts  # JWT middleware (có fallback demo user khi dev local)
│   │   ├── routes/             # auth.ts, listings.ts, orders.ts, impact.ts, upload.ts
│   │   └── index.ts            # Entry point server Express (port 3000)
│   ├── .env.example            # Mẫu biến môi trường (không chứa secret thật)
│   └── package.json
├── DESIGN.md                   # Tài liệu Design System EcoSave
├── tamagui.config.ts           # Cấu hình Tamagui
└── package.json
```

---

## 5. Danh sách API chính (`/backend`)

| Nhóm | Method & Endpoint | Chức năng |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Kiểm tra trạng thái hoạt động của server |
| **Auth** | `POST /api/auth/register` | Đăng ký tài khoản mới (băm mật khẩu bcrypt, trả JWT) |
| **Auth** | `POST /api/auth/login` | Đăng nhập và nhận JWT (`demo@ecosave.vn` / `123456`) |
| **Listings** | `POST /api/listings` | Tạo bài đăng giải cứu mới (`D01–D10`) |
| **Listings** | `GET /api/listings/my` | Lấy danh sách tin đăng của người dùng (`D11`) |
| **Listings** | `PATCH /api/listings/:id/status` | Cập nhật nội dung, ảnh Cloudinary hoặc tạm dừng/bật tin (`D12`) |
| **Orders** | `POST /api/orders` | Tạo đơn đặt giữ mới có `qrCodeToken` unique (`D15–D18`) |
| **Orders** | `GET /api/orders/my` | Lấy danh sách đơn hàng & lịch sử (`D19`, `D24`) |
| **Orders** | `PATCH /api/orders/:id/approve` | Duyệt / Từ chối yêu cầu đặt nhận (`D13–D14`) |
| **Orders** | `POST /api/orders/verify-qr` | Đối soát mã QR tại `D22` → chuyển `COMPLETED`, cộng `+25 EcoPoints` & ghi `ImpactLog` |
| **Orders** | `POST /api/orders/:id/review` | Lưu đánh giá 1–5 sao & nhận xét (`D25`) |
| **Upload** | `POST /api/upload/image?folder=listings\|avatars` | Tải ảnh `multipart/form-data` (field `image`, ≤5MB) lên Cloudinary, trả `{ url, publicId }` |
| **Impact** | `GET /api/impact/summary` | Tổng hợp CO₂e, kg thực phẩm, tiền tiết kiệm, EcoPoints & danh sách quà (`E01–E03`) |
| **Rewards** | `POST /api/rewards/redeem` | Đổi Voucher bằng EcoPoints trong transaction nguyên tử (`E03`) |

---

## 6. Yêu cầu môi trường & Hướng dẫn cài đặt

### Yêu cầu
- **Node.js** ≥ 20 (khuyến nghị LTS) & **npm**
- Tài khoản **MongoDB Atlas** (cluster miễn phí M0)
- Tài khoản **Cloudinary** (Cloud Name, API Key, API Secret)
- **Expo Go** trên điện thoại Android hoặc **Android Studio Emulator**

### Bước 1 — Cấu hình biến môi trường Backend
Sao chép `backend/.env.example` thành `backend/.env` và điền thông tin thật của bạn (**tuyệt đối không commit file `.env`**):

```env
PORT=3000
DATABASE_URL="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/ecoapp?retryWrites=true&w=majority"
JWT_SECRET="replace-with-strong-secret"
CLOUD_NAME="your-cloudinary-cloud-name"
CLOUD_KEYS="your-cloudinary-api-key"
CLOUD_SECRET="your-cloudinary-api-secret"
```

### Bước 2 — Cài đặt & Khởi chạy Backend (`/backend`)
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run seed
npm run dev
```
Server chạy mặc định tại: `http://localhost:3000` (kiểm tra nhanh tại `GET http://localhost:3000/api/health`).

### Bước 3 — Cài đặt & Khởi chạy Mobile App (Frontend)
Mở một terminal mới tại thư mục gốc dự án:
```bash
npm install
npx expo start -c
```
- Nhấn `a` để mở trên **Android Emulator** hoặc quét mã QR bằng **Expo Go**.
- **Lưu ý kết nối local trên Android Emulator:** Khi chạy bằng máy ảo Android, hãy đổi `API_BASE_URL` trong `src/services/api/client.ts` từ `http://localhost:3000/api` thành `http://10.0.2.2:3000/api` để máy ảo truy cập được backend trên máy thật.
- **Chế độ Offline / Fallback:** Tầng `ecosaveApi.ts` tự động fallback sang Mock Data cục bộ trong Zustand nếu backend chưa bật để giao diện luôn hoạt động mượt.

### Kiểm tra chất lượng mã nguồn
```bash
# Frontend
npm run typecheck      # npx tsc --noEmit
npm run lint           # eslint .

# Backend
cd backend
npm run build          # tsc
```

---

## 7. Thông tin dự án & Tác giả

- **Dự án:** EcoSave (`EcoApp`) — Mobile App & Backend API giải cứu thực phẩm xanh.
- **Repository:** [https://github.com/longdn81/EcoApp](https://github.com/longdn81/EcoApp)
- **Tài liệu thiết kế:** Xem [DESIGN.md](./DESIGN.md).
- **Giấy phép:** MIT License.
