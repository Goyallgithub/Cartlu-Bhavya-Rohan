import { Router } from 'express';
import { isDevMode, devStore } from '../db/devStore.js';
import { supabase } from '../db/supabase.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { getBillingConstants } from '../services/billing.js';

const router = Router();

router.get('/vendors', requireAuth, requireAdmin, async (_req, res) => {
  try {
    if (isDevMode) {
      return res.json({ vendors: devStore.vendors.getAllWithUsers() });
    }

    const { data, error } = await supabase
      .from('vendors')
      .select(`*, users!inner(id, name, phone, address, created_at)`)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ vendors: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/vendors/:id/verify', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (isDevMode) {
      const vendor = devStore.vendors.verify(req.params.id);
      if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
      return res.json({ vendor });
    }

    const { data, error } = await supabase
      .from('vendors')
      .update({ is_verified: true })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json({ vendor: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/revenue', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const constants = getBillingConstants();

    if (isDevMode) {
      const { monthlyPlans, payPerOrderPlans, transactions } = devStore.billing.getRevenueStats();
      const totalTransactionRevenue = transactions.reduce((sum, t) => sum + (t.fee_amount || 0), 0);
      return res.json({
        totalSubscribers: monthlyPlans.length,
        payPerOrderCount: payPerOrderPlans.length,
        mrr: monthlyPlans.length * constants.monthlyFee,
        totalTransactionRevenue,
        transactions,
        constants,
      });
    }

    const { data: monthlyPlans } = await supabase.from('customer_plans').select('*').eq('plan_type', 'monthly');
    const { data: payPerOrderPlans } = await supabase.from('customer_plans').select('*').eq('plan_type', 'pay_per_order');
    const { data: transactions } = await supabase.from('transactions').select('fee_amount, created_at, plan_type');

    const totalTransactionRevenue = (transactions || []).reduce((sum, t) => sum + (t.fee_amount || 0), 0);
    const mrr = (monthlyPlans || []).length * constants.monthlyFee;

    res.json({
      totalSubscribers: (monthlyPlans || []).length,
      payPerOrderCount: (payPerOrderPlans || []).length,
      mrr,
      totalTransactionRevenue,
      transactions: transactions || [],
      constants,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/orders', requireAuth, requireAdmin, async (req, res) => {
  try {
    if (isDevMode) {
      const orders = devStore.orders.adminList(req.query.status);
      return res.json({ orders });
    }

    let query = supabase
      .from('orders')
      .select(`*, customer:users!orders_customer_id_fkey(id, name, phone), vendor:vendors!inner(id, users!inner(id, name))`)
      .order('created_at', { ascending: false });

    if (req.query.status) query = query.eq('status', req.query.status);

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    res.json({ orders: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
