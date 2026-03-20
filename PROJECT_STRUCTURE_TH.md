# 📁 โครงสร้างโปรเจกต์แบบสมบูรณ์

## แผนผังโปรเจกต์

```
discord-web/
│
├── 📄 README.md                          # เอกสารหลักของโปรเจกต์
├── 📄 SETUP_GUIDE.md                     # คำแนะนำการติดตั้งทีละขั้นตอน
├── 📄 WEBHOOK_SYSTEM.md                  # อธิบายเชิงลึกของระบบ webhook
├── 📄 .env.example                       # เทมเพลตตัวแปรสภาพแวดล้อม
├── 📄 .gitignore                         # กฎสำหรับ Git ignore
├── 📄 package.json                       # ตัวจัดการแพ็คเกจหลัก
├── 📄 ecosystem.config.js                # การตั้งค่าตัวจัดการ PM2
├── 📄 postcss.config.js                  # การตั้งค่า PostCSS
│
├── 📁 shared/                            # โค้ดที่ใช้ร่วมกันในทุกบริการ
│   ├── 📄 package.json
│   ├── 📄 index.js                       # Export ทุก model
│   ├── 📁 models/
│   │   ├── User.js                       # Schema ผู้ใช้ (แอดมินและสถิติ)
│   │   ├── Ticket.js                     # Schema ตั๋ว (พร้อม webhook URL)
│   │   └── Message.js                    # Schema ข้อความ
│   └── 📁 config/
│       └── database.js                   # การเชื่อมต่อ MongoDB
│
├── 📁 bot/                               # บอท Discord
│   ├── 📄 package.json
│   ├── 📄 index.js                       # จุดเริ่มต้นของบอท
│   ├── 📁 events/
│   │   └── setupTicketPanel.js           # ตั้งค่าปุ่ม "สร้างตั๋ว"
│   └── 📁 handlers/
│       ├── ticketCreate.js               # ⚠️ สำคัญ: สร้าง webhook
│       ├── ticketMessages.js             # รับฟังข้อความในตั๋ว
│       └── ticketClose.js                # จัดการการปิดตั๋ว
│
├── 📁 backend/                           # Express API + Socket.io
│   ├── 📄 package.json
│   ├── 📄 server.js                      # เซิร์ฟเวอร์ API และ Socket.io
│   └── 📁 routes/
│       ├── tickets.js                    # GET/POST endpoint ของตั๋ว
│       ├── messages.js                   # CRUD endpoint ของข้อความ
│       ├── users.js                      # สถิติผู้ใช้และแอดมิน
│       └── webhook.js                    # ⚠️ สำคัญ: การเรียกใช้ webhook
│
└── 📁 frontend/                          # แดชบอร์ด Next.js
    ├── 📄 package.json
    ├── 📄 next.config.js                 # การตั้งค่า Next.js
    ├── 📄 tailwind.config.js             # การตั้งค่า Tailwind CSS
    ├── 📄 postcss.config.js              # การตั้งค่า PostCSS
    └── 📁 app/                           # โครงสร้าง App Router
        ├── 📄 layout.js                  # เลย์เอาท์หลัก
        ├── 📄 page.js                    # หน้า Landing (เข้าสู่ระบบ)
        ├── 📄 globals.css                # สไตล์ทั่วไป
        │
        ├── 📁 api/
        │   └── auth/
        │       └── [...nextauth]/
        │           └── route.js          # ⚠️ NextAuth Discord OAuth2
        │
        ├── 📁 auth/
        │   └── error/
        │       └── page.js               # หน้าข้อผิดพลาดการยืนยันตัวตน
        │
        ├── 📁 components/
        │   ├── SessionProvider.js        # Wrapper สำหรับ NextAuth
        │   ├── TicketList.js             # คอมโพเนนต์รายการตั๋ว
        │   └── ChatInterface.js          # ⚠️ UI แชทพร้อม Socket.io
        │
        └── 📁 dashboard/
            ├── layout.js                 # เลย์เอาท์แดชบอร์ด (ไซด์บาร์)
            ├── page.js                   # หน้าตั๋วที่กำลังดำเนินการ
            └── 📁 reports/
                └── page.js               # หน้าสถิติแอดมิน
```

---

