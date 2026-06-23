import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import { api } from '../../lib/api';

export default function VendorEarnings() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getOrderHistory()
      .then(({ orders: o }) => setOrders(o))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const today = new Date().toDateString();
  const deliveredToday = orders.filter(
    (o) => o.status === 'delivered' && new Date(o.delivered_at).toDateString() === today
  );
  const totalDelivered = orders.filter((o) => o.status === 'delivered').length;

  return (
    <Layout role="vendor">
      <BottomNav role="vendor" />
      <div className="p-4 space-y-4">
        <h2 className="text-lg font-semibold">Earnings summary</h2>

        {loading ? (
          <p className="text-center text-gray-400 py-8">Loading...</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-xl p-4 border border-gray-100 text-center">
                <p className="text-2xl font-bold text-primary">{deliveredToday.length}</p>
                <p className="text-xs text-gray-500 mt-1">Delivered today</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-gray-100 text-center">
                <p className="text-2xl font-bold text-gray-900">{totalDelivered}</p>
                <p className="text-xs text-gray-500 mt-1">Total delivered</p>
              </div>
            </div>

            <div className="bg-primary-50 rounded-xl p-4">
              <p className="text-sm font-medium">Payment note</p>
              <p className="text-xs text-gray-600 mt-1">
                CartLu does not process payments. Customers pay you directly via cash or UPI. CartLu charges customers a small platform fee on delivered orders.
              </p>
            </div>

            <div>
              <h3 className="font-medium text-sm mb-2">Recent deliveries</h3>
              {orders.filter((o) => o.status === 'delivered').slice(0, 10).length === 0 ? (
                <p className="text-sm text-gray-500">No deliveries yet</p>
              ) : (
                <div className="space-y-2">
                  {orders.filter((o) => o.status === 'delivered').slice(0, 10).map((order) => (
                    <div key={order.id} className="bg-white rounded-lg p-3 border border-gray-100 text-sm">
                      <div className="flex justify-between">
                        <span>{order.customer?.name || 'Customer'}</span>
                        <span className="text-gray-400 text-xs">
                          {new Date(order.delivered_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
