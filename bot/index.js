require('dotenv').config({ path: '../.env' });
const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const connectDB = require('../shared/config/database');
const { Ticket, Message, User } = require('../shared');
const { io } = require('socket.io-client');

// Get workspace ID from environment (set by BotManager)
const WORKSPACE_ID = process.env.WORKSPACE_ID;

if (!WORKSPACE_ID) {
  console.error('❌ WORKSPACE_ID environment variable is required');
  process.exit(1);
}

console.log(`🤖 Starting bot for workspace: ${WORKSPACE_ID}`);

// Initialize Discord Client with token from environment
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Channel, Partials.Message]
});

// Store workspace ID on client for access in handlers
client.workspaceId = WORKSPACE_ID;

// Connect to Socket.io server for real-time updates
let socket;

// Import event handlers
const setupTicketPanel = require('./events/setupTicketPanel');
const handleTicketCreate = require('./handlers/ticketCreate');
const handleTicketMessages = require('./handlers/ticketMessages');
const handleTicketClose = require('./handlers/ticketClose');
const handleTicketReopen = require('./handlers/ticketReopen');

/**
 * Bot Ready Event
 */
client.once('ready', async () => {
  console.log(`✅ Bot logged in as ${client.user.tag}`);

  // Connect to MongoDB
  await connectDB();

  // Connect to Socket.io server
  connectSocket();

  // Send setup panel with "Create Ticket" button
  await setupTicketPanel(client);

  console.log('🎫 Ticket system is ready!');
});

/**
 * Connect to Socket.io server for real-time communication
 */
function connectSocket() {
  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3002';
  socket = io(socketUrl, {
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 10
  });

  socket.on('connect', () => {
    console.log('✅ Connected to Socket.io server');
  });

  socket.on('disconnect', () => {
    console.log('❌ Disconnected from Socket.io server');
  });

  socket.on('error', (error) => {
    console.error('Socket.io error:', error);
  });

  // Listen for web dashboard messages (admin replies)
  socket.on('web_message', async (data) => {
    // This event is handled by the webhook system in the backend
    // The bot doesn't need to do anything here
    console.log('📨 Web message received (handled by webhook)');
  });

  // Listen for ticket close requests from web
  socket.on('close_ticket_request', async (data) => {
    const { channelId, adminId } = data;
    await handleTicketClose(client, channelId, adminId);
  });

  // Listen for ticket reopen requests from web
  socket.on('reopen_ticket_request', async (data) => {
    console.log('🔄 Ticket reopen request received from web');
    await handleTicketReopen(client, data, socket);
  });

  // Listen for panel update requests from web
  socket.on('update_ticket_panel', async (data) => {
    console.log('🔄 Panel update request received from web');
    await setupTicketPanel(client);
    console.log('✅ Panel updated successfully');
  });
}

// Export socket for use in other files
client.socket = () => socket;

/**
 * Interaction Handler - Button clicks
 */
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;

  // Handle "Create Ticket" button
  if (interaction.customId === 'create_ticket') {
    await handleTicketCreate(client, interaction, socket);
  }

  // Handle "Close Ticket" button in Discord
  if (interaction.customId === 'close_ticket') {
    await handleTicketClose(client, interaction.channel.id, interaction.user.id);
    await interaction.reply({ content: '✅ Ticket closed!', ephemeral: true });
  }
});

/**
 * Message Handler - Listen to ticket messages
 */
client.on('messageCreate', async (message) => {
  // Ignore bot messages
  if (message.author.bot) return;

  // Only process messages in ticket channels
  await handleTicketMessages(client, message, socket);
});

/**
 * Error Handlers
 */
client.on('error', (error) => {
  console.error('Discord client error:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled promise rejection:', error);
});

// Login to Discord
client.login(process.env.DISCORD_BOT_TOKEN);

module.exports = client;
