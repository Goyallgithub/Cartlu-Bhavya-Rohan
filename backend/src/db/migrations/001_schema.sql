-- CartLu Database Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table (linked to auth.users)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text UNIQUE NOT NULL,
  name text,
  user_type text CHECK (user_type IN ('vendor', 'customer', 'admin')) NOT NULL,
  location_lat float,
  location_lng float,
  address text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_user_type ON users(user_type);
CREATE INDEX IF NOT EXISTS idx_users_location ON users(location_lat, location_lng);

-- Vendors
CREATE TABLE IF NOT EXISTS vendors (
  id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  operating_hours_start time,
  operating_hours_end time,
  upi_id text,
  is_verified boolean DEFAULT false,
  is_active boolean DEFAULT true,
  rating float DEFAULT 0,
  id_proof_url text
);

CREATE INDEX IF NOT EXISTS idx_vendors_verified_active ON vendors(is_verified, is_active);

-- Products master list
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text,
  unit text DEFAULT 'kg'
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

-- Vendor products
CREATE TABLE IF NOT EXISTS vendor_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid REFERENCES vendors(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  custom_name text,
  is_available boolean DEFAULT false,
  price_per_unit float,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(vendor_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_vendor_products_vendor ON vendor_products(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_products_available ON vendor_products(vendor_id, is_available);

-- Chats
CREATE TABLE IF NOT EXISTS chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES users(id) ON DELETE CASCADE,
  vendor_id uuid REFERENCES vendors(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(customer_id, vendor_id)
);

CREATE INDEX IF NOT EXISTS idx_chats_customer ON chats(customer_id);
CREATE INDEX IF NOT EXISTS idx_chats_vendor ON chats(vendor_id);

-- Messages
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid REFERENCES chats(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES users(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chat_id, created_at);

-- Orders
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES users(id) ON DELETE CASCADE,
  vendor_id uuid REFERENCES vendors(id) ON DELETE CASCADE,
  chat_id uuid REFERENCES chats(id) ON DELETE SET NULL,
  status text CHECK (status IN ('pending', 'confirmed', 'en_route', 'delivered', 'cancelled')) DEFAULT 'pending',
  notes text,
  created_at timestamptz DEFAULT now(),
  delivered_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_vendor ON orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- Customer plans
CREATE TABLE IF NOT EXISTS customer_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  plan_type text CHECK (plan_type IN ('monthly', 'pay_per_order')) DEFAULT 'pay_per_order',
  subscription_start date,
  subscription_end date,
  orders_this_month int DEFAULT 0
);

-- Transactions
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES users(id) ON DELETE CASCADE,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  fee_amount float NOT NULL,
  plan_type text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_customer ON transactions(customer_id);

-- Enable Realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- Seed products
INSERT INTO products (name, category, unit) VALUES
  ('Tomato', 'Vegetables', 'kg'),
  ('Onion', 'Vegetables', 'kg'),
  ('Potato', 'Vegetables', 'kg'),
  ('Carrot', 'Vegetables', 'kg'),
  ('Spinach', 'Vegetables', 'bunch'),
  ('Coriander', 'Vegetables', 'bunch'),
  ('Green Chilli', 'Vegetables', 'kg'),
  ('Garlic', 'Vegetables', 'kg'),
  ('Ginger', 'Vegetables', 'kg'),
  ('Cauliflower', 'Vegetables', 'piece'),
  ('Brinjal', 'Vegetables', 'kg'),
  ('Cabbage', 'Vegetables', 'piece'),
  ('Lady Finger', 'Vegetables', 'kg'),
  ('Peas', 'Vegetables', 'kg'),
  ('Methi', 'Vegetables', 'bunch'),
  ('Beetroot', 'Vegetables', 'kg'),
  ('Radish', 'Vegetables', 'kg'),
  ('Lemon', 'Fruits', 'kg'),
  ('Banana', 'Fruits', 'dozen'),
  ('Apple', 'Fruits', 'kg'),
  ('Mango', 'Fruits', 'kg'),
  ('Papaya', 'Fruits', 'piece'),
  ('Guava', 'Fruits', 'kg'),
  ('Pomegranate', 'Fruits', 'kg')
;

-- Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can read own profile" ON users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Public can read vendor/customer names for discovery" ON users
  FOR SELECT USING (user_type IN ('vendor', 'customer'));

-- Vendors policies
CREATE POLICY "Anyone can read verified vendors" ON vendors
  FOR SELECT USING (true);
CREATE POLICY "Vendors can update own profile" ON vendors
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Vendors can insert own profile" ON vendors
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Products (public read)
CREATE POLICY "Anyone can read products" ON products
  FOR SELECT USING (true);

-- Vendor products
CREATE POLICY "Anyone can read vendor products" ON vendor_products
  FOR SELECT USING (true);
CREATE POLICY "Vendors manage own products" ON vendor_products
  FOR ALL USING (auth.uid() = vendor_id);

-- Chats
CREATE POLICY "Participants can read chats" ON chats
  FOR SELECT USING (auth.uid() = customer_id OR auth.uid() = vendor_id);
CREATE POLICY "Customers can create chats" ON chats
  FOR INSERT WITH CHECK (auth.uid() = customer_id);

-- Messages
CREATE POLICY "Chat participants can read messages" ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = messages.chat_id
      AND (chats.customer_id = auth.uid() OR chats.vendor_id = auth.uid())
    )
  );
CREATE POLICY "Chat participants can send messages" ON messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = chat_id
      AND (chats.customer_id = auth.uid() OR chats.vendor_id = auth.uid())
    )
  );

-- Orders
CREATE POLICY "Participants can read orders" ON orders
  FOR SELECT USING (auth.uid() = customer_id OR auth.uid() = vendor_id);
CREATE POLICY "Participants can create orders" ON orders
  FOR INSERT WITH CHECK (auth.uid() = customer_id OR auth.uid() = vendor_id);
CREATE POLICY "Vendors can update order status" ON orders
  FOR UPDATE USING (auth.uid() = vendor_id);

-- Customer plans
CREATE POLICY "Customers read own plan" ON customer_plans
  FOR SELECT USING (auth.uid() = customer_id);
CREATE POLICY "Customers manage own plan" ON customer_plans
  FOR ALL USING (auth.uid() = customer_id);

-- Transactions
CREATE POLICY "Customers read own transactions" ON transactions
  FOR SELECT USING (auth.uid() = customer_id);

-- Function to sync auth user on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
