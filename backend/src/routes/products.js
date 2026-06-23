import { Router } from 'express';
import { isDevMode, devStore } from '../db/devStore.js';
import { supabase } from '../db/supabase.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    if (isDevMode) {
      return res.json({ products: devStore.products.getAll() });
    }

    const { data, error } = await supabase.from('products').select('*').order('category').order('name');
    if (error) return res.status(500).json({ error: error.message });
    res.json({ products: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
