/**
 * Home Poker Platform — Server Entry Point
 *
 * Initializes Express, Socket.io, REST routes, and WebSocket handlers.
 * Uses an event-driven architecture with room-based table management.
 */

require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const { registerSocketHandlers } = require('./socket/handler');
const cashierRoutes = require('./routes/cashier');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

// ─── Configuration ─────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// ─── Express App ───────────────────────────────────────────────
const app = express();

app.use(cors({
  origin: FRONTEND_URL,
  credentials: true,
}));
app.use(express.json());

const gameService = require('./services/gameService');

// ─── Health Check ──────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ─── Public Tables Endpoint (Lobby) ────────────────────────────
// Unauthenticated — anyone can see the active table list
app.get('/api/tables', (req, res) => {
  try {
    const tables = gameService.getActiveTables();
    res.json({ success: true, data: tables });
  } catch (error) {
    console.error('❌ Get tables error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── REST Routes ───────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/cashier', cashierRoutes);
app.use('/api/admin', adminRoutes);

// ─── HTTP + Socket.io Server ───────────────────────────────────
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling'],
});

// ─── Make io accessible to route handlers ───────────────────────
app.set('io', io);

// ─── Socket.io Connection Handler ──────────────────────────────
io.on('connection', (socket) => {
  console.log(`⚡ Player connected: ${socket.id}`);
  registerSocketHandlers(io, socket);

  socket.on('disconnect', (reason) => {
    console.log(`💔 Player disconnected: ${socket.id} — ${reason}`);
  });
});

// ─── Start Server ──────────────────────────────────────────────
server.listen(PORT, () => {
  console.log('');
  console.log('  ♠♥♦♣  HOME POKER PLATFORM  ♣♦♥♠');
  console.log('  ─────────────────────────────────');
  console.log(`  🚀 Server      → http://localhost:${PORT}`);
  console.log(`  🔌 Socket.io   → ws://localhost:${PORT}`);
  console.log(`  🌐 CORS origin → ${FRONTEND_URL}`);
  console.log(`  📦 Environment → ${process.env.NODE_ENV || 'development'}`);
  console.log('');
});

// ─── Graceful Shutdown ─────────────────────────────────────────
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received. Shutting down gracefully...');
  io.close(() => {
    server.close(() => {
      console.log('✅ Server closed.');
      process.exit(0);
    });
  });
});

module.exports = { app, server, io };
