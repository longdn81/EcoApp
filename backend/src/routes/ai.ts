import { GoogleGenAI } from '@google/genai';
import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';

import { haversineKm, randomPointInRadiusKm } from '../lib/geo';
import { prisma } from '../lib/prisma';
import type { AuthenticatedRequest } from '../middleware/auth';

const aiRouter = Router();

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

type FoodIconKey = (typeof FOOD_ICON_KEYS)[number];
const FOOD_ICON_SET = new Set<string>(FOOD_ICON_KEYS);

const STORAGE_ZONES = ['FRIDGE', 'FREEZER', 'PANTRY'] as const;
type StorageZone = (typeof STORAGE_ZONES)[number];

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024;
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'] as const;
const RETRY_DELAYS_MS = [1000, 2000] as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientGeminiError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  const statusHint =
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number'
      ? error.status
      : undefined;

  return (
    statusHint === 503 ||
    statusHint === 429 ||
    /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|high demand/i.test(msg)
  );
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'],
  config?: Parameters<GoogleGenAI['models']['generateContent']>[0]['config']
) {
  let lastError: unknown;

  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config,
        });
        return { response, modelUsed: model };
      } catch (error) {
        lastError = error;
        if (!isTransientGeminiError(error)) {
          throw error;
        }
        if (attempt < RETRY_DELAYS_MS.length) {
          const delay = RETRY_DELAYS_MS[attempt];
          console.warn(
            `[Gemini Retry] model=${model} attempt=${attempt + 1} waiting=${delay}ms`
          );
          await sleep(delay);
        } else {
          console.warn(
            `[Gemini Fallback] model=${model} exhausted retries, switching model`
          );
        }
      }
    }
  }

  throw lastError ?? new Error('Tất cả model Gemini đang tạm quá tải.');
}

interface PantryRow {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  expiryDays: number;
}

function buildFallbackRecipes(
  pantryItems: PantryRow[],
  urgentItemIds: Set<string>
) {
  const ordered = [...pantryItems].sort((a, b) => a.expiryDays - b.expiryDays);
  const primary = ordered[0];
  const secondary = ordered[1];
  const tertiary = ordered[2];

  const usedAmount = (item: PantryRow, ratio = 0.5) =>
    Math.max(0.1, Number((item.quantity * ratio).toFixed(1)));

  const list = [
    {
      id: 'fallback-1',
      title: secondary
        ? `${primary.name} áp chảo cùng ${secondary.name}`
        : `${primary.name} áp chảo bơ tỏi nhanh`,
      cookTimeMinutes: 15,
      difficulty: 'Dễ' as const,
      calories: 380,
      matchedIngredients: [
        { name: primary.name, itemId: primary.id, quantityUsed: usedAmount(primary, 0.5) },
        ...(secondary
          ? [{ name: secondary.name, itemId: secondary.id, quantityUsed: usedAmount(secondary, 0.5) }]
          : []),
      ],
      missingIngredients: ['Tỏi băm', 'Tiêu xay', 'Dầu ăn'],
      steps: [
        {
          stepNumber: 1,
          instruction: `Sơ chế ${primary.name}${secondary ? ` và ${secondary.name}` : ''}, để ráo và ướp nhẹ với muối tiêu.`,
          timerSeconds: 300,
        },
        {
          stepNumber: 2,
          instruction: `Làm nóng chảo với ít dầu ăn, phi thơm tỏi và áp chảo đều đến khi chín vàng.`,
          timerSeconds: 360,
        },
        {
          stepNumber: 3,
          instruction: 'Nêm lại gia vị vừa ăn rồi dọn nóng dùng ngay.',
          timerSeconds: 60,
        },
      ],
    },
    {
      id: 'fallback-2',
      title: `Canh / Súp thanh đạm với ${primary.name}`,
      cookTimeMinutes: 20,
      difficulty: 'Dễ' as const,
      calories: 260,
      matchedIngredients: [
        { name: primary.name, itemId: primary.id, quantityUsed: usedAmount(primary, 0.5) },
        ...(tertiary
          ? [{ name: tertiary.name, itemId: tertiary.id, quantityUsed: usedAmount(tertiary, 0.5) }]
          : []),
      ],
      missingIngredients: ['Hành lá', 'Hạt nêm', 'Nước dùng'],
      steps: [
        {
          stepNumber: 1,
          instruction: 'Đun sôi 600ml nước với chút hạt nêm.',
          timerSeconds: 240,
        },
        {
          stepNumber: 2,
          instruction: `Cho ${primary.name}${tertiary ? ` và ${tertiary.name}` : ''} vào nấu lửa vừa đến khi chín mềm.`,
          timerSeconds: 480,
        },
        {
          stepNumber: 3,
          instruction: 'Tắt bếp, thêm hành lá và thưởng thức khi còn nóng.',
          timerSeconds: 0,
        },
      ],
    },
    {
      id: 'fallback-3',
      title: secondary
        ? `Cơm / Mì trộn nhanh ${primary.name} & ${secondary.name}`
        : `Salad trộn tươi gọn nhẹ với ${primary.name}`,
      cookTimeMinutes: 12,
      difficulty: 'Dễ' as const,
      calories: 420,
      matchedIngredients: [
        { name: primary.name, itemId: primary.id, quantityUsed: usedAmount(primary, 0.5) },
        ...(secondary
          ? [{ name: secondary.name, itemId: secondary.id, quantityUsed: usedAmount(secondary, 0.4) }]
          : []),
      ],
      missingIngredients: ['Nước tương', 'Dầu mè', 'Chanh tươi'],
      steps: [
        {
          stepNumber: 1,
          instruction: `Cắt miếng vừa ăn và làm chín nhanh ${primary.name}.`,
          timerSeconds: 300,
        },
        {
          stepNumber: 2,
          instruction: 'Trộn đều các nguyên liệu cùng 1 thìa nước tương và vài giọt chanh.',
          timerSeconds: 120,
        },
      ],
    },
  ];

  return list.map((recipe) => ({
    ...recipe,
    usesUrgentItems: recipe.matchedIngredients.some((m) => urgentItemIds.has(m.itemId)),
  }));
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('INVALID_MIME_TYPE'));
      return;
    }
    cb(null, true);
  },
});

