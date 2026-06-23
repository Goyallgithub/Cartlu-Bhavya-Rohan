import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import ProductToggle from '../../components/ProductToggle';
import { api } from '../../lib/api';

export default function VendorInventory() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.getProducts(), api.getMyVendor()])
      .then(([{ products }, vendorData]) => {
        const inv = products.map((p) => {
          const existing = vendorData.products?.find((vp) => vp.product_id === p.id);
          return {
            product_id: p.id,
            name: p.name,
            is_available: existing?.is_available || false,
            price_per_unit: existing?.price_per_unit || null,
          };
        });
        setInventory(inv);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const updateItem = (index, updated) => {
    setInventory((prev) => prev.map((item, i) => (i === index ? updated : item)));
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.updateVendorProducts(
        inventory.map(({ product_id, is_available, price_per_unit }) => ({
          product_id,
          is_available,
          price_per_unit,
        }))
      );
      alert('Inventory saved!');
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout role="vendor">
      <BottomNav role="vendor" />
      <div className="p-4 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold">Today's inventory</h2>
          <button
            onClick={save}
            disabled={saving}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        {loading ? (
          <p className="text-center text-gray-400 py-8">Loading products...</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {inventory.map((item, i) => (
              <ProductToggle key={item.product_id} product={item} onChange={(u) => updateItem(i, u)} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
