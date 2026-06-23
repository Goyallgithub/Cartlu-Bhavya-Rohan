import { useEffect, useState, useRef } from 'react';
import { isSupabaseEnabled, getSupabase } from '../lib/supabase';
import { api } from '../lib/api';

export function useRealtimeMessages(chatId, onNewMessage) {
  const [connected, setConnected] = useState(false);
  const seenIds = useRef(new Set());
  const initialized = useRef(false);

  useEffect(() => {
    if (!chatId) return;
    seenIds.current = new Set();
    initialized.current = false;

    if (isSupabaseEnabled) {
      let channel;
      getSupabase().then((supabase) => {
        if (!supabase) return;
        channel = supabase
          .channel(`messages:${chatId}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'messages',
              filter: `chat_id=eq.${chatId}`,
            },
            (payload) => onNewMessage?.(payload.new)
          )
          .subscribe((status) => setConnected(status === 'SUBSCRIBED'));
      });

      return () => {
        if (channel) getSupabase().then((s) => s?.removeChannel(channel));
      };
    }

    setConnected(true);
    const poll = async () => {
      try {
        const { messages } = await api.getMessages(chatId);
        for (const msg of messages) {
          if (!seenIds.current.has(msg.id)) {
            seenIds.current.add(msg.id);
            if (initialized.current) onNewMessage?.(msg);
          }
        }
        initialized.current = true;
      } catch {
        // ignore
      }
    };

    const interval = setInterval(poll, 3000);
    poll();
    return () => clearInterval(interval);
  }, [chatId, onNewMessage]);

  return { connected };
}

export function useRealtimeCallback(callback) {
  return callback;
}