function handleOptionalImageUpload(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const contentType = req.headers['content-type'] ?? '';
  if (!contentType.includes('multipart/form-data')) {
    next();
    return;
  }

  upload.single('image')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'Ảnh vượt quá giới hạn 8MB' });
      return;
    }
    if (err instanceof Error && err.message === 'INVALID_MIME_TYPE') {
      res
        .status(400)
        .json({ error: 'Chỉ chấp nhận định dạng ảnh JPEG, PNG hoặc WEBP' });
      return;
    }
    res.status(400).json({ error: 'Không thể xử lý tệp ảnh tải lên' });
  });
}

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  return new GoogleGenAI({ apiKey: key });
}

function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function inferFoodIcon(raw: string): FoodIconKey {
  const norm = normalizeVietnamese(raw);
  if (/(ca |ca$|salmon|tuna|tom|muc|cua|hai san|fish|shrimp|seafood|nuoc mam)/.test(norm)) {
    return 'fish';
  }
  if (/(ga |ga$|chicken|vit|gia cam|uc ga|canh ga|dui ga)/.test(norm)) {
    return 'chicken';
  }
  if (/(thit|bo|heo|lon|beef|pork|sausage|xuc xich|ham|jambon|cha )/.test(norm)) {
    return 'meat';
  }
  if (/(trung|egg|hot vit)/.test(norm)) {
    return 'egg';
  }
  if (
    /(rau|cai|ca chua|ca rot|hanh|toi|ot|bi|khoai|nam|dua leo|vegetable|salad|lettuce|spinach|broccoli|herb)/.test(
      norm
    )
  ) {
    return 'vegetable';
  }
  if (
    /(tao|chuoi|cam|chanh|nho|dau|xoai|buoi|dua|trai cay|hoa qua|fruit|apple|banana|berry|mango|orange)/.test(
      norm
    )
  ) {
    return 'fruit';
  }
  if (/(sua|milk|yogurt|sua chua|pho mai|cheese|bo |butter|cream|dairy)/.test(norm)) {
    return 'milk';
  }
  if (/(banh mi|banh|bread|mi |noodle|gao|com|yen mach|pasta|flour|bot |cereal|rice|oat)/.test(norm)) {
    return 'bread';
  }
  if (
    /(nuoc|tra|ca phe|coffee|tea|soda|juice|nuoc ep|bia|beer|drink|beverage|coca|pepsi|sprite|milk tea)/.test(
      norm
    )
  ) {
    return 'drink';
  }
  if (/(muoi|duong|tieu|tuong|dau an|giavi|gia vi|sauce|spice|oil|sugar|salt|pepper|vinegar)/.test(norm)) {
    return 'spice';
  }
  return 'other';
}

function normalizeFoodIcon(icon: unknown, fallbackText: string): FoodIconKey {
  if (typeof icon === 'string' && FOOD_ICON_SET.has(icon.trim().toLowerCase())) {
    return icon.trim().toLowerCase() as FoodIconKey;
  }
  return inferFoodIcon(fallbackText);
}

function normalizeStorageZone(raw: unknown, icon: FoodIconKey): StorageZone {
  if (typeof raw === 'string') {
    const up = raw.trim().toUpperCase();
    if (up === 'FRIDGE' || up === 'FREEZER' || up === 'PANTRY') {
      return up;
    }
  }
  if (icon === 'bread' || icon === 'spice' || icon === 'drink') return 'PANTRY';
  if (icon === 'meat' || icon === 'fish' || icon === 'chicken') return 'FRIDGE';
  return 'FRIDGE';
}

function defaultExpiryDays(icon: FoodIconKey, zone: StorageZone): number {
  if (zone === 'FREEZER') return 30;
  if (zone === 'PANTRY') return 60;
  if (icon === 'fish' || icon === 'meat' || icon === 'chicken') return 3;
  if (icon === 'vegetable' || icon === 'fruit' || icon === 'milk') return 5;
  if (icon === 'egg') return 10;
  return 7;
}

