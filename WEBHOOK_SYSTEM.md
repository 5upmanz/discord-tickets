# 🔗 Webhook System - Technical Deep Dive

## Overview

The webhook system is the **CORE FUNCTIONALITY** that allows admins to reply to Discord tickets from the web dashboard. This document explains exactly how it works.

---

## The Problem

When an admin replies to a ticket from the web dashboard, we need the message to:
1. ✅ Appear in the Discord channel
2. ✅ Show the admin's name (e.g., "Admin John")
3. ✅ Show the admin's Discord avatar
4. ✅ Not look like a bot message

**Solution:** Discord Webhooks with username/avatar overriding

---

## How It Works (Step-by-Step)

### Step 1: Ticket Creation
**File:** `bot/handlers/ticketCreate.js`

```javascript
// When a ticket channel is created, immediately create a webhook
const webhook = await ticketChannel.createWebhook({
  name: 'Ticket System',
  avatar: client.user.displayAvatarURL(),
  reason: `Webhook for ticket #${ticketNumber}`
});
```

**Key Points:**
- Each ticket channel gets its OWN unique webhook
- Webhook URL is stored in MongoDB
- Webhook ID is also stored for reference

### Step 2: Storing Webhook Data
**File:** `shared/models/Ticket.js`

```javascript
const ticket = new Ticket({
  channelId: ticketChannel.id,
  webhookUrl: webhook.url,      // ⚠️ CRITICAL
  webhookId: webhook.id,
  userId: user.id,
  // ... other fields
});
```

**Database Schema:**
```
Ticket {
  channelId: "123456789",
  webhookUrl: "https://discord.com/api/webhooks/987654321/token_here",
  webhookId: "987654321",
  ...
}
```

### Step 3: Admin Sends Message from Web Dashboard
**File:** `frontend/app/components/ChatInterface.js`

```javascript
// Admin types message in web interface
await axios.post(`${BACKEND_URL}/api/webhook/send`, {
  ticketId: ticket._id,
  content: newMessage,
  adminId: session.user.discordId,
  adminUsername: session.user.name,
  adminAvatar: session.user.avatarUrl
});
```

### Step 4: Backend Fetches Webhook URL
**File:** `backend/routes/webhook.js`

```javascript
// Find the ticket to get its webhook URL
const ticket = await Ticket.findById(ticketId);
const webhookUrl = ticket.webhookUrl;

// Prepare webhook payload with custom name and avatar
const webhookPayload = {
  content: content,
  username: `Admin ${adminUsername}`,    // ⚠️ Override username
  avatar_url: adminAvatar,                // ⚠️ Override avatar
};
```

### Step 5: Execute Webhook to Discord
**File:** `backend/routes/webhook.js`

```javascript
// Send POST request to Discord webhook
const webhookResponse = await axios.post(webhookUrl, webhookPayload, {
  params: { wait: true }  // Wait for Discord to confirm
});

// Discord returns the created message
const discordMessage = webhookResponse.data;
```

### Step 6: Save to Database & Emit Socket Event
**File:** `backend/routes/webhook.js`

```javascript
// Save message to MongoDB
const message = new Message({
  ticketId,
  messageId: discordMessage.id,
  authorId: adminId,
  content: content,
  isFromWeb: true,
  isFromAdmin: true
});
await message.save();

// Emit to all connected clients via Socket.io
io.to(`ticket_${ticketId}`).emit('new_message', {
  ticketId,
  message
});
```

---

## Visual Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    WEBHOOK SYSTEM FLOW                      │
└─────────────────────────────────────────────────────────────┘

1. USER CLICKS "CREATE TICKET" BUTTON
   │
   ▼
2. BOT CREATES PRIVATE CHANNEL
   │
   ▼
3. BOT CREATES WEBHOOK FOR THAT CHANNEL ⚠️ CRITICAL
   │
   ├─ Webhook URL: https://discord.com/api/webhooks/xxxxx/token
   │
   ▼
4. SAVE WEBHOOK URL TO MONGODB
   │
   ├─ Ticket {
   │    webhookUrl: "https://...",
   │    channelId: "123",
   │    userId: "456"
   │  }
   │
   ▼
5. ADMIN VIEWS TICKET ON WEB DASHBOARD
   │
   ▼
6. ADMIN TYPES REPLY IN WEB INTERFACE
   │
   ▼
7. FRONTEND SENDS TO BACKEND API
   │
   ├─ POST /api/webhook/send
   │  {
   │    ticketId,
   │    content: "Hello, how can I help?",
   │    adminUsername: "John",
   │    adminAvatar: "https://..."
   │  }
   │
   ▼
8. BACKEND FETCHES WEBHOOK URL FROM DATABASE
   │
   ├─ const ticket = await Ticket.findById(ticketId)
   │  const webhookUrl = ticket.webhookUrl
   │
   ▼
9. BACKEND EXECUTES WEBHOOK TO DISCORD ⚠️ CRITICAL
   │
   ├─ POST https://discord.com/api/webhooks/xxxxx/token
   │  {
   │    content: "Hello, how can I help?",
   │    username: "Admin John",        ← OVERRIDES NAME
   │    avatar_url: "https://..."      ← OVERRIDES AVATAR
   │  }
   │
   ▼
10. DISCORD RECEIVES WEBHOOK REQUEST
    │
    ├─ Creates message in ticket channel
    │  Displays "Admin John" with John's avatar
    │
    ▼
11. BACKEND SAVES MESSAGE TO MONGODB
    │
    ▼
12. BACKEND EMITS SOCKET.IO EVENT
    │
    ▼
13. WEB DASHBOARD UPDATES IN REAL-TIME
    │
    ▼
14. USER SEES ADMIN'S REPLY IN DISCORD ✅
```

