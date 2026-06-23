import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../hooks/useAuth';

export default function PhoneOTPLogin() {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { loginWithOtp } = useAuth();
  const navigate = useNavigate();

  const sendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.sendOtp(phone);
      setStep('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await loginWithOtp(phone, otp);
      if (result.isNewUser || !result.user) {
        navigate('/role-select');
      } else if (result.user.user_type === 'customer') {
        navigate('/customer');
      } else if (result.user.user_type === 'vendor') {
        navigate('/vendor');
      } else if (result.user.user_type === 'admin') {
        navigate('/admin');
      }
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
          <h1 className="text-3xl font-bold text-primary">CartLu</h1>
          <p className="text-gray-500 mt-2">Fresh fruits & vegetables from your neighbourhood</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="mb-4 p-3 bg-primary-50 rounded-lg text-sm text-primary-800">
            <strong>Dev mode:</strong> any phone number works. Use OTP <code className="font-mono font-bold">123456</code>
          </div>
          {step === 'phone' ? (
            <form onSubmit={sendOtp}>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone number</label>
              <div className="flex gap-2 mb-4">
                <span className="flex items-center px-3 bg-gray-100 rounded-lg text-sm text-gray-600">+91</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2.5 text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading || phone.length < 10}
                className="w-full bg-primary text-white py-3 rounded-lg font-medium disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={verifyOtp}>
              <label className="block text-sm font-medium text-gray-700 mb-2">Enter OTP</label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit OTP"
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm mb-4 tracking-widest text-center text-lg"
                required
              />
              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="w-full bg-primary text-white py-3 rounded-lg font-medium disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="w-full mt-2 text-sm text-gray-500 py-2"
              >
                Change phone number
              </button>
            </form>
          )}

          {error && (
            <p className="mt-4 text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>
          )}
        </div>
      </div>
    </div>
  );
}
