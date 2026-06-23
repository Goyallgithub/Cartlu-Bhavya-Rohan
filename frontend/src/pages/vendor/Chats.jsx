import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import { api } from '../../lib/api';

export default function VendorChats() {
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
    <Layout role="vendor">
      <BottomNav role="vendor" />
      <div className="p-4 space-y-4">
        <h2 className="text-lg font-semibold">Inbox</h2>

        {loading ? (
          <p className="text-center text-gray-400 py-8">Loading...</p>
        ) : chats.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-4xl mb-3">💬</p>
            <p className="font-medium text-gray-700">No conversations yet</p>
            <p className="text-sm text-gray-500 mt-1">Customers will reach out when you're verified and open</p>
          </div>
        ) : (
          <div className="space-y-2">
            {chats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => navigate(`/vendor/chat/${chat.id}`)}
                className="w-full text-left bg-white rounded-xl p-4 border border-gray-100"
              >
                <div className="flex justify-between items-start">
                  <p className="font-medium text-sm">{chat.customer_name || 'Customer'}</p>
                  {chat.last_message && (
                    <span className="text-xs text-gray-400">
                      {new Date(chat.last_message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                {chat.last_message && (
                  <p className="text-sm text-gray-500 mt-1 truncate">{chat.last_message.content}</p>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
