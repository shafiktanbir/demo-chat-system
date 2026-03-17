import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export function useSocket(userId, options = {}) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!userId) {
      setSocket(null);
      setConnected(false);
      return;
    }
    const s = io(options.url || '', {
      auth: { userId },
      query: { userId },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
    socketRef.current = s;
    setSocket(s);
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    return () => {
      s.removeAllListeners();
      s.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [userId, options.url]);

  const emit = (event, payload, ack) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, payload, ack);
    } else if (ack) {
      ack({ error: 'Not connected' });
    }
  };

  return { socket, connected, emit };
}
