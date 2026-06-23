import { isDevMode, devStore } from '../db/devStore.js';
import { supabase } from '../db/supabase.js';

export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }

  const token = authHeader.slice(7);

  if (isDevMode) {
    const result = devStore.auth.getUser(token);
    if (result.error) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    req.authUser = result.user;
    req.user = devStore.users.findById(result.user.id);
    req.token = token;
    return next();
  }

  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profileError && profileError.code !== 'PGRST116') {
    return res.status(500).json({ error: 'Failed to load user profile' });
  }

  req.authUser = user;
  req.user = profile;
  req.token = token;
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(403).json({ error: 'Profile incomplete', needsProfile: true });
    }
    if (!roles.includes(req.user.user_type)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

export const requireVendor = requireRole('vendor');
export const requireCustomer = requireRole('customer');
export const requireAdmin = requireRole('admin');