function defaultCategory(icon: FoodIconKey): string {
  switch (icon) {
    case 'fish':
    case 'chicken':
    case 'meat':
      return 'Thịt & Cá';
    case 'egg':
    case 'milk':
      return 'Sữa & Trứng';
    case 'vegetable':
      return 'Rau củ';
    case 'fruit':
      return 'Trái cây';
    case 'bread':
      return 'Đồ khô';
    case 'drink':
      return 'Đồ uống';
    case 'spice':
      return 'Gia vị';
    default:
      return 'Khác';
  }
}

function extractJson(rawText: string): unknown {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

function handleGeminiError(error: unknown, res: Response, fallbackMsg: string): void {
  const msg = error instanceof Error ? error.message : String(error);
  const statusHint =
    typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
      ? error.status
      : undefined;

  if (statusHint === 429 || /429|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
    res.status(429).json({
      error: 'Gemini AI đang quá giới hạn lượt gọi (quota). Vui lòng thử lại sau ít phút.',
      code: 'GEMINI_QUOTA_EXCEEDED',
    });
    return;
  }

  if (statusHint === 503 || /503|UNAVAILABLE|overloaded|high demand/i.test(msg)) {
    res.status(503).json({
      error: 'Dịch vụ Gemini AI đang tạm quá tải. Vui lòng thử lại sau ít giây.',
      code: 'GEMINI_UNAVAILABLE',
    });
    return;
  }

  if (statusHint === 401 || statusHint === 403 || /API_KEY_INVALID|invalid api key|permission/i.test(msg)) {
    res.status(401).json({
      error: 'GEMINI_API_KEY không hợp lệ hoặc không có quyền truy cập.',
      code: 'GEMINI_API_KEY_INVALID',
    });
    return;
  }

  console.error('[AI Route Error]', msg);
  res.status(502).json({
    error: `${fallbackMsg}. Vui lòng thử lại sau.`,
    code: 'GEMINI_REQUEST_FAILED',
  });
}

function parseQuantityString(rawQty: unknown): { quantity: number; unit: string } {
  if (typeof rawQty !== 'string' || !rawQty.trim()) {
    return { quantity: 1, unit: 'hộp' };
  }
  const match = rawQty.trim().match(/^(\d+(?:[.,]\d+)?)\s*([a-zA-Zµμ]+)?/);
  if (!match) return { quantity: 1, unit: 'phần' };
  const qty = Number(match[1].replace(',', '.'));
  const unit = match[2] ? match[2].toLowerCase() : 'phần';
  return {
    quantity: Number.isFinite(qty) && qty > 0 ? qty : 1,
    unit,
  };
}

// 1. POST /api/ai/scan-food (Camera AI Vision & OCR Receipt)
const base64BodySchema = z.object({
  imageBase64: z.string().min(10).optional(),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).optional().default('image/jpeg'),
  mode: z.enum(['food', 'receipt']).optional().default('food'),
});

