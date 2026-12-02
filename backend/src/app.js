import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import cartRoutes from './routes/cart.routes.js';
import orderRoutes from './routes/order.routes.js';
import { stripeWebhook } from './controllers/order.controller.js';

const app = express();

// FRONTEND_URL peut contenir plusieurs origines séparées par des virgules
const origins = (process.env.FRONTEND_URL || 'http://localhost:3000').split(',').map(s => s.trim());
app.use(cors({ origin: origins }));
// Stripe vérifie la signature sur le corps brut : cette route passe avant express.json()
app.post('/api/orders/webhook', express.raw({ type: 'application/json' }), stripeWebhook);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

app.use((req, res) => res.status(404).json({ message: 'Route introuvable' }));

// Gestion centralisée des erreurs (Express 5 transmet les rejets des handlers async)
app.use((err, req, res, next) => {
  const status = ['ValidationError', 'CastError'].includes(err.name) ? 400 : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Erreur serveur' : err.message });
});

export default app;
