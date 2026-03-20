# ✅ Quick Start Checklist

Use this checklist to get your Discord Ticket System running in 15 minutes!

## Phase 1: Discord Setup (5 minutes)

- [ ] Go to https://discord.com/developers/applications
- [ ] Create new application
- [ ] Add bot to application
- [ ] Enable "SERVER MEMBERS INTENT" in Bot settings
- [ ] Enable "MESSAGE CONTENT INTENT" in Bot settings
- [ ] Copy Bot Token
- [ ] Copy Client ID
- [ ] Copy Client Secret
- [ ] Generate invite URL and invite bot to server
- [ ] Create "Admin" role in Discord server
- [ ] Copy Admin Role ID
- [ ] Create "Tickets" category in Discord
- [ ] Copy Tickets Category ID
- [ ] Create setup channel for ticket button
- [ ] Copy Setup Channel ID
- [ ] Copy Server/Guild ID

## Phase 2: Environment Setup (3 minutes)

- [ ] Install Node.js (v18+)
- [ ] Install MongoDB or create MongoDB Atlas account
- [ ] Clone/download the project
- [ ] Copy `.env.example` to `.env`
- [ ] Fill in all Discord IDs in `.env`:
  - [ ] DISCORD_BOT_TOKEN
  - [ ] DISCORD_CLIENT_ID
  - [ ] DISCORD_CLIENT_SECRET
  - [ ] DISCORD_GUILD_ID
  - [ ] DISCORD_ADMIN_ROLE_ID
  - [ ] DISCORD_TICKET_CATEGORY_ID
  - [ ] DISCORD_SETUP_CHANNEL_ID
- [ ] Set MONGODB_URI in `.env`
- [ ] Generate NEXTAUTH_SECRET: `openssl rand -base64 32`
- [ ] Add redirect URI to Discord OAuth2 settings:
  ```
  http://localhost:3000/api/auth/callback/discord
  ```

## Phase 3: Installation (5 minutes)

- [ ] Open terminal in project root
- [ ] Run: `npm install`
- [ ] Run: `cd shared && npm install`
- [ ] Run: `cd ../bot && npm install`
- [ ] Run: `cd ../backend && npm install`
- [ ] Run: `cd ../frontend && npm install`
- [ ] Run: `cd ..` (back to root)

## Phase 4: Start Services (2 minutes)

### Option A: All at Once
- [ ] Run: `npm run dev`

### Option B: Individual Terminals
- [ ] Terminal 1: `npm run dev:bot`
- [ ] Terminal 2: `npm run dev:backend`
- [ ] Terminal 3: `npm run dev:frontend`

## Phase 5: Verification (5 minutes)

### Bot Verification
- [ ] Bot shows online in Discord
- [ ] Setup channel has "Create Ticket" button
- [ ] Click button - ticket channel created?
- [ ] Send message in ticket - bot captures it?

### Web Dashboard Verification
- [ ] Open http://localhost:3000
- [ ] Click "Login with Discord"
- [ ] Successfully logged in?
- [ ] Can see dashboard?
- [ ] Ticket appears in dashboard?
- [ ] User message visible?

### Reply Verification
- [ ] Type reply in web dashboard
- [ ] Click Send
- [ ] Message appears in Discord?
- [ ] Shows as "Admin YourName"?
- [ ] Shows your Discord avatar?

### Close Verification
- [ ] Click "Close Ticket" button
- [ ] Channel deleted in Discord?
- [ ] Ticket removed from dashboard?
- [ ] Admin stats updated? (check Reports page)

---

## ✅ Success Criteria

Your system is working correctly if:

1. ✅ Bot is online and ticket button works
2. ✅ User can create ticket and send messages
3. ✅ Admin can login via Discord OAuth2
4. ✅ Admin can see tickets and messages in web dashboard
5. ✅ Admin can reply from web (messages appear in Discord with admin name/avatar)
6. ✅ Real-time updates work (messages appear instantly)
7. ✅ Ticket closure works from both Discord and web
8. ✅ Reports page shows admin statistics

---

## 🐛 Common Issues

### Bot not online
- Check `DISCORD_BOT_TOKEN` in `.env`
- Verify Privileged Gateway Intents are enabled

### Can't login to dashboard
- Check Discord Client ID/Secret in `.env`
- Verify redirect URI in Discord Developer Portal
- Ensure you have the Admin role

### Messages not appearing in Discord
- Check webhook URL in MongoDB: `db.tickets.findOne()`
- Check backend logs for errors
- Verify backend can reach Discord APIs

### Real-time updates not working
- Check Socket.io connection in browser console
- Verify `NEXT_PUBLIC_SOCKET_URL` matches backend port
- Check backend Socket.io server is running

---

## 📚 Next Steps

Once everything is working:

1. Read `WEBHOOK_SYSTEM.md` to understand the core technology
2. Read `PROJECT_STRUCTURE.md` for code organization
3. Customize the UI (colors, text, branding)
4. Add your custom features
5. Deploy to production (update environment variables)

---

## 🎉 Congratulations!

You now have a fully functional Discord Ticket System with:
- 🤖 Discord bot with ticket creation
- 🌐 Professional web dashboard
- 🔐 Secure OAuth2 authentication
- ⚡ Real-time updates
- 📊 Admin statistics
- 🪝 Advanced webhook system

Enjoy managing your Discord support tickets! 🚀
