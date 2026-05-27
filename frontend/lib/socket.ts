import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
    socket.on('connect', () => console.log('[Socket] Connected:', socket?.id));
    socket.on('disconnect', () => console.log('[Socket] Disconnected'));
    socket.on('connect_error', (err) => console.error('[Socket] Error:', err.message));
  }
  return socket;
}

export function subscribeToAssignment(assignmentId: string) {
  getSocket().emit('subscribe:assignment', assignmentId);
}

export function unsubscribeFromAssignment(assignmentId: string) {
  getSocket().emit('unsubscribe:assignment', assignmentId);
}
