import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cron from 'node-cron';
import { isDevMode, devStore } from './db/devStore.js';
import { supabase } from './db/supabase.js';
import authRoutes from './routes/auth.js';
import vendorRoutes from './routes/vendors.js';
import productRoutes from './routes/products.js';
import chatRoutes from './routes/chats.js';
import orderRoutes from './routes/orders.js';
import billingRoutes from './routes/billing.js';
import adminRoutes from './routes/admin.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cartlu-api', devMode: isDevMode });
});

app.use('/api/auth', authRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/products', productRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/admin', adminRoutes);

cron.schedule('0 0 1 * *', async () => {
  console.log('Resetting monthly order counts...');
  if (isDevMode) {
    devStore.billing.resetMonthlyCounts();
    console.log('Monthly order counts reset (dev store).');
    return;
  }
  const { error } = await supabase.from('customer_plans').update({ orders_this_month: 0 });
  if (error) console.error('Failed to reset order counts:', error.message);
  else console.log('Monthly order counts reset.');
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`CartLu API running on http://localhost:${PORT}`);
  if (isDevMode) {
    console.log('DEV MODE: in-memory store — OTP is 123456, no Supabase required');
  }
});
