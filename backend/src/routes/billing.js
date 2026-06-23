import { Router } from 'express';
import { isDevMode, devStore } from '../db/devStore.js';
import { supabase } from '../db/supabase.js';
import { requireAuth, requireCustomer } from '../middleware/auth.js';
import { getBillingConstants } from '../services/billing.js';

const router = Router();

router.get('/plan', requireAuth, requireCustomer, async (req, res) => {
  try {
    if (isDevMode) {
      const plan = devStore.billing.getPlan(req.user.id);
      return res.json({
        plan: plan || { plan_type: 'pay_per_order', orders_this_month: 0 },
        constants: getBillingConstants(),
      });
    }

    const { data: plan, error } = await supabase
      .from('customer_plans')
      .select('*')
      .eq('customer_id', req.user.id)
      .single();

    if (error && error.code !== 'PGRST116') {
      return res.status(500).json({ error: error.message });
    }

    res.json({
      plan: plan || { plan_type: 'pay_per_order', orders_this_month: 0 },
      constants: getBillingConstants(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/upgrade', requireAuth, requireCustomer, async (req, res) => {
  try {
    const now = new Date();
    const end = new Date(now);
    end.setMonth(end.getMonth() + 1);

    if (isDevMode) {
      const plan = devStore.billing.upsertPlan(req.user.id, {
        plan_type: 'monthly',
        subscription_start: now.toISOString().split('T')[0],
        subscription_end: end.toISOString().split('T')[0],
        orders_this_month: 0,
      });
      return res.json({ plan, constants: getBillingConstants() });
    }

    const { data: plan, error } = await supabase
      .from('customer_plans')
      .upsert({
        customer_id: req.user.id,
        plan_type: 'monthly',
        subscription_start: now.toISOString().split('T')[0],
        subscription_end: end.toISOString().split('T')[0],
        orders_this_month: 0,
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json({ plan, constants: getBillingConstants() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
