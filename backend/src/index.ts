import cors from 'cors';
import 'dotenv/config';
import express from 'express';

import { resolveUserMiddleware } from './middleware/auth';
import { authRouter } from './routes/auth';
import { impactRouter, rewardsRouter } from './routes/impact';
import { listingsRouter } from './routes/listings';
import { ordersRouter } from './routes/orders';
import { uploadRouter } from './routes/upload';

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ecosave-backend', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/listings', resolveUserMiddleware, listingsRouter);
app.use('/api/orders', resolveUserMiddleware, ordersRouter);
app.use('/api/impact', resolveUserMiddleware, impactRouter);
app.use('/api/rewards', resolveUserMiddleware, rewardsRouter);
app.use('/api/upload', resolveUserMiddleware, uploadRouter);

app.listen(PORT, () => {
  console.log(`EcoSave Backend listening on http://localhost:${PORT}`);
});
