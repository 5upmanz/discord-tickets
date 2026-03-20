# Discord Ticket System - Setup Guide

## 🚀 Quick Start Guide

Follow these steps to get your Discord Ticket System up and running.

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or MongoDB Atlas)
- Discord Bot Application

---

## Step 1: Discord Bot Setup

### 1.1 Create Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name
3. Navigate to the "Bot" section in the left sidebar
4. Click "Add Bot"
5. **Enable these Privileged Gateway Intents:**
   - ✅ SERVER MEMBERS INTENT
   - ✅ MESSAGE CONTENT INTENT

### 1.2 Get Bot Token

1. In the Bot section, click "Reset Token" and copy it
2. Save this token - you'll need it for the `.env` file

### 1.3 Configure OAuth2

1. Go to "OAuth2" > "General"
2. Copy your **Client ID** and **Client Secret**
3. Add this redirect URL:
   ```
   http://localhost:3000/api/auth/callback/discord
   ```

### 1.4 Generate Bot Invite URL

1. Go to "OAuth2" > "URL Generator"
2. Select these scopes:
   - ✅ `bot`
   - ✅ `identify`
   - ✅ `guilds`
   - ✅ `guilds.members.read`

3. Select these bot permissions:
   - ✅ View Channels
   - ✅ Send Messages
   - ✅ Manage Channels
   - ✅ Manage Webhooks
   - ✅ Read Message History

4. Copy the generated URL and invite the bot to your Discord server

---

## Step 2: Discord Server Setup

### 2.1 Create Admin Role

1. In your Discord server, go to Server Settings > Roles
2. Create a new role called "Admin" (or any name you prefer)
3. Assign this role to users who should access the web dashboard
4. Right-click the role and "Copy Role ID" (enable Developer Mode first)

### 2.2 Create Ticket Category

1. Create a new category in your Discord server called "Tickets"
2. Right-click the category and "Copy Category ID"

### 2.3 Create Setup Channel

1. Create a channel where the "Create Ticket" button will be displayed
2. Right-click the channel and "Copy Channel ID"

### 2.4 Get Server ID

1. Right-click your server icon and "Copy Server ID"

---

## Step 3: Environment Configuration

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` with your values:

```env
# Discord Bot Configuration
DISCORD_BOT_TOKEN=your_bot_token_from_step_1.2
DISCORD_CLIENT_ID=your_client_id_from_step_1.3
DISCORD_CLIENT_SECRET=your_client_secret_from_step_1.3
DISCORD_GUILD_ID=your_server_id_from_step_2.4
DISCORD_ADMIN_ROLE_ID=your_admin_role_id_from_step_2.1
DISCORD_TICKET_CATEGORY_ID=your_category_id_from_step_2.2
DISCORD_SETUP_CHANNEL_ID=your_channel_id_from_step_2.3

# MongoDB Configuration (use your MongoDB connection string)
MONGODB_URI=mongodb://localhost:27017/discord-tickets

# Backend Configuration
BACKEND_PORT=3001
BACKEND_URL=http://localhost:3001

# Frontend Configuration
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXTAUTH_SECRET=run_this_command_to_generate: openssl rand -base64 32
NEXTAUTH_URL=http://localhost:3000

# Discord OAuth2 Redirect
DISCORD_REDIRECT_URI=http://localhost:3000/api/auth/callback/discord

# Socket.io
SOCKET_IO_PORT=3002
NEXT_PUBLIC_SOCKET_URL=http://localhost:3002
```

**To generate NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

---

## Step 4: Installation

### 4.1 Install Root Dependencies
```bash
npm install
```

### 4.2 Install All Package Dependencies
```bash
# Install dependencies for all packages
cd shared && npm install && cd ..
cd bot && npm install && cd ..
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

Or use the convenience script:
```bash
npm run install:all
```

---

## Step 5: Start MongoDB

### Option A: Local MongoDB
```bash
# Make sure MongoDB is running
mongod
```

### Option B: MongoDB Atlas
1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Get your connection string
3. Update `MONGODB_URI` in `.env` with your Atlas connection string

---

## Step 6: Start the Application

### Development Mode (All services)
```bash
npm run dev
```

This will start:
- 🤖 Discord Bot
- 🔌 Backend API (port 3001) + Socket.io (port 3002)
- 🌐 Next.js Frontend (port 3000)