---

## Key Code Locations

| Component | File | Line/Function |
|-----------|------|---------------|
| **Create Webhook** | `bot/handlers/ticketCreate.js` | `ticketChannel.createWebhook()` |
| **Store Webhook** | `shared/models/Ticket.js` | `webhookUrl` field |
| **Webhook API Route** | `backend/routes/webhook.js` | `POST /api/webhook/send` |
| **Execute Webhook** | `backend/routes/webhook.js` | `axios.post(webhookUrl, ...)` |
| **Frontend Send** | `frontend/app/components/ChatInterface.js` | `handleSendMessage()` |

---

## Important Notes

### ⚠️ Why Webhook for Each Channel?

Each ticket channel needs its OWN webhook because:
1. Webhooks are channel-specific
2. When admin replies to Ticket #1, message must go to Ticket #1's channel
3. When admin replies to Ticket #2, message must go to Ticket #2's channel

### ⚠️ Webhook Auto-Deletion

When a ticket channel is deleted, Discord automatically deletes all webhooks in that channel. This is why we don't need to manually delete the webhook.

### ⚠️ Username/Avatar Override

Discord webhooks allow overriding:
- ✅ `username` - The display name
- ✅ `avatar_url` - The avatar image

This makes it appear as if the admin sent the message directly!

### ⚠️ Wait Parameter

We use `?wait=true` when executing the webhook because:
- Returns the created message data
- Gives us the message ID to save in database
- Confirms the message was sent successfully

---

## What Makes This System Special

### Traditional Approach (Bot Messages)
```
❌ Bot says: "Admin John replied: Hello"
   - Looks like a bot
   - Admin's avatar not shown
   - Feels impersonal
```

### Our Webhook Approach
```
✅ Shows: "Admin John" with John's real Discord avatar
   - Looks natural
   - Personal touch
   - Professional appearance
```

---

## Testing the Webhook System

### Test 1: Create Ticket
```bash
1. Click "Create Ticket" in Discord
2. Check MongoDB - webhook URL should be saved
3. Verify webhook exists in Discord (Server Settings > Integrations > Webhooks)
```

### Test 2: Admin Reply
```bash
1. Login to web dashboard
2. Select a ticket
3. Type a message and send
4. Check Discord - message should appear as "Admin YourName"
5. Check avatar - should be your Discord avatar
```

### Test 3: Real-time Updates
```bash
1. Open web dashboard in browser
2. Send message from Discord in ticket channel
3. Message should appear in web dashboard instantly (Socket.io)
4. Reply from web dashboard
5. Message should appear in Discord with your name/avatar
```

### Debug Webhook Issues

**If messages don't appear in Discord:**

1. Check webhook URL in database:
```javascript
db.tickets.findOne({ _id: ObjectId("...") })
// Verify webhookUrl field exists
```

2. Test webhook manually:
```bash
curl -X POST "WEBHOOK_URL_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Test message",
    "username": "Test User"
  }'
```

3. Check backend logs:
```bash
cd backend
npm run dev
# Look for "Webhook executed successfully"
```

---

## Security Considerations

### Webhook URL Protection
- ⚠️ Webhook URLs contain secrets (tokens)
- ✅ Never expose webhook URLs to frontend
- ✅ Backend fetches webhook URL from database
- ✅ Backend executes webhook server-side only

### Rate Limits
Discord webhooks have rate limits:
- 5 requests per 2 seconds per webhook
- Our system naturally stays under this limit

### Webhook Validation
```javascript
// Always verify ticket exists and is open
if (ticket.status === 'closed') {
  return res.status(400).json({ error: 'Cannot send to closed ticket' });
}
```

---

## Advanced: Webhook with Embeds

To send rich embeds via webhook (future enhancement):

```javascript
const webhookPayload = {
  username: `Admin ${adminUsername}`,
  avatar_url: adminAvatar,
  embeds: [{
    title: 'Ticket Update',
    description: content,
    color: 0x5865F2,
    timestamp: new Date().toISOString(),
    footer: {
      text: 'Sent from Web Dashboard'
    }
  }]
};
```

---

## Summary

The webhook system is the **magic** that makes this ticket system work seamlessly:

1. ✅ **Each ticket = One unique webhook**
2. ✅ **Webhook URL stored in MongoDB**
3. ✅ **Backend fetches webhook URL when admin replies**
4. ✅ **Backend executes webhook with admin's name/avatar**
5. ✅ **Message appears in Discord naturally**
6. ✅ **Socket.io syncs updates in real-time**

This approach provides a professional, real-time support experience that feels native to Discord!