## คำอธิบายไฟล์สำคัญ

### 🔥 ไฟล์หลัก (ฟังก์ชันหลัก)

| ไฟล์ | วัตถุประสงค์ | ทำไมถึงสำคัญ |
|------|---------|--------------|
| `bot/handlers/ticketCreate.js` | สร้างช่องตั๋วและ webhook | ถ้าไม่มีไฟล์นี้ = ไม่มี webhook = แอดมินตอบกลับไม่ได้ |
| `backend/routes/webhook.js` | เรียกใช้ Discord webhook | นี่คือวิธีที่ข้อความของแอดมินไปถึง Discord |
| `frontend/app/components/ChatInterface.js` | UI แชทพร้อมอัปเดตแบบเรียลไทม์ | ส่วนต่อผู้ใช้สำหรับแอดมินตอบกลับ |
| `frontend/app/api/auth/[...nextauth]/route.js` | การยืนยันตัวตน Discord OAuth2 | ตรวจสอบสิทธิ์บทบาทแอดมิน |
| `shared/models/Ticket.js` | เก็บ webhook URL ของแต่ละตั๋ว | เชื่อมโยงตั๋วกับ webhook |

### 📊 โมเดลฐานข้อมูล

| โมเดล | Collection | ฟิลด์สำคัญ |
|-------|-------------|------------|
| **User** | `users` | `discordId`, `isAdmin`, `ticketsResolved` |
| **Ticket** | `tickets` | `channelId`, `webhookUrl`, `webhookId`, `status` |
| **Message** | `messages` | `ticketId`, `authorId`, `content`, `isFromWeb` |

### 🌐 API Endpoints

#### Backend API (`localhost:3001`)

| Method | Endpoint | คำอธิบาย |
|--------|----------|-------------|
| GET | `/api/tickets` | ดึงตั๋วทั้งหมด (กรองตามสถานะ) |
| GET | `/api/tickets/:id` | ดึงตั๋วเดียว |
| POST | `/api/tickets/:id/close` | ปิดตั๋ว |
| GET | `/api/tickets/stats/overview` | สถิติรวมของตั๋ว |
| GET | `/api/messages/:ticketId` | ดึงข้อความของตั๋ว |
| POST | `/api/messages` | สร้างข้อความ (ภายใน) |
| GET | `/api/users/:discordId` | ดึงผู้ใช้ด้วย Discord ID |
| POST | `/api/users` | สร้าง/อัปเดตผู้ใช้ |
| GET | `/api/users/stats/admins` | ตารางผู้นำแอดมิน |
| **POST** | **`/api/webhook/send`** | **⚠️ เรียกใช้ webhook (สำคัญที่สุด)** |

#### หน้า Frontend (`localhost:3000`)

| Route | หน้า | สิทธิ์การเข้าถึง |
|-------|------|--------|
| `/` | หน้า Landing | สาธารณะ |
| `/dashboard` | ตั๋วที่กำลังดำเนินการ | แอดมินเท่านั้น |
| `/dashboard/reports` | สถิติ | แอดมินเท่านั้น |
| `/api/auth/*` | NextAuth OAuth | สาธารณะ |
| `/auth/error` | ข้อผิดพลาดการยืนยันตัวตน | สาธารณะ |

### 🔌 Socket.io Events

#### ส่งออกจากบอท

| Event | ข้อมูล | วัตถุประสงค์ |
|-------|------|---------|
| `ticket_created` | `{ ticketId, ticketNumber, ... }` | สร้างตั๋วใหม่ |
| `new_message` | `{ ticketId, message }` | ข้อความใหม่ในตั๋ว |

#### ส่งออกจาก Backend

| Event | ข้อมูล | วัตถุประสงค์ |
|-------|------|---------|
| `new_message` | `{ ticketId, message }` | ข้อความส่งผ่าน webhook |
| `close_ticket_request` | `{ channelId, adminId }` | ปิดตั๋วจากเว็บ |

#### Client Events (Frontend/Bot)

| Event | ข้อมูล | วัตถุประสงค์ |
|-------|------|---------|
| `join_ticket` | `ticketId` | เข้าร่วมห้องตั๋วเพื่ออัปเดต |
| `leave_ticket` | `ticketId` | ออกจากห้องตั๋ว |