### Start Services Individually
```bash
# Terminal 1 - Discord Bot
npm run dev:bot

# Terminal 2 - Backend API
npm run dev:backend

# Terminal 3 - Frontend
npm run dev:frontend
```

---

## Step 7: Verify Setup

### 7.1 Check Discord Bot
- Your bot should come online in Discord
- A "Create Ticket" button should appear in your setup channel

### 7.2 Check Web Dashboard
1. Open http://localhost:3000
2. Click "Login with Discord"
3. Authorize the application
4. You should be redirected to the dashboard

### 7.3 Test Ticket Creation
1. In Discord, click the "Create Ticket" button
2. A new private channel should be created
3. Send a message in the ticket channel
4. Check the web dashboard - the ticket should appear
5. Reply from the web dashboard - your message should appear in Discord

---

## Architecture Overview

### How Webhook System Works

```
User in Discord
    ↓
Sends message
    ↓
Bot captures message → Saves to MongoDB
    ↓
Emits Socket.io event
    ↓
Web Dashboard updates in real-time
    ↓
Admin replies on web
    ↓
Backend fetches ticket webhook URL
    ↓
Executes webhook with admin's name/avatar
    ↓
Message appears in Discord as admin
```

### Key Components

1. **Discord Bot** (`/bot`)
   - Handles ticket creation
   - Creates webhook for each ticket
   - Listens to messages in ticket channels
   - Emits Socket.io events

2. **Backend API** (`/backend`)
   - REST API for tickets, messages, users
   - **Critical: Webhook execution route** (`/api/webhook/send`)
   - Socket.io server for real-time updates

3. **Frontend Dashboard** (`/frontend`)
   - Discord OAuth2 authentication
   - Real-time chat interface
   - Admin reports and statistics

4. **Shared Package** (`/shared`)
   - MongoDB schemas (User, Ticket, Message)
   - Database connection

---

## Production Deployment

### Using PM2

```bash
# Install PM2 globally
npm install -g pm2

# Start all services
pm2 start ecosystem.config.js

# View logs
pm2 logs

# Stop services
pm2 stop all
```

### Environment Variables for Production

Update these in `.env` for production:
```env
BACKEND_URL=https://your-backend-domain.com
NEXT_PUBLIC_BACKEND_URL=https://your-backend-domain.com
NEXTAUTH_URL=https://your-frontend-domain.com
DISCORD_REDIRECT_URI=https://your-frontend-domain.com/api/auth/callback/discord
NEXT_PUBLIC_SOCKET_URL=https://your-backend-domain.com
```

Don't forget to update the redirect URI in Discord Developer Portal!

---

## Troubleshooting

### Bot Not Responding
- ✅ Check bot token in `.env`
- ✅ Verify Privileged Gateway Intents are enabled
- ✅ Ensure bot has proper permissions in Discord server
- ✅ Check MongoDB connection

### Can't Login to Dashboard
- ✅ Verify you have the Admin role
- ✅ Check Discord Client ID/Secret in `.env`
- ✅ Verify redirect URI in Discord Developer Portal
- ✅ Check NEXTAUTH_SECRET is set

### Messages Not Appearing in Discord
- ✅ Verify webhook was created for the ticket
- ✅ Check backend logs for webhook execution errors
- ✅ Ensure backend has network access to Discord APIs

### Real-time Updates Not Working
- ✅ Check Socket.io connection in browser console
- ✅ Verify NEXT_PUBLIC_SOCKET_URL is correct
- ✅ Ensure backend Socket.io server is running

---

## Support & Customization

### Customization Ideas

1. **Add file upload support** for ticket messages
2. **Email notifications** when new tickets are created
3. **Ticket categories** for different support types
4. **Canned responses** for common questions
5. **Ticket priority** system
6. **Multi-language support**

### Database Indexes

For better performance with large datasets, consider adding indexes:
```javascript
// In MongoDB shell or Compass
db.tickets.createIndex({ status: 1, createdAt: -1 })
db.messages.createIndex({ ticketId: 1, createdAt: 1 })
db.users.createIndex({ discordId: 1 }, { unique: true })
```

---

## 🎉 You're All Set!

Your Discord Ticket System is now ready to use. Enjoy managing tickets with a powerful web dashboard!

For questions or issues, check the logs:
```bash
# Bot logs
cd bot && npm run dev

# Backend logs
cd backend && npm run dev

# Frontend logs (browser console)
Open DevTools > Console
```
