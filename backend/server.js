import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { registerSocketHandlers } from './socketHandlers.js';
import { activeRooms, playerSessions } from './rooms.js';
import { waitingPlayers } from './matchmaking.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '../frontend');

const PORT = Number(process.env.PORT) || 3000;
const MAX_CONNECTIONS = Number(process.env.MAX_CONNECTIONS) || 2000;

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  transports: ['websocket'],
  perMessageDeflate: false, // Save CPU & RAM on tiny JSON packets
  pingInterval: 25000,
  pingTimeout: 20000,
  maxHttpBufferSize: 16 * 1024 // 16KB cap per packet for low memory/bandwidth
});

// Serve static frontend files (cached in production, no-cache in dev)
const staticMaxAge = process.env.NODE_ENV === 'production' ? '1d' : 0;
app.use(express.static(FRONTEND_DIR, { maxAge: staticMaxAge }));

// Lightweight health & monitoring endpoint
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    online: playerSessions.size,
    waiting: waitingPlayers.size,
    rooms: activeRooms.size,
    uptimeSec: Math.floor(process.uptime())
  });
});

let lastBroadcastCount = -1;
let onlineBroadcastTimer = null;
function broadcastOnlineCount() {
  if (onlineBroadcastTimer) return;
  onlineBroadcastTimer = setTimeout(() => {
    onlineBroadcastTimer = null;
    const count = playerSessions.size;
    if (count !== lastBroadcastCount) {
      lastBroadcastCount = count;
      // Only send online-count to users not actively in a room
      for (const [socketId, session] of playerSessions.entries()) {
        if (!session.roomId) {
          const sock = io.sockets.sockets.get(socketId);
          if (sock) sock.emit('online-count', count);
        }
      }
    }
  }, 10000);
}

// Disconnect idle/AFK sockets (10 min inactivity) using one shared timer
const IDLE_TIMEOUT_MS = 10 * 60 * 1000;
setInterval(() => {
  const cutoff = Date.now() - IDLE_TIMEOUT_MS;
  for (const [socketId, session] of playerSessions.entries()) {
    if (session.lastActivityAt < cutoff) {
      const sock = io.sockets.sockets.get(socketId);
      if (sock) sock.disconnect(true);
    }
  }
}, 60_000);

io.use((socket, next) => {
  if (playerSessions.size >= MAX_CONNECTIONS) {
    return next(new Error('Server is at capacity. Please try again shortly.'));
  }
  return next();
});

io.on('connection', (socket) => {
  socket.emit('online-count', playerSessions.size);
  registerSocketHandlers(io, socket, broadcastOnlineCount);
});

server.listen(PORT, () => {
  console.log(`STRANGER ROOM listening on http://localhost:${PORT}`);
});

