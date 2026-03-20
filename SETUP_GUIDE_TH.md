# ระบบตั๋ว Discord - คู่มือการติดตั้ง

## 🚀 คู่มือเริ่มต้นอย่างรวดเร็ว

ทำตามขั้นตอนเหล่านี้เพื่อเริ่มใช้งานระบบตั๋ว Discord ของคุณ

### ข้อกำหนดเบื้องต้น

- Node.js (v18 ขึ้นไป)
- MongoDB (ติดตั้งในเครื่องหรือ MongoDB Atlas)
- แอปพลิเคชันบอท Discord

---

## ขั้นตอนที่ 1: การตั้งค่าบอท Discord

### 1.1 สร้างแอปพลิเคชัน Discord

1. ไปที่ [Discord Developer Portal](https://discord.com/developers/applications)
2. คลิก "New Application" และตั้งชื่อ
3. ไปที่ส่วน "Bot" ในแถบด้านซ้าย
4. คลิก "Add Bot"
5. **เปิดใช้งาน Privileged Gateway Intents เหล่านี้:**
   - ✅ SERVER MEMBERS INTENT
   - ✅ MESSAGE CONTENT INTENT

### 1.2 รับ Bot Token

1. ในส่วนบอท คลิก "Reset Token" และคัดลอกมัน
2. เก็บโทเค็นนี้ไว้ - คุณจะต้องใช้มันในไฟล์ `.env`

### 1.3 ตั้งค่า OAuth2

1. ไปที่ "OAuth2" > "General"
2. คัดลอก **Client ID** และ **Client Secret** ของคุณ
3. เพิ่ม redirect URL นี้:
   ```
   http://localhost:3000/api/auth/callback/discord
   ```

### 1.4 สร้าง URL เชิญบอท

1. ไปที่ "OAuth2" > "URL Generator"
2. เลือก scopes เหล่านี้:
   - ✅ `bot`
   - ✅ `identify`
   - ✅ `guilds`
   - ✅ `guilds.members.read`

3. เลือกสิทธิ์บอทเหล่านี้:
   - ✅ View Channels
   - ✅ Send Messages
   - ✅ Manage Channels
   - ✅ Manage Webhooks
   - ✅ Read Message History

4. คัดลอก URL ที่สร้างและเชิญบอทไปยังเซิร์ฟเวอร์ Discord ของคุณ

---

## ขั้นตอนที่ 2: การตั้งค่าเซิร์ฟเวอร์ Discord

### 2.1 สร้างบทบาทแอดมิน

1. ในเซิร์ฟเวอร์ Discord ของคุณ ไปที่ Server Settings > Roles
2. สร้างบทบาทใหม่ชื่อ "Admin" (หรือชื่ออื่นที่คุณต้องการ)
3. กำหนดบทบาทนี้ให้กับผู้ใช้ที่ควรเข้าถึงแดชบอร์ดเว็บ
4. คลิกขวาที่บทบาทและ "Copy Role ID" (เปิดใช้งาน Developer Mode ก่อน)

### 2.2 สร้างหมวดหมู่ตั๋ว

1. สร้างหมวดหมู่ใหม่ในเซิร์ฟเวอร์ Discord ชื่อ "Tickets"
2. คลิกขวาที่หมวดหมู่และ "Copy Category ID"

### 2.3 สร้างช่องตั้งค่า

1. สร้างช่องที่จะแสดงปุ่ม "สร้างตั๋ว"
2. คลิกขวาที่ช่องและ "Copy Channel ID"

### 2.4 รับ Server ID

1. คลิกขวาที่ไอคอนเซิร์ฟเวอร์และ "Copy Server ID"

---

## ขั้นตอนที่ 3: การตั้งค่าสภาพแวดล้อม

1. คัดลอกไฟล์ตัวอย่างสภาพแวดล้อม:
   ```bash
   cp .env.example .env
   ```

2. แก้ไข `.env` ด้วยค่าของคุณ:

```env
# การตั้งค่าบอท Discord
DISCORD_BOT_TOKEN=bot_token_ของคุณจากขั้นตอน_1.2
DISCORD_CLIENT_ID=client_id_ของคุณจากขั้นตอน_1.3
DISCORD_CLIENT_SECRET=client_secret_ของคุณจากขั้นตอน_1.3
DISCORD_GUILD_ID=server_id_ของคุณจากขั้นตอน_2.4
DISCORD_ADMIN_ROLE_ID=admin_role_id_ของคุณจากขั้นตอน_2.1
DISCORD_TICKET_CATEGORY_ID=category_id_ของคุณจากขั้นตอน_2.2
DISCORD_SETUP_CHANNEL_ID=channel_id_ของคุณจากขั้นตอน_2.3

# การตั้งค่า MongoDB (ใช้ connection string ของ MongoDB ของคุณ)
MONGODB_URI=mongodb://localhost:27017/discord-tickets

# การตั้งค่า Backend
BACKEND_PORT=3001
BACKEND_URL=http://localhost:3001

# การตั้งค่า Frontend
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXTAUTH_SECRET=รันคำสั่งนี้เพื่อสร้าง: openssl rand -base64 32
NEXTAUTH_URL=http://localhost:3000

# Discord OAuth2 Redirect
DISCORD_REDIRECT_URI=http://localhost:3000/api/auth/callback/discord

# Socket.io
SOCKET_IO_PORT=3002
NEXT_PUBLIC_SOCKET_URL=http://localhost:3002
```

**วิธีสร้าง NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

---

## ขั้นตอนที่ 4: การติดตั้ง

### 4.1 ติดตั้ง Dependencies หลัก
```bash
npm install
```

### 4.2 ติดตั้ง Dependencies ของแพ็คเกจทั้งหมด
```bash
# ติดตั้ง dependencies สำหรับแพ็คเกจทั้งหมด
cd shared && npm install && cd ..
cd bot && npm install && cd ..
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

หรือใช้สคริปต์สะดวก:
```bash
npm run install:all
```

---

## ขั้นตอนที่ 5: เริ่ม MongoDB

### ตัวเลือก A: MongoDB ในเครื่อง
```bash
# ตรวจสอบว่า MongoDB กำลังทำงาน
mongod
```

### ตัวเลือก B: MongoDB Atlas
1. สร้าง cluster ฟรีที่ [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. รับ connection string ของคุณ
3. อัปเดต `MONGODB_URI` ใน `.env` ด้วย Atlas connection string ของคุณ

---

## ขั้นตอนที่ 6: เริ่มแอปพลิเคชัน

### โหมด Development (บริการทั้งหมด)
```bash
npm run dev
```

นี่จะเริ่ม:
- 🤖 บอท Discord
- 🔌 Backend API (พอร์ต 3001) + Socket.io (พอร์ต 3002)
- 🌐 Next.js Frontend (พอร์ต 3000)

### เริ่มบริการแยก
```bash
# เทอร์มินัล 1 - บอท Discord
npm run dev:bot

# เทอร์มินัล 2 - Backend API
npm run dev:backend

# เทอร์มินัล 3 - Frontend
npm run dev:frontend
```

---

## ขั้นตอนที่ 7: ตรวจสอบการติดตั้ง

### 7.1 ตรวจสอบบอท Discord
- บอทของคุณควรออนไลน์ใน Discord
- ปุ่ม "สร้างตั๋ว" ควรปรากฏในช่องตั้งค่าของคุณ

### 7.2 ตรวจสอบแดชบอร์ดเว็บ
1. เปิด http://localhost:3000
2. คลิก "เข้าสู่ระบบด้วย Discord"
3. อนุญาตแอปพลิเคชัน
4. คุณควรถูกส่งไปยังแดชบอร์ด

### 7.3 ทดสอบการสร้างตั๋ว
1. ใน Discord คลิกปุ่ม "สร้างตั๋ว"
2. ควรมีการสร้างช่องส่วนตัวใหม่
3. ส่งข้อความในช่องตั๋ว
4. ตรวจสอบแดชบอร์ดเว็บ - ควรมีตั๋วปรากฏ
5. ตอบกลับจากแดชบอร์ดเว็บ - ข้อความของคุณควรปรากฏใน Discord

---

## ภาพรวมสถาปัตยกรรม

### ระบบ Webhook ทำงานอย่างไร

```
ผู้ใช้ใน Discord
    ↓
ส่งข้อความ
    ↓
บอทจับข้อความ → บันทึกลง MongoDB
    ↓
ส่ง Socket.io event
    ↓
แดชบอร์ดเว็บอัปเดตแบบเรียลไทม์
    ↓
แอดมินตอบกลับบนเว็บ
    ↓
Backend ดึง webhook URL ของตั๋ว
    ↓
เรียกใช้ webhook ด้วยชื่อ/อวตารของแอดมิน
    ↓
ข้อความปรากฏใน Discord เป็นแอดมิน
```

### คอมโพเนนต์หลัก

1. **บอท Discord** (`/bot`)
   - จัดการการสร้างตั๋ว
   - สร้าง webhook สำหรับแต่ละตั๋ว
   - รับฟังข้อความในช่องตั๋ว
   - ส่ง Socket.io events

2. **Backend API** (`/backend`)
   - REST API สำหรับตั๋ว ข้อความ ผู้ใช้
   - **สำคัญ: เส้นทางการเรียกใช้ webhook** (`/api/webhook/send`)
   - เซิร์ฟเวอร์ Socket.io สำหรับอัปเดตแบบเรียลไทม์

3. **แดชบอร์ด Frontend** (`/frontend`)
   - การยืนยันตัวตน Discord OAuth2
   - อินเทอร์เฟซแชทแบบเรียลไทม์
   - รายงานและสถิติแอดมิน

4. **แพ็คเกจ Shared** (`/shared`)
   - MongoDB schemas (User, Ticket, Message)
   - การเชื่อมต่อฐานข้อมูล

---

## การ Deploy ไปยัง Production

### การใช้ PM2

```bash
# ติดตั้ง PM2 แบบ global
npm install -g pm2

# เริ่มบริการทั้งหมด
pm2 start ecosystem.config.js

# ดู logs
pm2 logs

# หยุดบริการ
pm2 stop all
```

### ตัวแปรสภาพแวดล้อมสำหรับ Production

อัปเดตเหล่านี้ใน `.env` สำหรับ production:
```env
BACKEND_URL=https://your-backend-domain.com
NEXT_PUBLIC_BACKEND_URL=https://your-backend-domain.com
NEXTAUTH_URL=https://your-frontend-domain.com
DISCORD_REDIRECT_URI=https://your-frontend-domain.com/api/auth/callback/discord
NEXT_PUBLIC_SOCKET_URL=https://your-backend-domain.com
```

อย่าลืมอัปเดต redirect URI ใน Discord Developer Portal!

---

## การแก้ไขปัญหา

### บอทไม่ตอบสนอง
- ✅ ตรวจสอบ bot token ใน `.env`
- ✅ ตรวจสอบว่า Privileged Gateway Intents เปิดใช้งานแล้ว
- ✅ ตรวจสอบว่าบอทมีสิทธิ์ที่เหมาะสมในเซิร์ฟเวอร์ Discord
- ✅ ตรวจสอบการเชื่อมต่อ MongoDB

### ไม่สามารถเข้าสู่ระบบในแดชบอร์ด
- ✅ ตรวจสอบว่าคุณมีบทบาทแอดมิน
- ✅ ตรวจสอบ Discord Client ID/Secret ใน `.env`
- ✅ ตรวจสอบ redirect URI ใน Discord Developer Portal
- ✅ ตรวจสอบว่า NEXTAUTH_SECRET ถูกตั้งค่าแล้ว

### ข้อความไม่ปรากฏใน Discord
- ✅ ตรวจสอบว่า webhook ถูกสร้างสำหรับตั๋ว
- ✅ ตรวจสอบ backend logs เพื่อหาข้อผิดพลาดการเรียกใช้ webhook
- ✅ ตรวจสอบว่า backend มีการเข้าถึงเครือข่ายไปยัง Discord APIs

### อัปเดตแบบเรียลไทม์ไม่ทำงาน
- ✅ ตรวจสอบการเชื่อมต่อ Socket.io ใน browser console
- ✅ ตรวจสอบว่า NEXT_PUBLIC_SOCKET_URL ถูกต้อง
- ✅ ตรวจสอบว่าเซิร์ฟเวอร์ Socket.io ของ backend กำลังทำงาน

---

## การสนับสนุนและการปรับแต่ง

### ไอเดียการปรับแต่ง

1. **เพิ่มการรองรับการอัปโหลดไฟล์** สำหรับข้อความตั๋ว
2. **การแจ้งเตือนทางอีเมล** เมื่อมีการสร้างตั๋วใหม่
3. **หมวดหมู่ตั๋ว** สำหรับประเภทการสนับสนุนที่แตกต่างกัน
4. **คำตอบสำเร็จรูป** สำหรับคำถามที่พบบ่อย
5. **ระบบลำดับความสำคัญของตั๋ว**
6. **การรองรับหลายภาษา**

### ดัชนีฐานข้อมูล

สำหรับประสิทธิภาพที่ดีขึ้นกับชุดข้อมูลขนาดใหญ่ พิจารณาเพิ่มดัชนี:
```javascript
// ใน MongoDB shell หรือ Compass
db.tickets.createIndex({ status: 1, createdAt: -1 })
db.messages.createIndex({ ticketId: 1, createdAt: 1 })
db.users.createIndex({ discordId: 1 }, { unique: true })
```

---

## 🎉 คุณพร้อมแล้ว!

ระบบตั๋ว Discord ของคุณพร้อมใช้งานแล้ว ขอให้สนุกกับการจัดการตั๋วด้วยแดชบอร์ดเว็บที่ทรงพลัง!

สำหรับคำถามหรือปัญหา ตรวจสอบ logs:
```bash
# Bot logs
cd bot && npm run dev

# Backend logs
cd backend && npm run dev

# Frontend logs (browser console)
เปิด DevTools > Console
```