aiRouter.post(
  '/scan-food',
  handleOptionalImageUpload,
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.userId) {
      res.status(401).json({ error: 'Chưa xác thực người dùng' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Chưa cấu hình GEMINI_API_KEY trong backend/.env. Vui lòng thêm khóa Gemini API để sử dụng AI.',
        code: 'MISSING_GEMINI_API_KEY',
      });
      return;
    }

    const parsedBody = base64BodySchema.safeParse(req.body ?? {});
    const mode =
      (req.body as { mode?: string })?.mode === 'receipt' ? 'receipt' : 'food';

    let imageBase64: string | null = null;
    let mimeType = 'image/jpeg';

    if (req.file) {
      imageBase64 = req.file.buffer.toString('base64');
      mimeType = req.file.mimetype;
    } else if (parsedBody.success && parsedBody.data.imageBase64) {
      const rawB64 = parsedBody.data.imageBase64;
      const dataUrlMatch = rawB64.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/i);
      if (dataUrlMatch) {
        mimeType = dataUrlMatch[1].toLowerCase();
        imageBase64 = dataUrlMatch[2];
      } else {
        mimeType = parsedBody.data.mimeType;
        imageBase64 = rawB64;
      }
    }

    if (!imageBase64) {
      res.status(400).json({ error: 'Thiếu ảnh tải lên (multipart field "image" hoặc imageBase64).' });
      return;
    }

    const prompt =
      mode === 'receipt'
        ? `Bạn là chuyên gia OCR hóa đơn siêu thị Việt Nam. Hãy đọc tất cả các mặt hàng thực phẩm/đồ uống có thể ăn/nấu trên hóa đơn này (bỏ qua phí túi, giảm giá, tổng tiền, địa chỉ).
Trả về JSON array thuần túy (không kèm giải thích), mỗi phần tử gồm:
{
  "name": string (tên thực phẩm tiếng Việt rõ ràng),
  "category": string (VD: "Rau củ", "Thịt & Cá", "Sữa & Trứng", "Trái cây", "Đồ khô", "Đồ uống", "Gia vị", "Khác"),
  "icon": one of ["fish","chicken","meat","egg","vegetable","fruit","milk","bread","drink","spice","other"],
  "quantity": number (> 0),
  "unit": string (VD: "kg","g","L","ml","hộp","quả","gói","bó","chai","phần"),
  "storageZone": "FRIDGE" | "FREEZER" | "PANTRY",
  "estimatedDaysLeft": integer (>= 1)
}`
        : `Bạn là chuyên gia nhận diện thực phẩm trong tủ lạnh/nhà bếp. Hãy liệt kê tất cả thực phẩm nhìn thấy trong ảnh.
Trả về JSON array thuần túy (không kèm giải thích), mỗi phần tử gồm:
{
  "name": string (tên thực phẩm tiếng Việt rõ ràng),
  "category": string (VD: "Rau củ", "Thịt & Cá", "Sữa & Trứng", "Trái cây", "Đồ khô", "Đồ uống", "Gia vị", "Khác"),
  "icon": one of ["fish","chicken","meat","egg","vegetable","fruit","milk","bread","drink","spice","other"],
  "quantity": number (> 0),
  "unit": string (VD: "kg","g","L","ml","hộp","quả","gói","bó","chai","phần"),
  "storageZone": "FRIDGE" | "FREEZER" | "PANTRY",
  "estimatedDaysLeft": integer (>= 1)
}`;

    try {
      const { response, modelUsed } = await generateContentWithFallback(
        ai,
        [
          { inlineData: { mimeType, data: imageBase64 } },
          prompt,
        ],
        {
          responseMimeType: 'application/json',
        }
      );

      const rawText = response.text ?? '[]';
      const parsed = extractJson(rawText);
      const rawItems = Array.isArray(parsed) ? parsed : [];

      const items = rawItems
        .filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
        .map((entry) => {
          const name = typeof entry.name === 'string' && entry.name.trim()
            ? entry.name.trim()
            : 'Thực phẩm';
          const icon = normalizeFoodIcon(entry.icon, `${name} ${String(entry.category ?? '')}`);
          const storageZone = normalizeStorageZone(entry.storageZone, icon);
          const qtyNum = Number(entry.quantity);
          const daysNum = Number(entry.estimatedDaysLeft);

          return {
            name,
            category:
              typeof entry.category === 'string' && entry.category.trim()
                ? entry.category.trim()
                : defaultCategory(icon),
            icon,
            quantity: Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 1,
            unit:
              typeof entry.unit === 'string' && entry.unit.trim()
                ? entry.unit.trim()
                : 'phần',
            storageZone,
            estimatedDaysLeft:
              Number.isFinite(daysNum) && daysNum >= 1
                ? Math.round(daysNum)
                : defaultExpiryDays(icon, storageZone),
          };
        });

      res.json({ mode, items, modelUsed });
    } catch (error) {
      handleGeminiError(error, res, 'Lỗi nhận diện ảnh bằng Gemini AI');
    }
  }
);

// 2. GET /api/ai/barcode/:code (Open Food Facts + optional Gemini Vietnamese normalization)
aiRouter.get('/barcode/:code', async (req: AuthenticatedRequest, res: Response) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const code = String(req.params.code ?? '').trim();
  if (!/^[0-9A-Za-z-]{4,32}$/.test(code)) {
    res.status(400).json({ error: 'Mã vạch không hợp lệ (cần 4–32 ký tự chữ/số).' });
    return;
  }

  try {
    const offRes = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'EcoSaveApp/1.0 (https://ecosave.vn)',
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!offRes.ok) {
      if (offRes.status === 404) {
        res.status(404).json({
          error: 'Không tìm thấy sản phẩm cho mã vạch này. Bạn có thể nhập thủ công.',
          code: 'BARCODE_NOT_FOUND',
        });
        return;
      }
      res.status(502).json({ error: `Open Food Facts lỗi HTTP ${offRes.status}` });
      return;
    }

    const offData = (await offRes.json()) as {
      status?: number;
      product?: {
        product_name_vi?: string;
        product_name?: string;
        generic_name_vi?: string;
        generic_name?: string;
        brands?: string;
        categories?: string;
        quantity?: string;
      };
    };

    if (offData.status !== 1 || !offData.product) {
      res.status(404).json({
        error: 'Không tìm thấy sản phẩm cho mã vạch này. Bạn có thể nhập thủ công.',
        code: 'BARCODE_NOT_FOUND',
      });
      return;
    }

    const p = offData.product;
    const rawName =
      p.product_name_vi?.trim() ||
      p.product_name?.trim() ||
      p.generic_name_vi?.trim() ||
      p.generic_name?.trim() ||
      p.brands?.trim() ||
      `Sản phẩm ${code}`;
    const rawCategories = p.categories?.trim() ?? '';
    const { quantity, unit } = parseQuantityString(p.quantity);

    let icon = normalizeFoodIcon(undefined, `${rawName} ${rawCategories}`);
    let storageZone = normalizeStorageZone(undefined, icon);
    let estimatedDaysLeft = defaultExpiryDays(icon, storageZone);
    let category = defaultCategory(icon);
    let localizedName = rawName;
    let enrichedByGemini = false;

    const ai = getGeminiClient();
    if (ai) {
      try {
        const prompt = `Chuẩn hóa ngắn gọn thông tin sản phẩm từ mã vạch sang tiếng Việt:
- Tên gốc: "${rawName}"
- Danh mục gốc: "${rawCategories}"
Trả về JSON object thuần túy:
{
  "name": string (tiếng Việt ngắn gọn tự nhiên),
  "category": string (VD: "Rau củ", "Thịt & Cá", "Sữa & Trứng", "Trái cây", "Đồ khô", "Đồ uống", "Gia vị", "Khác"),
  "icon": one of ["fish","chicken","meat","egg","vegetable","fruit","milk","bread","drink","spice","other"],
  "storageZone": "FRIDGE" | "FREEZER" | "PANTRY",
  "estimatedDaysLeft": integer (>= 1)
}`;
        const { response: aiRes } = await generateContentWithFallback(
          ai,
          prompt,
          { responseMimeType: 'application/json' }
        );
        const aiJson = extractJson(aiRes.text ?? '{}') as Record<string, unknown>;
        if (typeof aiJson.name === 'string' && aiJson.name.trim()) {
          localizedName = aiJson.name.trim();
        }
        icon = normalizeFoodIcon(aiJson.icon, `${localizedName} ${rawCategories}`);
        storageZone = normalizeStorageZone(aiJson.storageZone, icon);
        if (typeof aiJson.category === 'string' && aiJson.category.trim()) {
          category = aiJson.category.trim();
        } else {
          category = defaultCategory(icon);
        }
        const daysNum = Number(aiJson.estimatedDaysLeft);
        if (Number.isFinite(daysNum) && daysNum >= 1) {
          estimatedDaysLeft = Math.round(daysNum);
        }
        enrichedByGemini = true;
      } catch {
        // Keep base Open Food Facts data if Gemini enrichment fails
      }
    }

    res.json({
      barcode: code,
      source: 'openfoodfacts',
      enrichedByGemini,
      item: {
        name: localizedName,
        category,
        icon,
        quantity,
        unit,
        storageZone,
        estimatedDaysLeft,
      },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[Barcode lookup error]', msg);
    res.status(502).json({
      error: `Không thể kết nối Open Food Facts: ${msg.slice(0, 140)}`,
    });
  }
});