---

## Dependencies ของแต่ละส่วน

### Dependencies ของบอท
```json
{
  "discord.js": "^14.14.1",      // Wrapper สำหรับ Discord API
  "socket.io-client": "^4.7.4",  // การสื่อสารแบบเรียลไทม์
  "mongoose": "^8.1.1",          // MongoDB ODM
  "dotenv": "^16.4.1"            // ตัวแปรสภาพแวดล้อม
}
```

### Dependencies ของ Backend
```json
{
  "express": "^4.18.2",          // เว็บเฟรมเวิร์ก
  "socket.io": "^4.7.4",         // เซิร์ฟเวอร์ WebSocket
  "axios": "^1.6.7",             // HTTP client (สำหรับ webhooks)
  "mongoose": "^8.1.1",          // MongoDB ODM
  "cors": "^2.8.5",              // CORS middleware
  "dotenv": "^16.4.1"            // ตัวแปรสภาพแวดล้อม
}
```

### Dependencies ของ Frontend
```json
{
  "next": "^14.1.0",             // React framework
  "react": "^18.2.0",            // React library
  "next-auth": "^4.24.5",        // Discord OAuth2
  "socket.io-client": "^4.7.4",  // อัปเดตแบบเรียลไทม์
  "axios": "^1.6.7",             // HTTP client
  "date-fns": "^3.3.1",          // จัดรูปแบบวันที่
  "tailwindcss": "^3.4.1"        // CSS framework
}
```

---

## การไหลของข้อมูล

### 1. การไหลของการสร้างตั๋ว
```
ผู้ใช้คลิกปุ่ม (Discord)
  ↓
บอทสร้างช่อง
  ↓
บอทสร้าง webhook ⚠️
  ↓
บันทึกลง MongoDB (webhookUrl)
  ↓
ส่ง Socket.io event
  ↓
อัปเดตแดชบอร์ดเว็บ
```

### 2. การไหลของข้อความผู้ใช้
```
ผู้ใช้ส่งข้อความ (Discord)
  ↓
บอทจับข้อความ
  ↓
บันทึกลง MongoDB
  ↓
ส่ง Socket.io event
  ↓
แดชบอร์ดเว็บแสดงข้อความ
```

### 3. การไหลของการตอบกลับแอดมิน
```
แอดมินพิมพ์ในแดชบอร์ดเว็บ
  ↓
POST ไปที่ /api/webhook/send
  ↓
Backend ดึง webhook URL จาก MongoDB ⚠️
  ↓
Backend เรียกใช้ Discord webhook ⚠️
  ↓
ข้อความปรากฏใน Discord
  ↓
บันทึกลง MongoDB
  ↓
ส่ง Socket.io event
  ↓
อัปเดตแดชบอร์ดเว็บ
```

### 4. การไหลของการปิดตั๋ว
```
แอดมินคลิก "ปิด" (เว็บหรือ Discord)
  ↓
เรียก API หรือคลิกปุ่ม
  ↓
ส่ง Socket.io event ไปหาบอท
  ↓
บอทลบช่อง
  ↓
อัปเดตสถานะตั๋วใน MongoDB
  ↓
อัปเดตสถิติแอดมิน
```

---

## แผนที่ตัวแปรสภาพแวดล้อม

| ตัวแปร | ใช้โดย | วัตถุประสงค์ |
|----------|---------|---------|
| `DISCORD_BOT_TOKEN` | Bot | การยืนยันตัวตนของบอท |
| `DISCORD_CLIENT_ID` | Frontend | OAuth2 client ID |
| `DISCORD_CLIENT_SECRET` | Frontend | OAuth2 client secret |
| `DISCORD_GUILD_ID` | Bot, Frontend | เซิร์ฟเวอร์ Discord เป้าหมาย |
| `DISCORD_ADMIN_ROLE_ID` | Bot, Frontend | การตรวจสอบบทบาทแอดมิน |
| `DISCORD_TICKET_CATEGORY_ID` | Bot | ที่ที่จะสร้างตั๋ว |
| `DISCORD_SETUP_CHANNEL_ID` | Bot | ตำแหน่งปุ่มตั้งค่า |
| `MONGODB_URI` | ทั้งหมด | การเชื่อมต่อฐานข้อมูล |
| `BACKEND_URL` | Backend | URL เซิร์ฟเวอร์ Backend |
| `NEXT_PUBLIC_BACKEND_URL` | Frontend | API endpoint |
| `NEXTAUTH_SECRET` | Frontend | การเข้ารหัส session |
| `NEXTAUTH_URL` | Frontend | URL callback ของ Auth |
| `SOCKET_IO_PORT` | Backend | พอร์ต Socket.io |
| `NEXT_PUBLIC_SOCKET_URL` | Frontend, Bot | การเชื่อมต่อ Socket.io |

