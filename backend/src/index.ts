import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import { connectDB } from './config/database';
import { redis } from './config/redis';
import { config } from './config';
import assignmentRoutes from './routes/assignments';

const app = express();
const httpServer = http.createServer(app);

// Parse allowed origins (comma-separated list supported)
const allowedOrigins = config.frontendUrl.split(',').map((o) => o.trim());

// Socket.io setup
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Routes
app.use('/api/assignments', assignmentRoutes);

// Socket.io connection
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  socket.on('subscribe:assignment', (assignmentId: string) => {
    socket.join(`assignment:${assignmentId}`);
    console.log(`[Socket.io] ${socket.id} subscribed to ${assignmentId}`);
  });

  socket.on('unsubscribe:assignment', (assignmentId: string) => {
    socket.leave(`assignment:${assignmentId}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

// Subscribe to Redis pub/sub events from workers
const subscriber = redis.duplicate();
subscriber.subscribe('socket-events', (err) => {
  if (err) console.error('[Redis Sub] Subscribe error:', err);
  else console.log('[Redis Sub] Subscribed to socket-events');
});

subscriber.on('message', (_channel, message) => {
  try {
    const { event, data } = JSON.parse(message) as { event: string; data: { assignmentId: string; [key: string]: unknown } };
    const { assignmentId, ...rest } = data;
    io.to(`assignment:${assignmentId}`).emit(event, { assignmentId, ...rest });
  } catch (err) {
    console.error('[Redis Sub] Parse error:', err);
  }
});

// Start server
async function start() {
  await connectDB();

  httpServer.listen(config.port, () => {
    console.log(`[Server] Running on port ${config.port}`);
    console.log(`[Server] Environment: ${config.nodeEnv}`);
  });
}

start().catch(console.error);

export { io };
