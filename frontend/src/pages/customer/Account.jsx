import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import { api } from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';

export default function CustomerAccount() {
  const [planData, setPlanData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const { user, logout } = useAuth();

  useEffect(() => {
    api.getBillingPlan()
      .then(setPlanData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const upgrade = async () => {
    setUpgrading(true);
    try {
      const data = await api.upgradePlan();
      setPlanData(data);
    } catch (err) {
      alert(err.message);
    } finally {
      setUpgrading(false);
    }
  };

  const plan = planData?.plan;
  const constants = planData?.constants;

  return (
    <Layout role="customer">
      <BottomNav role="customer" />
      <div className="p-4 space-y-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100">
          <h2 className="font-semibold">{user?.name}</h2>
          <p className="text-sm text-gray-500">{user?.phone}</p>
        </div>

        <div className="bg-white rounded-xl p-4 border border-gray-100">
          <h3 className="font-semibold mb-3">Your plan</h3>
          {loading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : (
            <>
              <p className="text-sm">
                Current: <span className="font-medium capitalize">{plan?.plan_type?.replace('_', ' ')}</span>
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Orders this month: {plan?.orders_this_month || 0}
                {plan?.plan_type === 'monthly' && constants && ` / ${constants.monthlyIncludedOrders} included`}
              </p>

              {plan?.plan_type !== 'monthly' && constants && (
                <div className="mt-4 p-3 bg-primary-50 rounded-lg">
                  <p className="text-sm font-medium">Upgrade to Monthly — ₹{constants.monthlyFee}/mo</p>
                  <p className="text-xs text-gray-600 mt-1">{constants.monthlyIncludedOrders} orders included, then ₹{constants.perOrderFee}/order</p>
                  <button
                    onClick={upgrade}
                    disabled={upgrading}
                    className="mt-3 w-full bg-primary text-white py-2 rounded-lg text-sm font-medium"
                  >
                    {upgrading ? 'Upgrading...' : 'Upgrade now'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <button
          onClick={logout}
          className="w-full text-red-600 py-3 text-sm font-medium"
        >
          Log out
        </button>
      </div>
    </Layout>
  );
}
