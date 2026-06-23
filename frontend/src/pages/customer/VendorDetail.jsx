import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import { api } from '../../lib/api';

export default function VendorDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.getVendor(id)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const startChat = async () => {
    setChatLoading(true);
    try {
      const { chat } = await api.createChat(id);
      navigate(`/customer/chat/${chat.id}`);
    } catch (err) {
      alert(err.message);
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout role="customer">
        <BottomNav role="customer" />
        <p className="text-center py-12 text-gray-400">Loading...</p>
      </Layout>
    );
  }

  if (!data) {
    return (
      <Layout role="customer">
        <BottomNav role="customer" />
        <p className="text-center py-12 text-gray-400">Vendor not found</p>
      </Layout>
    );
  }

  const { vendor, products } = data;
  const available = products.filter((p) => p.is_available);

  return (
    <Layout role="customer">
      <BottomNav role="customer" />
      <div className="p-4 space-y-4">
        <button onClick={() => navigate(-1)} className="text-sm text-primary">← Back</button>

        <div className="bg-white rounded-xl p-4 border border-gray-100">
          <h2 className="text-xl font-bold">{vendor.name}</h2>
          <p className="text-sm text-gray-500 mt-1">{vendor.address || 'Delhi'}</p>
          {vendor.operating_hours_start && (
            <p className="text-sm text-green-600 mt-2">
              Open {vendor.operating_hours_start?.slice(0, 5)} – {vendor.operating_hours_end?.slice(0, 5)}
            </p>
          )}
          {vendor.upi_id && (
            <p className="text-xs text-gray-400 mt-2">UPI: {vendor.upi_id}</p>
          )}
        </div>

        <div>
          <h3 className="font-semibold mb-3">Available today ({available.length})</h3>
          {available.length === 0 ? (
            <p className="text-sm text-gray-500">No products available right now</p>
          ) : (
            <div className="space-y-2">
              {available.map((p) => (
                <div key={p.id} className="bg-white rounded-lg p-3 flex justify-between border border-gray-100">
                  <span className="font-medium text-sm">{p.name}</span>
                  <span className="text-sm text-primary">
                    {p.price_per_unit ? `₹${p.price_per_unit}/${p.unit}` : 'Ask price'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={startChat}
          disabled={chatLoading || !vendor.is_verified}
          className="w-full bg-primary text-white py-3 rounded-lg font-medium disabled:opacity-50"
        >
          {chatLoading ? 'Starting chat...' : vendor.is_verified ? 'Chat with vendor' : 'Vendor pending verification'}
        </button>
      </div>
    </Layout>
  );
}
