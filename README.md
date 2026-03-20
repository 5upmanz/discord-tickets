# Discord Ticket System with Web Dashboard

A comprehensive ticket management system for Discord with a real-time web dashboard for admins.

## Features

- 🎫 Create tickets via Discord button
- 💬 Real-time chat synchronization between Discord and Web
- 🔐 Discord OAuth2 authentication for admins
- 📊 Admin reports and statistics
- 🪝 Webhook-based messaging with custom avatars
- ⚡ Socket.io for instant updates

## Tech Stack

- **Frontend**: Next.js (App Router), Tailwind CSS
- **Backend**: Node.js, Express, Socket.io
- **Bot**: Discord.js v14
- **Database**: MongoDB (Mongoose)
- **Auth**: Discord OAuth2

## Project Structure

```
discord-web/
├── bot/          # Discord bot application
├── backend/      # Express API + Socket.io server
├── frontend/     # Next.js web dashboard
└── shared/       # Shared models and utilities
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

**Required Discord Setup:**
- Create a Discord application at https://discord.com/developers/applications
- Add a bot to your application
- Enable these Privileged Gateway Intents: SERVER MEMBERS, MESSAGE CONTENT
- Generate OAuth2 URL with scopes: `bot`, `identify`, `guilds`
- Bot permissions: Manage Channels, Send Messages, Manage Webhooks, View Channels
- Create a category in your Discord server for tickets
- Get your Admin role ID

### 3. Start Development Servers

```bash
# Start all services
npm run dev

# Or start individually
npm run dev:bot       # Discord bot on port defined in code
npm run dev:backend   # API server on port 3001, Socket.io on 3002
npm run dev:frontend  # Next.js on port 3000
```

### 4. Initialize Bot Setup

Once the bot is online:
1. It will automatically send a setup message to the configured channel
2. Users can click "Create Ticket" to open a support ticket
3. Admins can access the dashboard at http://localhost:3000

## Usage

### For Users
1. Click the "Create Ticket" button in Discord
2. A private channel will be created
3. Send messages in the ticket channel
4. Wait for admin responses

### For Admins
1. Visit the web dashboard and login with Discord
2. View all active tickets in real-time
3. Reply to tickets (messages appear in Discord with your name/avatar)
4. Close tickets when resolved
5. View reports on ticket statistics

## How It Works

### Webhook System
When a ticket is created, a webhook is automatically generated for that channel. When admins reply from the web dashboard, the system uses this webhook to send messages with the admin's custom name and avatar, making it appear as if the admin sent it directly in Discord.

### Real-Time Sync
Socket.io keeps the web dashboard synchronized with Discord messages instantly. When a user sends a message in Discord, it's immediately visible in the web dashboard.

## License

ISC
