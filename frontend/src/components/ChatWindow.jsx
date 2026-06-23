import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { useRealtimeMessages } from '../hooks/useRealtime';

export default function ChatWindow({ chatId, userId, userType, vendorName, customerName }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  const loadMessages = useCallback(async () => {
    try {
      const { messages: msgs } = await api.getMessages(chatId);
      setMessages(msgs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [chatId]);

  const handleNewMessage = useCallback((msg) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  }, []);

  useRealtimeMessages(chatId, handleNewMessage);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    api.getOrderHistory().then(({ orders }) => {
      const chatOrder = orders.find((o) => o.chat_id === chatId && o.status !== 'delivered' && o.status !== 'cancelled');
      setActiveOrder(chatOrder || null);
    }).catch(() => {});
  }, [chatId]);

  const send = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setSending(true);
    try {
      const { message } = await api.sendMessage(chatId, input);
      setMessages((prev) => [...prev, message]);
      setInput('');
    } catch (err) {
      alert(err.message);
    } finally {
      setSending(false);
    }
  };

  const createOrder = async () => {
    setOrderLoading(true);
    try {
      const { order } = await api.createOrder(chatId);
      setActiveOrder(order);
    } catch (err) {
      alert(err.message);
    } finally {
      setOrderLoading(false);
    }
  };

  const updateStatus = async (status) => {
    if (!activeOrder) return;
    try {
      const { order } = await api.updateOrderStatus(activeOrder.id, status);
      setActiveOrder(order.status === 'delivered' || order.status === 'cancelled' ? null : order);
    } catch (err) {
      alert(err.message);
    }
  };

  const partnerName = userType === 'customer' ? vendorName : customerName;

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b px-4 py-3">
        <h2 className="font-semibold">{partnerName || 'Chat'}</h2>
        {activeOrder && (
          <p className="text-xs text-gray-500 mt-1">Order: {activeOrder.status.replace('_', ' ')}</p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <p className="text-center text-gray-400 text-sm">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="text-center text-gray-400 text-sm">Say hello to start the conversation!</p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender_id === userId ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${
                  msg.sender_id === userId
                    ? 'bg-primary text-white rounded-br-md'
                    : 'bg-white border border-gray-100 text-gray-800 rounded-bl-md'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="bg-white border-t p-3 space-y-2">
        {userType === 'vendor' && !activeOrder && (
          <button
            onClick={createOrder}
            disabled={orderLoading}
            className="w-full bg-primary text-white py-2 rounded-lg text-sm font-medium"
          >
            {orderLoading ? 'Creating...' : 'Create Order'}
          </button>
        )}

        {userType === 'vendor' && activeOrder && activeOrder.status !== 'delivered' && (
          <div className="flex gap-2">
            {activeOrder.status === 'pending' && (
              <button onClick={() => updateStatus('confirmed')} className="flex-1 bg-blue-500 text-white py-2 rounded-lg text-xs">
                Confirm
              </button>
            )}
            {activeOrder.status === 'confirmed' && (
              <button onClick={() => updateStatus('en_route')} className="flex-1 bg-primary text-white py-2 rounded-lg text-xs">
                En Route
              </button>
            )}
            {activeOrder.status === 'en_route' && (
              <button onClick={() => updateStatus('delivered')} className="flex-1 bg-green-500 text-white py-2 rounded-lg text-xs">
                Delivered
              </button>
            )}
            <button onClick={() => updateStatus('cancelled')} className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg text-xs">
              Cancel
            </button>
          </div>
        )}

        <form onSubmit={send} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 border border-gray-200 rounded-full px-4 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="bg-primary text-white px-4 py-2 rounded-full text-sm font-medium disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
