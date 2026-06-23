import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

export const isDevMode =
  process.env.DEV_MODE === 'true' ||
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_SERVICE_ROLE_KEY;

export const DEV_OTP = '123456';

const id = () => crypto.randomUUID();

const PRODUCT_SEED = [
  ['Tomato', 'Vegetables', 'kg'], ['Onion', 'Vegetables', 'kg'], ['Potato', 'Vegetables', 'kg'],
  ['Carrot', 'Vegetables', 'kg'], ['Spinach', 'Vegetables', 'bunch'], ['Coriander', 'Vegetables', 'bunch'],
  ['Green Chilli', 'Vegetables', 'kg'], ['Garlic', 'Vegetables', 'kg'], ['Ginger', 'Vegetables', 'kg'],
  ['Cauliflower', 'Vegetables', 'piece'], ['Brinjal', 'Vegetables', 'kg'], ['Cabbage', 'Vegetables', 'piece'],
  ['Lady Finger', 'Vegetables', 'kg'], ['Peas', 'Vegetables', 'kg'], ['Methi', 'Vegetables', 'bunch'],
  ['Beetroot', 'Vegetables', 'kg'], ['Radish', 'Vegetables', 'kg'], ['Lemon', 'Fruits', 'kg'],
  ['Banana', 'Fruits', 'dozen'], ['Apple', 'Fruits', 'kg'], ['Mango', 'Fruits', 'kg'],
  ['Papaya', 'Fruits', 'piece'], ['Guava', 'Fruits', 'kg'], ['Pomegranate', 'Fruits', 'kg'],
];

const DEMO_VENDOR_ID = '00000000-0000-4000-a000-000000000001';

function seedProducts() {
  return PRODUCT_SEED.map(([name, category, unit]) => ({
    id: id(),
    name,
    category,
    unit,
  }));
}

function seedDemoVendor(products) {
  const tomato = products.find((p) => p.name === 'Tomato');
  const onion = products.find((p) => p.name === 'Onion');
  const potato = products.find((p) => p.name === 'Potato');
  const spinach = products.find((p) => p.name === 'Spinach');

  const user = {
    id: DEMO_VENDOR_ID,
    phone: '+919876543210',
    name: "Ramu's Sabzi Cart",
    user_type: 'vendor',
    location_lat: 28.6139,
    location_lng: 77.209,
    address: 'Connaught Place, New Delhi',
    created_at: new Date().toISOString(),
  };

  const vendor = {
    id: DEMO_VENDOR_ID,
    operating_hours_start: '00:00:00',
    operating_hours_end: '23:59:59',
    upi_id: 'ramu@upi',
    is_verified: true,
    is_active: true,
    rating: 4.5,
    id_proof_url: null,
  };

  const vendorProducts = [tomato, onion, potato, spinach].filter(Boolean).map((p, i) => ({
    id: id(),
    vendor_id: DEMO_VENDOR_ID,
    product_id: p.id,
    custom_name: null,
    is_available: true,
    price_per_unit: [40, 30, 25, 20][i],
    updated_at: new Date().toISOString(),
  }));

  return { user, vendor, vendorProducts };
}

export const store = {
  users: [],
  vendors: [],
  products: seedProducts(),
  vendor_products: [],
  chats: [],
  messages: [],
  orders: [],
  customer_plans: [],
  transactions: [],
  sessions: new Map(),
  phoneToUserId: new Map(),
};

(function seedDemo() {
  const { user, vendor, vendorProducts } = seedDemoVendor(store.products);
  store.users.push(user);
  store.vendors.push(vendor);
  store.vendor_products.push(...vendorProducts);
})();

function findUser(userId) {
  return store.users.find((u) => u.id === userId) || null;
}

function findVendor(vendorId) {
  const vendor = store.vendors.find((v) => v.id === vendorId);
  if (!vendor) return null;
  const user = findUser(vendorId);
  return { ...vendor, users: user };
}

function enrichVendorProduct(vp) {
  const product = store.products.find((p) => p.id === vp.product_id);
  return { ...vp, products: product || null };
}

