import { io, type Socket } from 'socket.io-client';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'https://ecom-api-ashen.vercel.app';

let socket: Socket | null = null;

export function connectAdminSocket(
  token: string,
  handlers: {
    onOrderEvent: () => void;
    onNotification: () => void;
    onSupportEvent: () => void;
    onThemeUpdated: () => void;
    /** An admin changed this person's role or what it allows. */
    onAccessChanged: () => void;
    /** An admin signed this person out everywhere, or deleted the account. */
    onSessionEnded: () => void;
  },
): () => void {
  if (API_ORIGIN.includes('.vercel.app')) {
    return () => {};
  }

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
  socket.on('access:changed', handlers.onAccessChanged);
  socket.on('session:ended', handlers.onSessionEnded);

  return () => {
    socket?.disconnect();
    socket = null;
  };
}
