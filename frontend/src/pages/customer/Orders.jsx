import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../lib/api';

export default function CustomerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.getOrderHistory()
      .then(({ orders: o }) => setOrders(o))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout role="customer">
      <BottomNav role="customer" />
      <div className="p-4 space-y-4">
        <h2 className="text-lg font-semibold">Your orders</h2>

        {loading ? (
          <p className="text-center text-gray-400 py-8">Loading...</p>
        ) : orders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-4xl mb-3">📦</p>
            <p className="font-medium text-gray-700">No orders yet</p>
            <p className="text-sm text-gray-500 mt-1">Chat with a vendor to place your first order</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-xl p-4 border border-gray-100 cursor-pointer"
                onClick={() => order.chat_id && navigate(`/customer/chat/${order.chat_id}`)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-sm">{order.vendor?.users?.name || 'Vendor'}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                {order.notes && <p className="text-xs text-gray-500 mt-2">{order.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
