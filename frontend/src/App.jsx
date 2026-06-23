import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import PhoneOTPLogin from './pages/PhoneOTPLogin';
import RoleSelect from './pages/RoleSelect';
import CustomerHome from './pages/customer/Home';
import VendorDetail from './pages/customer/VendorDetail';
import CustomerChat from './pages/customer/Chat';
import CustomerChats from './pages/customer/Chats';
import CustomerOrders from './pages/customer/Orders';
import CustomerAccount from './pages/customer/Account';
import VendorInventory from './pages/vendor/Inventory';
import VendorAvailability from './pages/vendor/Availability';
import VendorChats from './pages/vendor/Chats';
import VendorChat from './pages/vendor/Chat';
import VendorEarnings from './pages/vendor/Earnings';
import AdminPanel from './pages/admin/AdminPanel';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.user_type)) {
    const redirect =
      user.user_type === 'vendor' ? '/vendor' :
      user.user_type === 'admin' ? '/admin' : '/customer';
    return <Navigate to={redirect} replace />;
  }

  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  const defaultRoute = user
    ? user.user_type === 'vendor' ? '/vendor'
    : user.user_type === 'admin' ? '/admin'
    : '/customer'
    : '/login';

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={defaultRoute} replace /> : <PhoneOTPLogin />} />
      <Route path="/role-select" element={<RoleSelect />} />

      <Route path="/customer" element={<ProtectedRoute roles={['customer']}><CustomerHome /></ProtectedRoute>} />
      <Route path="/customer/vendor/:id" element={<ProtectedRoute roles={['customer']}><VendorDetail /></ProtectedRoute>} />
      <Route path="/customer/chat/:chatId" element={<ProtectedRoute roles={['customer']}><CustomerChat /></ProtectedRoute>} />
      <Route path="/customer/orders" element={<ProtectedRoute roles={['customer']}><CustomerOrders /></ProtectedRoute>} />
      <Route path="/customer/chats" element={<ProtectedRoute roles={['customer']}><CustomerChats /></ProtectedRoute>} />
      <Route path="/customer/account" element={<ProtectedRoute roles={['customer']}><CustomerAccount /></ProtectedRoute>} />

      <Route path="/vendor" element={<ProtectedRoute roles={['vendor']}><VendorInventory /></ProtectedRoute>} />
      <Route path="/vendor/availability" element={<ProtectedRoute roles={['vendor']}><VendorAvailability /></ProtectedRoute>} />
      <Route path="/vendor/chats" element={<ProtectedRoute roles={['vendor']}><VendorChats /></ProtectedRoute>} />
      <Route path="/vendor/chat/:chatId" element={<ProtectedRoute roles={['vendor']}><VendorChat /></ProtectedRoute>} />
      <Route path="/vendor/earnings" element={<ProtectedRoute roles={['vendor']}><VendorEarnings /></ProtectedRoute>} />

      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to={defaultRoute} replace />} />
    </Routes>
  );
}

export default function App() {
  return <AppRoutes />;
}
