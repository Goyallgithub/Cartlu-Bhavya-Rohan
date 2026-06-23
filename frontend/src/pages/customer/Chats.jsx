import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import { api } from '../../lib/api';

export default function CustomerChats() {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.getChats()
      .then(({ chats: c }) => setChats(c))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout role="customer">
      <BottomNav role="customer" />
      <div className="p-4 space-y-4">
        <h2 className="text-lg font-semibold">Your chats</h2>

        {loading ? (
          <p className="text-center text-gray-400 py-8">Loading...</p>
        ) : chats.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-4xl mb-3">💬</p>
            <p className="font-medium text-gray-700">No chats yet</p>
            <p className="text-sm text-gray-500 mt-1">Find a vendor and start a conversation</p>
          </div>
        ) : (
          <div className="space-y-2">
            {chats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => navigate(`/customer/chat/${chat.id}`)}
                className="w-full text-left bg-white rounded-xl p-4 border border-gray-100"
              >
                <p className="font-medium text-sm">{chat.vendor_name || 'Vendor'}</p>
                {chat.last_message && (
                  <p className="text-sm text-gray-500 truncate mt-1">{chat.last_message.content}</p>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
