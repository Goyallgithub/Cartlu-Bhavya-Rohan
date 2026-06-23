import { Router } from 'express';
import { isDevMode, devStore, DEV_OTP } from '../db/devStore.js';
import { supabase } from '../db/supabase.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/send-otp', async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    const normalizedPhone = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`;

    if (isDevMode) {
      return res.json({
        success: true,
        message: `OTP sent (dev mode — use ${DEV_OTP})`,
        devMode: true,
      });
    }

    const { error } = await supabase.auth.signInWithOtp({ phone: normalizedPhone });
    if (error) return res.status(400).json({ error: error.message });
    res.json({ success: true, message: 'OTP sent successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      return res.status(400).json({ error: 'Phone and OTP are required' });
    }

    const normalizedPhone = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`;

    if (isDevMode) {
      const result = devStore.auth.verifyOtp(normalizedPhone, otp);
      if (result.error) return res.status(400).json({ error: result.error.message });

      return res.json({
        session: result.data.session,
        user: result.existingUser || null,
        isNewUser: !result.existingUser,
        devMode: true,
      });
    }

    const { data, error } = await supabase.auth.verifyOtp({
      phone: normalizedPhone,
      token: otp,
      type: 'sms',
    });

    if (error) return res.status(400).json({ error: error.message });

    const { data: existingUser } = await supabase
      .from('users')
      .select('*')
      .eq('id', data.user.id)
      .single();

    res.json({
      session: data.session,
      user: existingUser || null,
      isNewUser: !existingUser,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/complete-profile', requireAuth, async (req, res) => {
  try {
    const { name, user_type, location_lat, location_lng, address } = req.body;

    if (!name || !user_type) {
      return res.status(400).json({ error: 'Name and user_type are required' });
    }

    if (!['vendor', 'customer', 'admin'].includes(user_type)) {
      return res.status(400).json({ error: 'Invalid user_type' });
    }

    if (isDevMode) {
      const user = devStore.users.upsert({
        id: req.authUser.id,
        phone: req.authUser.phone,
        name,
        user_type,
        location_lat,
        location_lng,
        address,
      });

      if (user_type === 'vendor') {
        devStore.vendors.upsert(user.id);
        devStore.vendors.update(user.id, { is_verified: true });
      }

      if (user_type === 'customer') {
        devStore.billing.upsertPlan(user.id, { plan_type: 'pay_per_order', orders_this_month: 0 });
      }

      return res.json({ user });
    }

    const phone = req.authUser.phone;
    const { data: user, error } = await supabase
      .from('users')
      .upsert({
        id: req.authUser.id,
        phone,
        name,
        user_type,
        location_lat,
        location_lng,
        address,
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    if (user_type === 'vendor') {
      await supabase.from('vendors').upsert({ id: user.id });
    }

    if (user_type === 'customer') {
      await supabase.from('customer_plans').upsert({
        customer_id: user.id,
        plan_type: 'pay_per_order',
        orders_this_month: 0,
      });
    }

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user, authUser: { id: req.authUser.id, phone: req.authUser.phone } });
});

export default router;
