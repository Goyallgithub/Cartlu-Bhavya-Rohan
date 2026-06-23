import { Link } from 'react-router-dom';

export default function BottomNav({ role }) {
  const customerLinks = [
    { to: '/customer', label: 'Home', icon: '🏠' },
    { to: '/customer/orders', label: 'Orders', icon: '📦' },
    { to: '/customer/chats', label: 'Chats', icon: '💬' },
    { to: '/customer/account', label: 'Account', icon: '👤' },
  ];

  const vendorLinks = [
    { to: '/vendor', label: 'Inventory', icon: '🥬' },
    { to: '/vendor/availability', label: 'Open', icon: '🟢' },
    { to: '/vendor/chats', label: 'Inbox', icon: '💬' },
    { to: '/vendor/earnings', label: 'Earnings', icon: '💰' },
  ];

  const links = role === 'vendor' ? vendorLinks : customerLinks;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
      <div className="max-w-md mx-auto flex justify-around py-2">
        {links.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="flex flex-col items-center text-xs text-gray-600 hover:text-primary px-2"
          >
            <span className="text-lg">{link.icon}</span>
            <span>{link.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