---

## การจัดสรรพอร์ต

| บริการ | พอร์ต | ตั้งค่าผ่าน |
|---------|------|------------------|
| Next.js Frontend | 3000 | `next dev -p PORT` |
| Express Backend | 3001 | `BACKEND_PORT` |
| Socket.io Server | 3002 | `SOCKET_IO_PORT` |
| MongoDB | 27017 | `MONGODB_URI` |

---

## การไหลของการยืนยันตัวตน

```
ผู้ใช้เข้าเยี่ยมชม /dashboard
  ↓
ยังไม่ได้ยืนยันตัวตน?
  ↓
ส่งต่อไปที่ /
  ↓
คลิก "เข้าสู่ระบบด้วย Discord"
  ↓
ส่งต่อไปยัง Discord OAuth
  ↓
ผู้ใช้อนุญาต
  ↓
Callback ไปที่ /api/auth/callback/discord
  ↓
NextAuth ตรวจสอบ:
  - ผู้ใช้อยู่ในเซิร์ฟเวอร์หรือไม่? ✓
  - มีบทบาทแอดมินหรือไม่? ✓
  ↓
สร้าง/อัปเดตผู้ใช้ใน MongoDB
  ↓
สร้าง session
  ↓
ส่งต่อไปที่ /dashboard ✓
```

---

## การใช้งานฟีเจอร์หลัก

| ฟีเจอร์ | การใช้งาน |
|---------|----------------|
| **การสร้างตั๋ว** | Discord.js button interaction → สร้างช่อง + webhook |
| **อัปเดตแบบเรียลไทม์** | Socket.io rooms ต่อหนึ่งตั๋ว |
| **การยืนยันตัวตนแอดมิน** | NextAuth + Discord OAuth2 + การตรวจสอบ Role |
| **การตอบกลับแอดมิน** | การเรียกใช้ webhook พร้อม override username/avatar |
| **ประวัติข้อความ** | MongoDB Message collection |
| **สถิติแอดมิน** | User model พร้อม ticketsResolved counter |
| **การปิดตั๋ว** | ลบช่อง → อัปเดต MongoDB → อัปเดตสถิติ |

---

## สรุป

นี่คือระบบตั๋ว Discord **ระดับมืออาชีพ พร้อมใช้งานจริง** ที่มี:

✅ **36 ไฟล์** จัดระเบียบเป็น 4 แพ็คเกจหลัก
✅ **3 บริการ** (Bot, Backend, Frontend) ทำงานร่วมกัน
✅ **MongoDB** สำหรับจัดเก็บข้อมูลถาวร
✅ **Socket.io** สำหรับซิงโครไนซ์แบบเรียลไทม์
✅ **Discord Webhooks** สำหรับการตอบกลับของแอดมินแบบธรรมชาติ
✅ **Discord OAuth2** สำหรับการยืนยันตัวตนที่ปลอดภัย
✅ **Tailwind CSS** สำหรับ UI สมัยใหม่
✅ **เอกสารครอบคลุม** (README, SETUP_GUIDE, WEBHOOK_SYSTEM)

**ไฟล์สำคัญที่สุดที่ต้องเข้าใจ:**
1. `bot/handlers/ticketCreate.js` - การสร้าง webhook
2. `backend/routes/webhook.js` - การเรียกใช้ webhook
3. `frontend/app/components/ChatInterface.js` - Chat UI
4. `shared/models/Ticket.js` - การจัดเก็บ webhook

**ระบบ webhook** คือนวัตกรรมทางเทคโนโลยีที่ทำให้ระบบนี้พิเศษ!