// 3. POST /api/ai/recipes (Suggest recipes from user's MongoDB PantryItems)
aiRouter.post('/recipes', async (req: AuthenticatedRequest, res: Response) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const ai = getGeminiClient();
  const pantryItems = await prisma.pantryItem.findMany({
    where: { userId: req.userId },
    orderBy: [{ expiryDays: 'asc' }, { createdAt: 'desc' }],
  });

  if (pantryItems.length === 0) {
    res.status(400).json({
      error:
        'Tủ lạnh của bạn chưa có nguyên liệu nào. Hãy thêm thực phẩm trước khi gợi ý công thức.',
      code: 'EMPTY_PANTRY',
    });
    return;
  }

  const urgentItemIds = new Set(
    pantryItems.filter((item) => item.expiryDays <= 2).map((item) => item.id)
  );

  if (!ai) {
    res.json({
      recipes: buildFallbackRecipes(pantryItems, urgentItemIds),
      urgentItemIds: Array.from(urgentItemIds),
      isFallback: true,
      fallbackReason: 'Chưa cấu hình GEMINI_API_KEY — hiển thị gợi ý cơ bản từ tủ lạnh của bạn.',
    });
    return;
  }

  const inventoryPayload = pantryItems.map((item) => ({
    itemId: item.id,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    expiryDays: item.expiryDays,
    urgent: item.expiryDays <= 2,
  }));

  const prompt = `Bạn là đầu bếp Việt Nam chuyên giải cứu thực phẩm (Zero-Waste).
Dựa trên danh sách nguyên liệu ĐANG CÓ trong tủ lạnh của người dùng (ưu tiên tối đa các món có "urgent": true / expiryDays <= 2):
${JSON.stringify(inventoryPayload)}

Hãy đề xuất 3 đến 5 công thức nấu ăn tiếng Việt thực tế, dễ làm.
Mỗi nguyên liệu dùng từ tủ lạnh phải ghi đúng "itemId" tương ứng trong danh sách trên và "quantityUsed" hợp lý (không vượt quá quantity hiện có).
Trả về JSON array thuần túy theo cấu trúc:
[
  {
    "id": string (ngắn gọn duy nhất, vd "rec-1"),
    "title": string,
    "cookTimeMinutes": integer,
    "difficulty": "Dễ" | "Trung bình" | "Khó",
    "calories": integer,
    "matchedIngredients": [{ "name": string, "itemId": string, "quantityUsed": number }],
    "missingIngredients": [string],
    "steps": [{ "stepNumber": integer, "instruction": string, "timerSeconds": integer }]
  }
]`;

  try {
    const { response, modelUsed } = await generateContentWithFallback(
      ai,
      prompt,
      { responseMimeType: 'application/json' }
    );

    const parsed = extractJson(response.text ?? '[]');
    const rawRecipes = Array.isArray(parsed) ? parsed : [];
    const validIds = new Set(pantryItems.map((i) => i.id));

    const recipes = rawRecipes
      .filter((r): r is Record<string, unknown> => typeof r === 'object' && r !== null)
      .map((r, idx) => {
        const matchedRaw = Array.isArray(r.matchedIngredients) ? r.matchedIngredients : [];
        const matchedIngredients = matchedRaw
          .filter((m): m is Record<string, unknown> => typeof m === 'object' && m !== null)
          .map((m) => ({
            name: typeof m.name === 'string' ? m.name.trim() : 'Nguyên liệu',
            itemId: typeof m.itemId === 'string' && validIds.has(m.itemId) ? m.itemId : '',
            quantityUsed: Number(m.quantityUsed) > 0 ? Number(m.quantityUsed) : 1,
          }))
          .filter((m) => m.itemId.length > 0);

        const missingIngredients = Array.isArray(r.missingIngredients)
          ? r.missingIngredients.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          : [];

        const stepsRaw = Array.isArray(r.steps) ? r.steps : [];
        const steps = stepsRaw
          .filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null)
          .map((s, sIdx) => ({
            stepNumber: Number(s.stepNumber) > 0 ? Math.round(Number(s.stepNumber)) : sIdx + 1,
            instruction: typeof s.instruction === 'string' ? s.instruction.trim() : '',
            timerSeconds: Math.max(0, Math.round(Number(s.timerSeconds) || 0)),
          }))
          .filter((s) => s.instruction.length > 0);

        const usesUrgentItems = matchedIngredients.some((m) => urgentItemIds.has(m.itemId));

        return {
          id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `rec-${idx + 1}`,
          title: typeof r.title === 'string' && r.title.trim() ? r.title.trim() : `Món gợi ý #${idx + 1}`,
          cookTimeMinutes: Math.max(5, Math.round(Number(r.cookTimeMinutes) || 15)),
          difficulty:
            r.difficulty === 'Khó' || r.difficulty === 'Trung bình' ? r.difficulty : 'Dễ',
          calories: Math.max(50, Math.round(Number(r.calories) || 350)),
          usesUrgentItems,
          matchedIngredients,
          missingIngredients,
          steps,
        };
      });

    if (recipes.length === 0) {
      res.json({
        recipes: buildFallbackRecipes(pantryItems, urgentItemIds),
        urgentItemIds: Array.from(urgentItemIds),
        isFallback: true,
        fallbackReason: 'AI đang tạm bận, hiển thị gợi ý thông minh từ nguyên liệu trong tủ lạnh của bạn.',
      });
      return;
    }

    res.json({
      recipes,
      urgentItemIds: Array.from(urgentItemIds),
      isFallback: false,
      modelUsed,
    });
  } catch (error) {
    console.warn(
      '[AI Recipes Fallback]',
      error instanceof Error ? error.message.slice(0, 180) : String(error)
    );
    res.json({
      recipes: buildFallbackRecipes(pantryItems, urgentItemIds),
      urgentItemIds: Array.from(urgentItemIds),
      isFallback: true,
      fallbackReason:
        'AI đang tạm bận, hiển thị gợi ý thông minh từ nguyên liệu trong tủ lạnh của bạn.',
    });
  }
});

