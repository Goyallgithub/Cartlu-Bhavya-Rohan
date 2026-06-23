import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import { api } from '../../lib/api';

export default function VendorAvailability() {
  const [isActive, setIsActive] = useState(true);
  const [hoursStart, setHoursStart] = useState('06:00');
  const [hoursEnd, setHoursEnd] = useState('20:00');
  const [upiId, setUpiId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getMyVendor()
      .then(({ vendor }) => {
        setIsActive(vendor.is_active);
        setHoursStart(vendor.operating_hours_start?.slice(0, 5) || '06:00');
        setHoursEnd(vendor.operating_hours_end?.slice(0, 5) || '20:00');
        setUpiId(vendor.upi_id || '');
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.updateVendorProfile({
        operating_hours_start: hoursStart,
        operating_hours_end: hoursEnd,
        upi_id: upiId,
        is_active: isActive,
      });
      alert('Availability updated!');
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout role="vendor">
      <BottomNav role="vendor" />
      <div className="p-4 space-y-6">
        <h2 className="text-lg font-semibold">Availability</h2>

        {loading ? (
          <p className="text-center text-gray-400 py-8">Loading...</p>
        ) : (
          <>
            <div className="bg-white rounded-xl p-6 border border-gray-100 text-center">
              <p className="text-sm text-gray-500 mb-4">I'm open today</p>
              <button
                onClick={() => setIsActive(!isActive)}
                className={`relative w-20 h-10 rounded-full mx-auto transition-colors ${isActive ? 'bg-green-500' : 'bg-gray-300'}`}
              >
                <span
                  className={`absolute top-1 w-8 h-8 bg-white rounded-full shadow transition-transform ${isActive ? 'translate-x-10' : 'translate-x-1'}`}
                />
              </button>
              <p className={`mt-3 font-medium ${isActive ? 'text-green-600' : 'text-gray-500'}`}>
                {isActive ? 'Open for orders' : 'Closed today'}
              </p>
            </div>

            <div className="bg-white rounded-xl p-4 border border-gray-100 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Opening time</label>
                <input
                  type="time"
                  value={hoursStart}
                  onChange={(e) => setHoursStart(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Closing time</label>
                <input
                  type="time"
                  value={hoursEnd}
                  onChange={(e) => setHoursEnd(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">UPI ID</label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@upi"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              onClick={save}
              disabled={saving}
              className="w-full bg-primary text-white py-3 rounded-lg font-medium"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </>
        )}
      </div>
    </Layout>
  );
}
