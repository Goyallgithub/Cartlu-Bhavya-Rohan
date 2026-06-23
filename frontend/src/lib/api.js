const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

let authToken = null;

export function setAuthToken(token) {
  authToken = token;
  if (token) {
    localStorage.setItem('cartlu_token', token);
  } else {
    localStorage.removeItem('cartlu_token');
  }
}

export function getAuthToken() {
  if (!authToken) {
    authToken = localStorage.getItem('cartlu_token');
  }
  return authToken;
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed: ${res.status}`);
  }
  return data;
}

export const api = {
  sendOtp: (phone) => request('/api/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyOtp: (phone, otp) => request('/api/auth/verify-otp', { method: 'POST', body: JSON.stringify({ phone, otp }) }),
  completeProfile: (data) => request('/api/auth/complete-profile', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request('/api/auth/me'),

  getNearbyVendors: (lat, lng, radius = 5, product) => {
    const params = new URLSearchParams({ lat, lng, radius });
    if (product) params.set('product', product);
    return request(`/api/vendors/nearby?${params}`);
  },
  getVendor: (id) => request(`/api/vendors/${id}`),
  getMyVendor: () => request('/api/vendors/me'),
  updateVendorProfile: (data) => request('/api/vendors/profile', { method: 'PUT', body: JSON.stringify(data) }),
  updateVendorProducts: (products) => request('/api/vendors/products', { method: 'PUT', body: JSON.stringify({ products }) }),

  getProducts: () => request('/api/products'),

  getChats: () => request('/api/chats'),
  createChat: (vendor_id) => request('/api/chats', { method: 'POST', body: JSON.stringify({ vendor_id }) }),
  getMessages: (chatId, page = 1) => request(`/api/chats/${chatId}/messages?page=${page}`),
  sendMessage: (chatId, content) => request(`/api/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify({ content }) }),

  createOrder: (chat_id, notes) => request('/api/orders', { method: 'POST', body: JSON.stringify({ chat_id, notes }) }),
  updateOrderStatus: (id, status) => request(`/api/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  getOrderHistory: () => request('/api/orders/history'),

  getBillingPlan: () => request('/api/billing/plan'),
  upgradePlan: () => request('/api/billing/upgrade', { method: 'POST' }),

  getAdminVendors: () => request('/api/admin/vendors'),
  verifyVendor: (id) => request(`/api/admin/vendors/${id}/verify`, { method: 'PUT' }),
  getAdminRevenue: () => request('/api/admin/revenue'),
  getAdminOrders: (status) => {
    const params = status ? `?status=${status}` : '';
    return request(`/api/admin/orders${params}`);
  },
};