// 4. POST /api/ai/seed-nearby (AI seeds realistic rescue listings around user's coordinates)
const NEARBY_IMAGE_MAP: Record<string, string> = {
  'Bánh mì': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1100&q=80',
  'Bánh ngọt': 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1100&q=80',
  'Đồ chay': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=80',
  'Cơm & Món mặn': 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1100&q=80',
  'Rau củ': 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=80',
  'Đồ uống': 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=1100&q=80',
  'Thực phẩm khô': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1100&q=80',
};

const VALID_CATEGORIES = new Set(Object.keys(NEARBY_IMAGE_MAP));

const seedNearbySchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  areaName: z.string().trim().optional().default('Ngũ Hành Sơn, Đà Nẵng'),
  force: z.boolean().optional().default(false),
});

interface SeedCandidate {
  merchantName: string;
  title: string;
  description: string;
  category: string;
  shareType: 'free' | 'discount' | 'surprise_bag';
  quantity: number;
  originalPrice: number;
  rescuePrice: number;
  pickupSlot: string;
  address: string;
  pickupNotes: string;
}

function buildFallbackNearbySeed(areaName: string): SeedCandidate[] {
  return [
    {
      merchantName: `Tiệm Bánh An Nhiên`,
      title: 'Túi Mù Bánh Mì & Croissant Cuối Ngày',
      description: '3–4 loại bánh nướng mới trong ngày, giảm sâu 65% để tránh lãng phí.',
      category: 'Bánh ngọt',
      shareType: 'surprise_bag',
      quantity: 4,
      originalPrice: 90000,
      rescuePrice: 32000,
      pickupSlot: '18:30 – 20:00',
      address: `Đường Lê Văn Hiến, ${areaName}`,
      pickupNotes: 'Xuất trình mã QR tại quầy thu ngân EcoSave.',
    },
    {
      merchantName: `Bếp Xanh Chia Sẻ`,
      title: 'Giỏ Rau Củ Tươi Chia Sẻ 0đ',
      description: 'Cải xanh, cà chua bi và bí đỏ còn rất tươi thu hoạch sáng nay.',
      category: 'Rau củ',
      shareType: 'free',
      quantity: 3,
      originalPrice: 45000,
      rescuePrice: 0,
      pickupSlot: '17:00 – 18:30',
      address: `Đường Nguyễn Đức Thuận, ${areaName}`,
      pickupNotes: 'Vui lòng mang theo túi vải cá nhân.',
    },
    {
      merchantName: `Cơm Nhà Mộc`,
      title: 'Combo Cơm Gạo Lứt & Đậu Hũ Nấm',
      description: 'Suất cơm văn phòng nóng hổi cuối trưa, bảo đảm vệ sinh.',
      category: 'Cơm & Món mặn',
      shareType: 'discount',
      quantity: 5,
      originalPrice: 60000,
      rescuePrice: 25000,
      pickupSlot: '17:30 – 19:00',
      address: `Đường Võ Nguyên Giáp, ${areaName}`,
      pickupNotes: 'Nhận nhanh tại cửa phụ bên phải quán.',
    },
    {
      merchantName: `Boulangerie Biển Xanh`,
      title: 'Hộp Bánh Mì Baguette & Bơ Tỏi (-60%)',
      description: 'Bánh mì nguyên cám nướng lò củi còn giòn thơm.',
      category: 'Bánh mì',
      shareType: 'discount',
      quantity: 4,
      originalPrice: 70000,
      rescuePrice: 28000,
      pickupSlot: '19:00 – 20:30',
      address: `Đường Trường Sa, ${areaName}`,
      pickupNotes: 'Đóng hộp giấy thân thiện môi trường.',
    },
    {
      merchantName: `Chị Lan • Cộng Đồng Xanh`,
      title: 'Trái Cây Tươi Miễn Phí Cuối Ngày (0đ)',
      description: 'Chuối chín tự nhiên và cam sành gia đình dùng không hết.',
      category: 'Rau củ',
      shareType: 'free',
      quantity: 2,
      originalPrice: 40000,
      rescuePrice: 0,
      pickupSlot: '16:30 – 18:00',
      address: `Đường Phạm Hữu Nhật, ${areaName}`,
      pickupNotes: 'Nhắn trước 5 phút khi tới cổng.',
    },
    {
      merchantName: `Quán Chay Tâm An`,
      title: 'Túi Mù Đồ Chay Dinh Dưỡng (3 món)',
      description: 'Gồm bún chay, gỏi cuốn và chè đậu xanh bất ngờ cuối ngày.',
      category: 'Đồ chay',
      shareType: 'surprise_bag',
      quantity: 3,
      originalPrice: 85000,
      rescuePrice: 30000,
      pickupSlot: '19:30 – 21:00',
      address: `Đường Minh Mạng, ${areaName}`,
      pickupNotes: 'Nên mang hộp cá nhân để nhận thêm topping.',
    },
    {
      merchantName: `Sữa Hạt & Trà Xanh`,
      title: 'Set 2 Chai Sữa Hạt Nguyên Chất (-55%)',
      description: 'Sữa hạt óc chó & hạnh nhân nấu mới buổi sáng, bảo quản lạnh chuẩn.',
      category: 'Đồ uống',
      shareType: 'discount',
      quantity: 4,
      originalPrice: 68000,
      rescuePrice: 30000,
      pickupSlot: '18:00 – 19:30',
      address: `Đường Châu Thị Vĩnh Tế, ${areaName}`,
      pickupNotes: 'Giữ lạnh ngay sau khi nhận.',
    },
  ];
}

