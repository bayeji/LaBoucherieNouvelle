import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

// Import Routers
import { authRouter } from './modules/auth/auth';
import { catalogRouter } from './modules/catalog/catalog';
import { ordersRouter } from './modules/orders/orders';
import { paymentsRouter } from './modules/payments/payments';
import { notificationsRouter } from './modules/notifications/notifications';
import { whatsappRouter } from './modules/whatsapp/webhook';

// Initialize dotenv configs
dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Apply Security and Global Middlewares
app.use(helmet());
app.use(cors());

// Parse raw bodies for webhook verification
app.use(
  express.json({
    verify: (req: any, res, buf) => {
      req.rawBody = buf;
    }
  })
);
app.use(express.urlencoded({ extended: true }));

// Core API Routing
app.use('/auth', authRouter);
app.use('/catalog', catalogRouter);
app.use('/orders', ordersRouter);
app.use('/payments', paymentsRouter);
app.use('/notifications', notificationsRouter);
app.use('/webhooks/whatsapp', whatsappRouter);

// Health Check Endpoint
app.get('/health', (req: Request, res: Response) => {
  return res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Boucherie Nouvelle Standalone API'
  });
});

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: () => void) => {
  console.error('Unhandled Application Error:', err);
  return res.status(500).json({ error: 'Internal Server Error' });
});

// Start Server
app.listen(port, () => {
  console.log(`Boucherie Nouvelle Backend running on port ${port}`);
  console.log(`Health check: http://localhost:${port}/health`);
  console.log(`WhatsApp Webhook target: http://localhost:${port}/webhooks/whatsapp`);
});

export default app;
