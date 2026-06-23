import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';
import StatusBadge from '../../components/StatusBadge';

export default function AdminPanel() {
  const [tab, setTab] = useState('vendors');
  const [vendors, setVendors] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const { logout } = useAuth();

  const loadVendors = () => api.getAdminVendors().then(({ vendors: v }) => setVendors(v));
  const loadRevenue = () => api.getAdminRevenue().then(setRevenue);
  const loadOrders = () => api.getAdminOrders(statusFilter || undefined).then(({ orders: o }) => setOrders(o));

  useEffect(() => {
    setLoading(true);
    Promise.all([loadVendors(), loadRevenue(), loadOrders()])
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const verify = async (id) => {
    try {
      await api.verifyVendor(id);
      await loadVendors();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-xl font-bold text-primary">CartLu Admin</h1>
          <button onClick={logout} className="text-sm text-red-600">Log out</button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-4">
        <div className="flex gap-2 mb-6">
          {['vendors', 'revenue', 'orders'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${
                tab === t ? 'bg-primary text-white' : 'bg-white text-gray-600 border'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-center text-gray-400 py-12">Loading...</p>
        ) : tab === 'vendors' ? (
          <div className="space-y-3">
            <h2 className="font-semibold">Vendor verification queue</h2>
            {vendors.filter((v) => !v.is_verified).length === 0 ? (
              <p className="text-sm text-gray-500">All vendors verified</p>
            ) : (
              vendors.filter((v) => !v.is_verified).map((v) => (
                <div key={v.id} className="bg-white rounded-xl p-4 border flex justify-between items-center">
                  <div>
                    <p className="font-medium">{v.users?.name}</p>
                    <p className="text-sm text-gray-500">{v.users?.phone}</p>
                  </div>
                  <button
                    onClick={() => verify(v.id)}
                    className="bg-green-500 text-white px-4 py-2 rounded-lg text-sm"
                  >
                    Verify
                  </button>
                </div>
              ))
            )}
            <h2 className="font-semibold mt-6">All vendors</h2>
            {vendors.map((v) => (
              <div key={v.id} className="bg-white rounded-xl p-4 border flex justify-between items-center">
                <div>
                  <p className="font-medium">{v.users?.name}</p>
                  <p className="text-sm text-gray-500">{v.users?.phone}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded ${v.is_verified ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                  {v.is_verified ? 'Verified' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        ) : tab === 'revenue' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white rounded-xl p-4 border text-center">
                <p className="text-2xl font-bold text-primary">{revenue?.totalSubscribers || 0}</p>
                <p className="text-xs text-gray-500">Monthly subscribers</p>
              </div>
              <div className="bg-white rounded-xl p-4 border text-center">
                <p className="text-2xl font-bold">{revenue?.payPerOrderCount || 0}</p>
                <p className="text-xs text-gray-500">Pay-per-order</p>
              </div>
              <div className="bg-white rounded-xl p-4 border text-center">
                <p className="text-2xl font-bold">₹{revenue?.mrr || 0}</p>
                <p className="text-xs text-gray-500">MRR</p>
              </div>
            </div>
            <div className="bg-white rounded-xl p-4 border">
              <p className="font-medium">Transaction revenue: ₹{revenue?.totalTransactionRevenue || 0}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="en_route">En Route</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <div className="space-y-2">
              {orders.map((order) => (
                <div key={order.id} className="bg-white rounded-xl p-4 border flex justify-between items-center">
                  <div>
                    <p className="font-medium text-sm">{order.customer?.name} → {order.vendor?.users?.name}</p>
                    <p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