const DISTANCE_RINGS: [number, number][] = [
  [0.3, 0.85],
  [0.4, 0.9],
  [1.1, 2.5],
  [1.3, 2.7],
  [1.5, 2.9],
  [3.1, 4.3],
  [3.2, 4.5],
];

aiRouter.post('/seed-nearby', async (req: AuthenticatedRequest, res: Response) => {
  if (!req.userId) {
    res.status(401).json({ error: 'Chưa xác thực người dùng' });
    return;
  }

  const parsed = seedNearbySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { latitude, longitude, areaName, force } = parsed.data;

  const activeListings = await prisma.foodListing.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { createdAt: 'desc' },
  });

  const existingNearby = activeListings
    .map((item) => {
      const distanceKm = Number(haversineKm(latitude, longitude, item.latitude, item.longitude).toFixed(2));
      return {
        ...item,
        address: item.address || item.pickupAddress,
        distanceKm,
        distanceMeters: Math.round(distanceKm * 1000),
      };
    })
    .filter((item) => item.distanceKm <= 5)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  if (existingNearby.length >= 6 && !force) {
    res.json({
      seeded: false,
      isFallback: false,
      createdCount: 0,
      existingCount: existingNearby.length,
      items: existingNearby,
    });
    return;
  }

  let candidates: SeedCandidate[] = [];
  let isFallback = false;
  let modelUsed: string | undefined;

  const ai = getGeminiClient();
  if (ai) {
    const prompt = `Tạo đúng 7 suất giải cứu thực phẩm (food rescue) thực tế bằng tiếng Việt tại khu vực "${areaName}".
Yêu cầu:
- Gồm đủ 3 loại shareType: 2 món "free" (rescuePrice=0), 2 món "surprise_bag" (giảm 50%-70%), 3 món "discount" (giảm 50%-65%).
- "category" CHỈ chọn từ: ["Bánh mì","Bánh ngọt","Đồ chay","Cơm & Món mặn","Rau củ","Đồ uống","Thực phẩm khô"].
- "address" ghi tên đường thực tế phù hợp với "${areaName}".
Trả về JSON array thuần túy:
[
  {
    "merchantName": string,
    "title": string,
    "description": string,
    "category": string,
    "shareType": "free" | "discount" | "surprise_bag",
    "quantity": integer (2..6),
    "originalPrice": integer (40000..120000),
    "rescuePrice": integer (0 nếu free, 20000..45000 nếu giảm giá),
    "pickupSlot": string (vd "18:00 – 19:30"),
    "address": string,
    "pickupNotes": string
  }
]`;

    try {
      const { response, modelUsed: used } = await generateContentWithFallback(
        ai,
        prompt,
        { responseMimeType: 'application/json' }
      );
      modelUsed = used;
      const raw = extractJson(response.text ?? '[]');
      if (Array.isArray(raw)) {
        candidates = raw
          .filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
          .slice(0, 8)
          .map((e) => {
            const shareType =
              e.shareType === 'free' || e.shareType === 'surprise_bag'
                ? e.shareType
                : 'discount';
            const cat =
              typeof e.category === 'string' && VALID_CATEGORIES.has(e.category.trim())
                ? e.category.trim()
                : shareType === 'free'
                  ? 'Rau củ'
                  : 'Bánh ngọt';
            const orig = Math.max(30000, Math.round(Number(e.originalPrice) || 70000));
            const rescue =
              shareType === 'free'
                ? 0
                : Math.min(Math.round(orig * 0.55), Math.max(15000, Math.round(Number(e.rescuePrice) || 28000)));
            return {
              merchantName:
                typeof e.merchantName === 'string' && e.merchantName.trim()
                  ? e.merchantName.trim()
                  : `Quán Xanh ${areaName}`,
              title:
                typeof e.title === 'string' && e.title.trim()
                  ? e.title.trim()
                  : 'Suất giải cứu thực phẩm',
              description:
                typeof e.description === 'string' && e.description.trim()
                  ? e.description.trim()
                  : 'Thực phẩm tươi ngon cuối ngày.',
              category: cat,
              shareType,
              quantity: Math.max(1, Math.min(10, Math.round(Number(e.quantity) || 3))),
              originalPrice: orig,
              rescuePrice: rescue,
              pickupSlot:
                typeof e.pickupSlot === 'string' && e.pickupSlot.trim()
                  ? e.pickupSlot.trim()
                  : '18:00 – 19:30',
              address:
                typeof e.address === 'string' && e.address.trim()
                  ? e.address.trim()
                  : areaName,
              pickupNotes:
                typeof e.pickupNotes === 'string' && e.pickupNotes.trim()
                  ? e.pickupNotes.trim()
                  : 'Xuất trình mã QR tại quầy EcoSave.',
            };
          });
      }
    } catch (error) {
      console.warn(
        '[SeedNearby Fallback]',
        error instanceof Error ? error.message.slice(0, 160) : String(error)
      );
    }
  }

  if (candidates.length < 6) {
    candidates = buildFallbackNearbySeed(areaName);
    isFallback = true;
  }

  const created = await Promise.all(
    candidates.map((cand, idx) => {
      const [minKm, maxKm] = DISTANCE_RINGS[idx % DISTANCE_RINGS.length];
      const coords = randomPointInRadiusKm(latitude, longitude, minKm, maxKm);
      const imageUrl =
        NEARBY_IMAGE_MAP[cand.category] ?? NEARBY_IMAGE_MAP['Bánh mì'];

      return prisma.foodListing.create({
        data: {
          sellerId: req.userId!,
          merchantName: cand.merchantName,
          title: cand.title,
          description: cand.description,
          category: cand.category,
          shareType: cand.shareType,
          imageUrl,
          quantity: cand.quantity,
          remainingQuantity: cand.quantity,
          originalPrice: cand.originalPrice,
          rescuePrice: cand.rescuePrice,
          pickupSlot: cand.pickupSlot,
          pickupAddress: cand.address,
          address: cand.address,
          pickupNotes: cand.pickupNotes,
          latitude: coords.latitude,
          longitude: coords.longitude,
          status: 'ACTIVE',
          co2PerPortionKg: Number((1.1 + (idx % 4) * 0.25).toFixed(1)),
        },
      });
    })
  );

  const itemsWithDist = created
    .map((item) => {
      const distanceKm = Number(haversineKm(latitude, longitude, item.latitude, item.longitude).toFixed(2));
      return {
        ...item,
        distanceKm,
        distanceMeters: Math.round(distanceKm * 1000),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  res.status(201).json({
    seeded: true,
    isFallback,
    modelUsed,
    createdCount: itemsWithDist.length,
    items: itemsWithDist,
  });
});

export { aiRouter };
