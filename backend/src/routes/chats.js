import { Router } from 'express';
import { isDevMode, devStore } from '../db/devStore.js';
import { supabase } from '../db/supabase.js';
import { requireAuth, requireCustomer } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    if (isDevMode) {
      const chats = devStore.chats.listForUser(req.user.id, req.user.user_type);
      return res.json({ chats });
    }

    const userId = req.user.id;
    const userType = req.user.user_type;

    let query = supabase.from('chats').select(`
      *,
      customer:users!chats_customer_id_fkey(id, name, phone),
      vendor:vendors!inner(id, users!inner(id, name, phone))
    `);

    if (userType === 'customer') query = query.eq('customer_id', userId);
    else if (userType === 'vendor') query = query.eq('vendor_id', userId);
    else return res.status(403).json({ error: 'Invalid role for chats' });

    const { data: chats, error } = await query.order('created_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });

    const enriched = await Promise.all(
      (chats || []).map(async (chat) => {
        const { data: lastMessage } = await supabase
          .from('messages')
          .select('*')
          .eq('chat_id', chat.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        return {
          ...chat,
          vendor_name: chat.vendor?.users?.name,
          customer_name: chat.customer?.name,
          last_message: lastMessage || null,
        };
      })
    );

    enriched.sort((a, b) => {
      const aTime = a.last_message?.created_at || a.created_at;
      const bTime = b.last_message?.created_at || b.created_at;
      return new Date(bTime) - new Date(aTime);
    });

    res.json({ chats: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requireAuth, requireCustomer, async (req, res) => {
  try {
    const { vendor_id } = req.body;
    if (!vendor_id) return res.status(400).json({ error: 'vendor_id is required' });

    if (isDevMode) {
      const vendor = devStore.vendors.findById(vendor_id);
      if (!vendor?.is_verified) return res.status(403).json({ error: 'Vendor is not verified yet' });
      if (!vendor?.is_active) return res.status(403).json({ error: 'Vendor is currently offline' });

      const existing = devStore.chats.findByParticipants(req.user.id, vendor_id);
      if (existing) return res.json({ chat: existing });

      const chat = devStore.chats.create(req.user.id, vendor_id);
      return res.status(201).json({ chat });
    }

    const { data: vendor } = await supabase.from('vendors').select('is_verified, is_active').eq('id', vendor_id).single();
    if (!vendor?.is_verified) return res.status(403).json({ error: 'Vendor is not verified yet' });
    if (!vendor?.is_active) return res.status(403).json({ error: 'Vendor is currently offline' });

    const { data: existing } = await supabase.from('chats').select('*').eq('customer_id', req.user.id).eq('vendor_id', vendor_id).single();
    if (existing) return res.json({ chat: existing });

    const { data: chat, error } = await supabase.from('chats').insert({ customer_id: req.user.id, vendor_id }).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ chat });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:chatId/messages', requireAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;

    if (isDevMode) {
      const chat = devStore.chats.findById(req.params.chatId);
      if (!chat) return res.status(404).json({ error: 'Chat not found' });
      if (chat.customer_id !== req.user.id && chat.vendor_id !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      const result = devStore.messages.list(req.params.chatId, page);
      return res.json(result);
    }

    const limit = 50;
    const offset = (page - 1) * limit;

    const { data: chat } = await supabase.from('chats').select('*').eq('id', req.params.chatId).single();
    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    if (chat.customer_id !== req.user.id && chat.vendor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { data: messages, error, count } = await supabase
      .from('messages')
      .select('*', { count: 'exact' })
      .eq('chat_id', req.params.chatId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) return res.status(500).json({ error: error.message });

    res.json({
      messages: (messages || []).reverse(),
      page,
      total: count,
      hasMore: offset + limit < (count || 0),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:chatId/messages', requireAuth, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Message content is required' });

    if (isDevMode) {
      const chat = devStore.chats.findById(req.params.chatId);
      if (!chat) return res.status(404).json({ error: 'Chat not found' });
      if (chat.customer_id !== req.user.id && chat.vendor_id !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      const message = devStore.messages.create(req.params.chatId, req.user.id, content.trim());
      return res.status(201).json({ message });
    }

    const { data: chat } = await supabase.from('chats').select('*').eq('id', req.params.chatId).single();
    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    if (chat.customer_id !== req.user.id && chat.vendor_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { data: message, error } = await supabase
      .from('messages')
      .insert({ chat_id: req.params.chatId, sender_id: req.user.id, content: content.trim() })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
