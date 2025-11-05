import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import { GameServer } from './GameServer';

const PORT = process.env.PORT || 8080;
const app = express();
const httpServer = createServer(app);

// Enable CORS
app.use(cors());

// Create Socket.IO server
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*', // Allow all origins for development (restrict in production)
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
});

// Create game server
const gameServer = new GameServer(io);

// Basic HTTP endpoint for health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    players: gameServer.getPlayerCount(),
    uptime: process.uptime(),
  });
});

// Start server
httpServer.listen(PORT, () => {
  console.log(`🎮 Game server listening on port ${PORT}`);
  console.log(`🔌 WebSocket ready for connections`);
  console.log(`🌍 World size: 100x100`);
  console.log(`👥 Max players: 20`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server gracefully...');
  httpServer.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
