import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';

export default function RoleSelect() {
  const [name, setName] = useState('');
  const [userType, setUserType] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { completeProfile } = useAuth();
  const { lat, lng } = useLocation();
  const navigate = useNavigate();

  const submit = async () => {
    if (!name.trim() || !userType) return;
    setLoading(true);
    setError('');
    try {
      await completeProfile({
        name: name.trim(),
        user_type: userType,
        location_lat: lat,
        location_lng: lng,
      });
      navigate(userType === 'vendor' ? '/vendor' : '/customer');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome to CartLu</h1>
          <p className="text-gray-500 mt-2">Tell us a bit about yourself</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Your name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setUserType('customer')}
              className={`p-4 rounded-xl border-2 text-left transition-colors ${
                userType === 'customer' ? 'border-primary bg-primary-50' : 'border-gray-200'
              }`}
            >
              <span className="text-2xl">🛒</span>
              <p className="font-medium mt-2 text-sm">Buy vegetables</p>
            </button>
            <button
              onClick={() => setUserType('vendor')}
              className={`p-4 rounded-xl border-2 text-left transition-colors ${
                userType === 'vendor' ? 'border-primary bg-primary-50' : 'border-gray-200'
              }`}
            >
              <span className="text-2xl">🥬</span>
              <p className="font-medium mt-2 text-sm">Sell vegetables</p>
            </button>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            onClick={submit}
            disabled={loading || !name.trim() || !userType}
            className="w-full bg-primary text-white py-3 rounded-lg font-medium disabled:opacity-50"
          >
            {loading ? 'Setting up...' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
