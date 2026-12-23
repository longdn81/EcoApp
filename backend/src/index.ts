import cors from 'cors';
import 'dotenv/config';
import express from 'express';

import { resolveUserMiddleware } from './middleware/auth';
import { aiRouter } from './routes/ai';
import { authRouter } from './routes/auth';
import { impactRouter, rewardsRouter } from './routes/impact';
import { listingsRouter } from './routes/listings';
import { ordersRouter } from './routes/orders';
import { pantryRouter } from './routes/pantry';
import { uploadRouter } from './routes/upload';

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ecosave-backend', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/listings', resolveUserMiddleware, listingsRouter);
app.use('/api/orders', resolveUserMiddleware, ordersRouter);
app.use('/api/pantry', resolveUserMiddleware, pantryRouter);
app.use('/api/ai', resolveUserMiddleware, aiRouter);
app.use('/api/impact', resolveUserMiddleware, impactRouter);
app.use('/api/rewards', resolveUserMiddleware, rewardsRouter);
app.use('/api/upload', resolveUserMiddleware, uploadRouter);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`EcoSave Backend listening on http://0.0.0.0:${PORT}`);
});
