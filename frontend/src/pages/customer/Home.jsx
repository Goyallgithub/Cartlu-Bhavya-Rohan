import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import VendorCard from '../../components/VendorCard';
import { api } from '../../lib/api';
import { useLocation } from '../../hooks/useLocation';

export default function CustomerHome() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { lat, lng, error: locError, loading: locLoading } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (lat == null || lng == null) return;
    setLoading(true);
    api.getNearbyVendors(lat, lng, 5, search || undefined)
      .then(({ vendors: v }) => setVendors(v))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [lat, lng, search]);

  return (
    <Layout role="customer">
      <BottomNav role="customer" />
      <div className="p-4 space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Nearby vendors</h2>
          {locError && <p className="text-xs text-amber-600 mt-1">{locError}</p>}
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product (e.g. tomato)"
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
        />

        {locLoading || loading ? (
          <p className="text-center text-gray-400 py-8">Finding vendors near you...</p>
        ) : vendors.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-4xl mb-3">🥕</p>
            <p className="font-medium text-gray-700">No vendors nearby</p>
            <p className="text-sm text-gray-500 mt-1">Try expanding your search or check back later</p>
          </div>
        ) : (
          <div className="space-y-3">
            {vendors.map((v) => (
              <VendorCard key={v.id} vendor={v} onClick={() => navigate(`/customer/vendor/${v.id}`)} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
