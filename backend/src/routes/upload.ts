import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import multer from 'multer';

import { cloudinary } from '../config/cloudinary';
import type { AuthenticatedRequest } from '../middleware/auth';

const uploadRouter = Router();

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_FOLDERS = new Set(['listings', 'avatars']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('INVALID_MIME_TYPE'));
      return;
    }
    cb(null, true);
  },
});

function handleUploadMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  upload.single('image')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'Ảnh vượt quá giới hạn 5MB' });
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

uploadRouter.post(
  '/image',
  handleUploadMiddleware,
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.userId) {
      res.status(401).json({ error: 'Chưa xác thực người dùng' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'Thiếu trường tệp ảnh (image)' });
      return;
    }

    const rawFolder = String(
      req.query.folder ?? (req.body as { folder?: string })?.folder ?? 'listings'
    ).trim();
    const safeFolder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'listings';
    const targetFolder = `ecosave/${safeFolder}`;
    const fileBuffer = req.file.buffer;

    try {
      const result = await new Promise<{
        secure_url: string;
        public_id: string;
      }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: targetFolder,
            resource_type: 'image',
          },
          (error, uploaded) => {
            if (error || !uploaded) {
              reject(error ?? new Error('Cloudinary upload failed'));
              return;
            }
            resolve({
              secure_url: uploaded.secure_url,
              public_id: uploaded.public_id,
            });
          }
        );
        stream.end(fileBuffer);
      });

      res.status(201).json({
        url: result.secure_url,
        publicId: result.public_id,
      });
    } catch (error) {
      const statusCode =
        typeof error === 'object' &&
        error !== null &&
        'http_code' in error &&
        typeof error.http_code === 'number'
          ? error.http_code
          : 502;
      const message =
        error instanceof Error ? error.message : 'Cloudinary upload error';
      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 502).json({
        error: `Lỗi tải ảnh lên Cloudinary: ${message}`,
      });
    }
  }
);

export { uploadRouter };
