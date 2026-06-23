import { Router } from 'express';
import { isDevMode, devStore } from '../db/devStore.js';
import { supabase } from '../db/supabase.js';
import { requireAuth, requireVendor } from '../middleware/auth.js';
import { haversineDistance, isWithinOperatingHours } from '../services/haversine.js';

const router = Router();

function formatVendorProducts(vendorId, { availableOnly = false } = {}) {
  return devStore.vendorProducts.getByVendor(vendorId, { availableOnly }).map((vp) => ({
    id: vp.id,
    product_id: vp.products?.id,
    name: vp.custom_name || vp.products?.name,
    category: vp.products?.category,
    unit: vp.products?.unit || 'kg',
    is_available: vp.is_available,
    price_per_unit: vp.price_per_unit,
  }));
}

router.get('/nearby', async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const radius = parseFloat(req.query.radius) || 5;
    const productFilter = req.query.product?.toLowerCase();

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ error: 'lat and lng are required' });
    }

    if (isDevMode) {
      const now = new Date();
      const nearby = [];

      for (const vendor of devStore.vendors.getVerifiedActive()) {
        const vLat = vendor.users?.location_lat;
        const vLng = vendor.users?.location_lng;
        if (vLat == null || vLng == null) continue;

        const distance = haversineDistance(lat, lng, vLat, vLng);
        if (distance > radius) continue;
        if (!isDevMode && !isWithinOperatingHours(vendor.operating_hours_start, vendor.operating_hours_end, now)) continue;

        const availableProducts = formatVendorProducts(vendor.id, { availableOnly: true }).map((p) => ({
          id: p.id,
          name: p.name,
          price_per_unit: p.price_per_unit,
          unit: p.unit,
        }));

        if (productFilter && !availableProducts.some((p) => p.name?.toLowerCase().includes(productFilter))) {
          continue;
        }

        nearby.push({
          id: vendor.id,
          name: vendor.users.name,
          phone: vendor.users.phone,
          address: vendor.users.address,
          location_lat: vLat,
          location_lng: vLng,
          distance: Math.round(distance * 100) / 100,
          operating_hours_start: vendor.operating_hours_start,
          operating_hours_end: vendor.operating_hours_end,
          rating: vendor.rating,
          upi_id: vendor.upi_id,
          top_products: availableProducts.slice(0, 3),
        });
      }

      nearby.sort((a, b) => a.distance - b.distance);
      return res.json({ vendors: nearby });
    }

    const { data: vendors, error } = await supabase
      .from('vendors')
      .select(`*, users!inner(id, name, phone, location_lat, location_lng, address)`)
      .eq('is_verified', true)
      .eq('is_active', true);

    if (error) return res.status(500).json({ error: error.message });

    const now = new Date();
    const nearby = [];

    for (const vendor of vendors || []) {
      const vLat = vendor.users.location_lat;
      const vLng = vendor.users.location_lng;
      if (vLat == null || vLng == null) continue;

      const distance = haversineDistance(lat, lng, vLat, vLng);
      if (distance > radius) continue;
      if (!isWithinOperatingHours(vendor.operating_hours_start, vendor.operating_hours_end, now)) continue;

      const { data: products } = await supabase
        .from('vendor_products')
        .select(`id, custom_name, is_available, price_per_unit, products(id, name, category, unit)`)
        .eq('vendor_id', vendor.id)
        .eq('is_available', true)
        .limit(10);

      const availableProducts = (products || []).map((vp) => ({
        id: vp.id,
        name: vp.custom_name || vp.products?.name,
        price_per_unit: vp.price_per_unit,
        unit: vp.products?.unit,
      }));

      if (productFilter && !availableProducts.some((p) => p.name?.toLowerCase().includes(productFilter))) continue;

      nearby.push({
        id: vendor.id,
        name: vendor.users.name,
        phone: vendor.users.phone,
        address: vendor.users.address,
        location_lat: vLat,
        location_lng: vLng,
        distance: Math.round(distance * 100) / 100,
        operating_hours_start: vendor.operating_hours_start,
        operating_hours_end: vendor.operating_hours_end,
        rating: vendor.rating,
        upi_id: vendor.upi_id,
        top_products: availableProducts.slice(0, 3),
      });
    }

    nearby.sort((a, b) => a.distance - b.distance);
    res.json({ vendors: nearby });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function vendorDetailResponse(vendor) {
  return {
    vendor: {
      id: vendor.id,
      name: vendor.users.name,
      phone: vendor.users.phone,
      address: vendor.users.address,
      location_lat: vendor.users.location_lat,
      location_lng: vendor.users.location_lng,
      operating_hours_start: vendor.operating_hours_start,
      operating_hours_end: vendor.operating_hours_end,
      rating: vendor.rating,
      upi_id: vendor.upi_id,
      is_verified: vendor.is_verified,
      is_active: vendor.is_active,
    },
    products: formatVendorProducts(vendor.id),
  };
}

