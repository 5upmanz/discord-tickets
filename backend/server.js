require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIO = require('socket.io');
const connectDB = require('../shared/config/database');
const botManager = require('./managers/BotManager');

const app = express();
const server = http.createServer(app);

// Socket.io setup with CORS
const io = socketIO(server, {
  cors: {
    origin: process.env.NEXTAUTH_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded images
app.use('/uploads', express.static('uploads'));

// Connect to MongoDB
connectDB();

// Initialize Bot Manager
(async () => {
  try {
    await botManager.initialize();
    console.log('✅ Bot Manager initialized');
  } catch (error) {
    console.error('❌ Failed to initialize Bot Manager:', error);
  }
})();

// Import routes
const ticketRoutes = require('./routes/tickets');
const messageRoutes = require('./routes/messages');
const userRoutes = require('./routes/users');
const webhookRoutes = require('./routes/webhook');
const botSettingsRoutes = require('./routes/botSettings');
const membersRoutes = require('./routes/members');
const workspacesRoutes = require('./routes/workspaces');
const productKeysRoutes = require('./routes/productKeys');
const activateRoutes = require('./routes/activate');
const ordersRoutes = require('./routes/orders');

// Use routes
app.use('/api/tickets', ticketRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/users', userRoutes);
app.use('/api/webhook', webhookRoutes);
app.use('/api/bot-settings', botSettingsRoutes);
app.use('/api/members', membersRoutes);
app.use('/api/workspaces', workspacesRoutes);
app.use('/api/product-keys', productKeysRoutes);
app.use('/api/activate', activateRoutes);
app.use('/api/orders', ordersRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend server is running' });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  // Join ticket room
  socket.on('join_ticket', (ticketId) => {
    socket.join(`ticket_${ticketId}`);
    console.log(`User joined ticket room: ticket_${ticketId}`);
  });

  // Leave ticket room
  socket.on('leave_ticket', (ticketId) => {
    socket.leave(`ticket_${ticketId}`);
    console.log(`User left ticket room: ticket_${ticketId}`);
  });

  // ⚠️ CRITICAL: Listen for new_message from Bot and broadcast to Frontend
  socket.on('new_message', (data) => {
    console.log('📨 Received new_message from bot, broadcasting to clients:', data.ticketId);

    // Broadcast to ALL clients (for both chat view and ticket list updates)
    // Note: Only broadcast once to avoid duplicate messages
    io.emit('new_message', data);
  });

  // Listen for ticket_created from Bot
  socket.on('ticket_created', (data) => {
    console.log('🎫 Received ticket_created from bot, broadcasting:', data.ticketId);
    // Broadcast to all clients
    io.emit('ticket_created', data);
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
  });
});

// Make io accessible to routes
app.set('io', io);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server - Both Express API and Socket.io run on the same port
const PORT = process.env.BACKEND_PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚀 Backend API server running on http://localhost:${PORT}`);
  console.log(`🔌 Socket.io server running on http://localhost:${PORT}`);
  console.log(`📡 REST API endpoints available at http://localhost:${PORT}/api/*`);
});

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`\n${signal} received. Starting graceful shutdown...`);

  // Stop accepting new connections
  server.close(() => {
    console.log('✅ HTTP server closed');
  });

  try {
    // Stop all bot processes
    await botManager.stopAll();
    console.log('✅ All bots stopped');

    // Close database connection
    const mongoose = require('mongoose');
    await mongoose.connection.close();
    console.log('✅ Database connection closed');

    console.log('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('UNHANDLED_REJECTION');
});

module.exports = { app, io };
