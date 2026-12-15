import { io, type Socket } from 'socket.io-client';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000';

let socket: Socket | null = null;

export function connectAdminSocket(
  token: string,
  handlers: {
    onOrderEvent: () => void;
    onNotification: () => void;
    onSupportEvent: () => void;
    onThemeUpdated: () => void;
  },
): () => void {
  if (socket) {
    socket.disconnect();
  }

  socket = io(API_ORIGIN, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  socket.on('order:created', handlers.onOrderEvent);
  socket.on('order:updated', handlers.onOrderEvent);
  socket.on('notification:created', handlers.onNotification);
  socket.on('support:updated', handlers.onSupportEvent);
  socket.on('theme:updated', handlers.onThemeUpdated);

  return () => {
    socket?.disconnect();
    socket = null;
  };
}
