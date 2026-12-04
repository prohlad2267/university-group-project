import express from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { seedDatabaseIfNeeded } from './src/server/db/seed.js';
import { authRouter } from './src/server/routes/auth.routes.js';
import { productRouter } from './src/server/routes/product.routes.js';
import { cartRouter, wishlistRouter } from './src/server/routes/cart.routes.js';
import { orderRouter, paymentRouter } from './src/server/routes/order.routes.js';
import { homepageRouter } from './src/server/routes/homepage.routes.js';
import { adminRouter } from './src/server/routes/admin.routes.js';
import { reviewRouter } from './src/server/routes/review.routes.js';
import { realtimeNotifications } from './src/server/realtime/notification.service.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProd = process.env.NODE_ENV === 'production';
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

async function bootstrap() {
  const app = express();
  const server = http.createServer(app);

  // Initialize Real-Time WebSocket Server
  realtimeNotifications.init(server);

  // Basic middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Seed DB on start
  try {
    await seedDatabaseIfNeeded();
  } catch (err) {
    console.error('[DB] Seed error:', err);
  }

  // REST API Routes
  app.use('/api/auth', authRouter);
  app.use('/api/products', productRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/wishlist', wishlistRouter);
  app.use('/api/orders', orderRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/homepage', homepageRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/reviews', reviewRouter);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'NovaStore API',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    });
  });

  if (!isProd) {
    // Vite middleware for dev
    console.log('[Dev] Mounting Vite middleware in development mode...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] NovaStore E-Commerce Server with WebSockets running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch(err => {
  console.error('[Fatal] Error starting server:', err);
  process.exit(1);
});