router.get('/me', requireAuth, requireVendor, async (req, res) => {
  try {
    if (isDevMode) {
      const vendor = devStore.vendors.findById(req.user.id);
      if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
      return res.json(vendorDetailResponse(vendor));
    }

    const { data: vendor, error } = await supabase
      .from('vendors')
      .select(`*, users!inner(id, name, phone, location_lat, location_lng, address)`)
      .eq('id', req.user.id)
      .single();

    if (error) return res.status(404).json({ error: 'Vendor not found' });

    const { data: products } = await supabase
      .from('vendor_products')
      .select(`id, custom_name, is_available, price_per_unit, updated_at, products(id, name, category, unit)`)
      .eq('vendor_id', vendor.id);

    res.json({
      vendor: {
        id: vendor.id,
        name: vendor.users.name,
        phone: vendor.users.phone,
        address: vendor.users.address,
        location_lat: vendor.users.location_lat,
        location_lng: vendor.users.location_lng,
        operating_hours_start: vendor.operating_hours_start,
        operating_hours_end: vendor.operating_hours_end,
        rating: vendor.rating,
        upi_id: vendor.upi_id,
        is_verified: vendor.is_verified,
        is_active: vendor.is_active,
      },
      products: (products || []).map((vp) => ({
        id: vp.id,
        product_id: vp.products?.id,
        name: vp.custom_name || vp.products?.name,
        category: vp.products?.category,
        unit: vp.products?.unit || 'kg',
        is_available: vp.is_available,
        price_per_unit: vp.price_per_unit,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    if (isDevMode) {
      const vendor = devStore.vendors.findById(req.params.id);
      if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
      return res.json(vendorDetailResponse(vendor));
    }

    const { data: vendor, error } = await supabase
      .from('vendors')
      .select(`*, users!inner(id, name, phone, location_lat, location_lng, address)`)
      .eq('id', req.params.id)
      .single();

    if (error) return res.status(404).json({ error: 'Vendor not found' });

    const { data: products } = await supabase
      .from('vendor_products')
      .select(`id, custom_name, is_available, price_per_unit, updated_at, products(id, name, category, unit)`)
      .eq('vendor_id', vendor.id);

    res.json({
      vendor: {
        id: vendor.id,
        name: vendor.users.name,
        phone: vendor.users.phone,
        address: vendor.users.address,
        location_lat: vendor.users.location_lat,
        location_lng: vendor.users.location_lng,
        operating_hours_start: vendor.operating_hours_start,
        operating_hours_end: vendor.operating_hours_end,
        rating: vendor.rating,
        upi_id: vendor.upi_id,
        is_verified: vendor.is_verified,
        is_active: vendor.is_active,
      },
      products: (products || []).map((vp) => ({
        id: vp.id,
        product_id: vp.products?.id,
        name: vp.custom_name || vp.products?.name,
        category: vp.products?.category,
        unit: vp.products?.unit || 'kg',
        is_available: vp.is_available,
        price_per_unit: vp.price_per_unit,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/profile', requireAuth, requireVendor, async (req, res) => {
  try {
    const { name, operating_hours_start, operating_hours_end, upi_id, location_lat, location_lng, address, is_active } = req.body;

    if (isDevMode) {
      if (name) devStore.users.update(req.user.id, { name, location_lat, location_lng, address });
      const vendorUpdate = {};
      if (operating_hours_start !== undefined) vendorUpdate.operating_hours_start = operating_hours_start;
      if (operating_hours_end !== undefined) vendorUpdate.operating_hours_end = operating_hours_end;
      if (upi_id !== undefined) vendorUpdate.upi_id = upi_id;
      if (is_active !== undefined) vendorUpdate.is_active = is_active;
      const vendor = devStore.vendors.update(req.user.id, vendorUpdate);
      return res.json({ vendor });
    }

    if (name) {
      await supabase.from('users').update({ name, location_lat, location_lng, address }).eq('id', req.user.id);
    }

    const vendorUpdate = {};
    if (operating_hours_start !== undefined) vendorUpdate.operating_hours_start = operating_hours_start;
    if (operating_hours_end !== undefined) vendorUpdate.operating_hours_end = operating_hours_end;
    if (upi_id !== undefined) vendorUpdate.upi_id = upi_id;
    if (is_active !== undefined) vendorUpdate.is_active = is_active;

    const { data, error } = await supabase.from('vendors').update(vendorUpdate).eq('id', req.user.id).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json({ vendor: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/products', requireAuth, requireVendor, async (req, res) => {
  try {
    const { products } = req.body;
    if (!Array.isArray(products)) {
      return res.status(400).json({ error: 'products array is required' });
    }

    if (isDevMode) {
      const results = products.map((item) => devStore.vendorProducts.upsert(req.user.id, item));
      return res.json({ products: results });
    }

    const results = [];
    for (const item of products) {
      const row = {
        vendor_id: req.user.id,
        product_id: item.product_id,
        custom_name: item.custom_name || null,
        is_available: item.is_available ?? false,
        price_per_unit: item.price_per_unit ?? null,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('vendor_products')
        .upsert(row, { onConflict: 'vendor_id,product_id' })
        .select()
        .single();

      if (error) return res.status(400).json({ error: error.message });
      results.push(data);
    }

    res.json({ products: results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