export const devStore = {
  auth: {
    sendOtp(_phone) {
      return { success: true, message: `Dev mode: use OTP ${DEV_OTP}` };
    },

    verifyOtp(phone, otp) {
      if (otp !== DEV_OTP) {
        return { error: { message: 'Invalid OTP. Dev mode: use 123456' } };
      }

      let userId = store.phoneToUserId.get(phone);
      if (!userId) {
        userId = id();
        store.phoneToUserId.set(phone, userId);
      }

      const token = `dev_${userId}_${Date.now()}`;
      store.sessions.set(token, { id: userId, phone });

      const existingUser = findUser(userId);

      return {
        data: {
          user: { id: userId, phone },
          session: {
            access_token: token,
            refresh_token: token,
          },
        },
        existingUser,
      };
    },

    getUser(token) {
      const session = store.sessions.get(token);
      if (!session) return { error: { message: 'Invalid token' } };
      return { user: session };
    },
  },

  users: {
    findById(userId) {
      return findUser(userId);
    },

    upsert(data) {
      const existing = findUser(data.id);
      const user = {
        ...(existing || {}),
        ...data,
        created_at: existing?.created_at || new Date().toISOString(),
      };
      if (existing) {
        Object.assign(existing, user);
        return existing;
      }
      store.users.push(user);
      store.phoneToUserId.set(user.phone, user.id);
      return user;
    },

    update(userId, fields) {
      const user = findUser(userId);
      if (!user) return null;
      Object.assign(user, fields);
      return user;
    },
  },

  vendors: {
    upsert(vendorId) {
      let vendor = store.vendors.find((v) => v.id === vendorId);
      if (!vendor) {
        vendor = {
          id: vendorId,
          operating_hours_start: '06:00:00',
          operating_hours_end: '20:00:00',
          upi_id: null,
          is_verified: false,
          is_active: true,
          rating: 0,
          id_proof_url: null,
        };
        store.vendors.push(vendor);
      }
      return vendor;
    },

    findById(vendorId) {
      return findVendor(vendorId);
    },

    getVerifiedActive() {
      return store.vendors
        .filter((v) => v.is_verified && v.is_active)
        .map((v) => findVendor(v.id));
    },

    update(vendorId, fields) {
      const vendor = store.vendors.find((v) => v.id === vendorId);
      if (!vendor) return null;
      Object.assign(vendor, fields);
      return vendor;
    },

    verify(vendorId) {
      return devStore.vendors.update(vendorId, { is_verified: true });
    },

    getAllWithUsers() {
      return store.vendors.map((v) => ({
        ...v,
        users: findUser(v.id),
      }));
    },
  },

  products: {
    getAll() {
      return [...store.products].sort((a, b) =>
        a.category.localeCompare(b.category) || a.name.localeCompare(b.name)
      );
    },
  },

  vendorProducts: {
    getByVendor(vendorId, { availableOnly = false } = {}) {
      let items = store.vendor_products.filter((vp) => vp.vendor_id === vendorId);
      if (availableOnly) items = items.filter((vp) => vp.is_available);
      return items.map(enrichVendorProduct);
    },

    upsert(vendorId, item) {
      let vp = store.vendor_products.find(
        (v) => v.vendor_id === vendorId && v.product_id === item.product_id
      );
      const row = {
        vendor_id: vendorId,
        product_id: item.product_id,
        custom_name: item.custom_name || null,
        is_available: item.is_available ?? false,
        price_per_unit: item.price_per_unit ?? null,
        updated_at: new Date().toISOString(),
      };
      if (vp) {
        Object.assign(vp, row);
      } else {
        vp = { id: id(), ...row };
        store.vendor_products.push(vp);
      }
      return vp;
    },
  },

  chats: {
    listForUser(userId, userType) {
      let chats = store.chats;
      if (userType === 'customer') chats = chats.filter((c) => c.customer_id === userId);
      else if (userType === 'vendor') chats = chats.filter((c) => c.vendor_id === userId);

      return chats.map((chat) => {
        const customer = findUser(chat.customer_id);
        const vendor = findVendor(chat.vendor_id);
        const msgs = store.messages
          .filter((m) => m.chat_id === chat.id)
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        return {
          ...chat,
          customer,
          vendor: vendor ? { id: vendor.id, users: vendor.users } : null,
          vendor_name: vendor?.users?.name,
          customer_name: customer?.name,
          last_message: msgs[0] || null,
        };
      }).sort((a, b) => {
        const aTime = a.last_message?.created_at || a.created_at;
        const bTime = b.last_message?.created_at || b.created_at;
        return new Date(bTime) - new Date(aTime);
      });
    },

    findByParticipants(customerId, vendorId) {
      return store.chats.find((c) => c.customer_id === customerId && c.vendor_id === vendorId) || null;
    },

    findById(chatId) {
      return store.chats.find((c) => c.id === chatId) || null;
    },

    create(customerId, vendorId) {
      const chat = {
        id: id(),
        customer_id: customerId,
        vendor_id: vendorId,
        created_at: new Date().toISOString(),
      };
      store.chats.push(chat);
      return chat;
    },
  },

  messages: {
    list(chatId, page = 1, limit = 50) {
      const all = store.messages
        .filter((m) => m.chat_id === chatId)
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      const total = all.length;
      const offset = (page - 1) * limit;
      const messages = all.slice(offset, offset + limit);
      return { messages, total, page, hasMore: offset + limit < total };
    },

    create(chatId, senderId, content) {
      const message = {
        id: id(),
        chat_id: chatId,
        sender_id: senderId,
        content,
        created_at: new Date().toISOString(),
      };
      store.messages.push(message);
      return message;
    },
  },

  orders: {
    create({ customer_id, vendor_id, chat_id, notes }) {
      const order = {
        id: id(),
        customer_id,
        vendor_id,
        chat_id,
        status: 'pending',
        notes: notes || null,
        created_at: new Date().toISOString(),
        delivered_at: null,
      };
      store.orders.push(order);
      return order;
    },

    findById(orderId) {
      return store.orders.find((o) => o.id === orderId) || null;
    },

    update(orderId, fields) {
      const order = store.orders.find((o) => o.id === orderId);
      if (!order) return null;
      Object.assign(order, fields);
      return order;
    },

    history(userId, userType) {
      let orders = store.orders;
      if (userType === 'customer') orders = orders.filter((o) => o.customer_id === userId);
      else if (userType === 'vendor') orders = orders.filter((o) => o.vendor_id === userId);

      return orders
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((order) => ({
          ...order,
          customer: findUser(order.customer_id),
          vendor: findVendor(order.vendor_id)
            ? { id: order.vendor_id, users: findUser(order.vendor_id) }
            : null,
        }));
    },

    adminList(statusFilter) {
      let orders = store.orders;
      if (statusFilter) orders = orders.filter((o) => o.status === statusFilter);
      return orders
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((order) => ({
          ...order,
          customer: findUser(order.customer_id),
          vendor: { id: order.vendor_id, users: findUser(order.vendor_id) },
        }));
    },
  },

  billing: {
    getPlan(customerId) {
      return store.customer_plans.find((p) => p.customer_id === customerId) || null;
    },

    upsertPlan(customerId, data) {
      let plan = store.customer_plans.find((p) => p.customer_id === customerId);
      if (plan) {
        Object.assign(plan, data);
      } else {
        plan = { id: id(), customer_id: customerId, orders_this_month: 0, ...data };
        store.customer_plans.push(plan);
      }
      return plan;
    },

    incrementOrders(customerId) {
      const plan = devStore.billing.getPlan(customerId);
      if (plan) {
        plan.orders_this_month += 1;
        return plan;
      }
      return devStore.billing.upsertPlan(customerId, {
        plan_type: 'pay_per_order',
        orders_this_month: 1,
      });
    },

    addTransaction(data) {
      const tx = { id: id(), created_at: new Date().toISOString(), ...data };
      store.transactions.push(tx);
      return tx;
    },

    resetMonthlyCounts() {
      store.customer_plans.forEach((p) => { p.orders_this_month = 0; });
    },

    getRevenueStats() {
      const monthlyPlans = store.customer_plans.filter((p) => p.plan_type === 'monthly');
      const payPerOrderPlans = store.customer_plans.filter((p) => p.plan_type === 'pay_per_order');
      return {
        monthlyPlans,
        payPerOrderPlans,
        transactions: [...store.transactions],
      };
    },
  },
};
