import { Router } from 'express';
import { isDevMode, devStore } from '../db/devStore.js';
import { supabase } from '../db/supabase.js';
import { requireAuth, requireVendor } from '../middleware/auth.js';
import { processDeliveredOrderBilling } from '../services/billing.js';

const router = Router();

router.post('/', requireAuth, async (req, res) => {
  try {
    const { chat_id, notes } = req.body;
    if (!chat_id) return res.status(400).json({ error: 'chat_id is required' });

    if (isDevMode) {
      const chat = devStore.chats.findById(chat_id);
      if (!chat) return res.status(404).json({ error: 'Chat not found' });
      if (chat.customer_id !== req.user.id && chat.vendor_id !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      const order = devStore.orders.create({
        customer_id: chat.customer_id,
        vendor_id: chat.vendor_id,
        chat_id,
        notes,
      });
      return res.status(201).json({ order });
    }

    const { data: chat } = await supabase.from('chats').select('*').eq('id', chat_id).single();
    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    if (chat.customer_id !== req.user.id && chat.vendor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { data: order, error } = await supabase
      .from('orders')
      .insert({ customer_id: chat.customer_id, vendor_id: chat.vendor_id, chat_id, notes: notes || null, status: 'pending' })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/status', requireAuth, requireVendor, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'en_route', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status' });

    if (isDevMode) {
      const existing = devStore.orders.findById(req.params.id);
      if (!existing || existing.vendor_id !== req.user.id) {
        return res.status(404).json({ error: 'Order not found' });
      }
      const update = { status };
      if (status === 'delivered') update.delivered_at = new Date().toISOString();
      const order = devStore.orders.update(req.params.id, update);
      if (status === 'delivered') await processDeliveredOrderBilling(order);
      return res.json({ order });
    }

    const { data: existing } = await supabase.from('orders').select('*').eq('id', req.params.id).eq('vendor_id', req.user.id).single();
    if (!existing) return res.status(404).json({ error: 'Order not found' });

    const update = { status };
    if (status === 'delivered') update.delivered_at = new Date().toISOString();

    const { data: order, error } = await supabase.from('orders').update(update).eq('id', req.params.id).select().single();
    if (error) return res.status(400).json({ error: error.message });

    if (status === 'delivered') await processDeliveredOrderBilling(supabase, order);
    res.json({ order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/history', requireAuth, async (req, res) => {
  try {
    if (isDevMode) {
      const orders = devStore.orders.history(req.user.id, req.user.user_type);
      return res.json({ orders });
    }

    const userId = req.user.id;
    const userType = req.user.user_type;

    let query = supabase
      .from('orders')
      .select(`*, customer:users!orders_customer_id_fkey(id, name, phone), vendor:vendors!inner(id, users!inner(id, name, phone, address))`)
      .order('created_at', { ascending: false });

    if (userType === 'customer') query = query.eq('customer_id', userId);
    else if (userType === 'vendor') query = query.eq('vendor_id', userId);

    const { data: orders, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    res.json({ orders: orders || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
