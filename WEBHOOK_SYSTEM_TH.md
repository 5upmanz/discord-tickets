# 🔗 ระบบ Webhook - การเจาะลึกทางเทคนิค

## ภาพรวม

ระบบ webhook คือ**ฟังก์ชันหลัก**ที่ช่วยให้แอดมินตอบกลับตั๋ว Discord จากแดชบอร์ดเว็บได้ เอกสารนี้อธิบายว่ามันทำงานอย่างไรอย่างละเอียด

---

## ปัญหา

เมื่อแอดมินตอบกลับตั๋วจากแดชบอร์ดเว็บ เราต้องการให้ข้อความ:
1. ✅ ปรากฏในช่อง Discord
2. ✅ แสดงชื่อของแอดมิน (เช่น "Admin John")
3. ✅ แสดงอวตาร Discord ของแอดมิน
4. ✅ ไม่ดูเหมือนข้อความของบอท

**วิธีแก้:** Discord Webhooks พร้อมการ override username/avatar

---

## มันทำงานอย่างไร (ทีละขั้นตอน)

### ขั้นตอนที่ 1: การสร้างตั๋ว
**ไฟล์:** `bot/handlers/ticketCreate.js`

```javascript
// เมื่อสร้างช่องตั๋ว ให้สร้าง webhook ทันที
const webhook = await ticketChannel.createWebhook({
  name: 'Ticket System',
  avatar: client.user.displayAvatarURL(),
  reason: `Webhook for ticket #${ticketNumber}`
});
```

**จุดสำคัญ:**
- แต่ละช่องตั๋วได้รับ webhook เฉพาะของตัวเอง
- Webhook URL ถูกเก็บใน MongoDB
- Webhook ID ถูกเก็บเพื่ออ้างอิงด้วย

### ขั้นตอนที่ 2: การจัดเก็บข้อมูล Webhook
**ไฟล์:** `shared/models/Ticket.js`

```javascript
const ticket = new Ticket({
  channelId: ticketChannel.id,
  webhookUrl: webhook.url,      // ⚠️ สำคัญมาก
  webhookId: webhook.id,
  userId: user.id,
  // ... ฟิลด์อื่นๆ
});
```

**Schema ฐานข้อมูล:**
```
Ticket {
  channelId: "123456789",
  webhookUrl: "https://discord.com/api/webhooks/987654321/token_here",
  webhookId: "987654321",
  ...
}
```

### ขั้นตอนที่ 3: แอดมินส่งข้อความจากแดชบอร์ดเว็บ
**ไฟล์:** `frontend/app/components/ChatInterface.js`

```javascript
// แอดมินพิมพ์ข้อความในอินเทอร์เฟซเว็บ
await axios.post(`${BACKEND_URL}/api/webhook/send`, {
  ticketId: ticket._id,
  content: newMessage,
  adminId: session.user.discordId,
  adminUsername: session.user.name,
  adminAvatar: session.user.avatarUrl
});
```

### ขั้นตอนที่ 4: Backend ดึง Webhook URL
**ไฟล์:** `backend/routes/webhook.js`

```javascript
// ค้นหาตั๋วเพื่อรับ webhook URL
const ticket = await Ticket.findById(ticketId);
const webhookUrl = ticket.webhookUrl;

// เตรียม webhook payload พร้อมชื่อและอวตารที่กำหนดเอง
const webhookPayload = {
  content: content,
  username: `Admin ${adminUsername}`,    // ⚠️ Override username
  avatar_url: adminAvatar,                // ⚠️ Override avatar
};
```

### ขั้นตอนที่ 5: เรียกใช้ Webhook ไปยัง Discord
**ไฟล์:** `backend/routes/webhook.js`

```javascript
// ส่งคำขอ POST ไปยัง Discord webhook
const webhookResponse = await axios.post(webhookUrl, webhookPayload, {
  params: { wait: true }  // รอให้ Discord ยืนยัน
});

// Discord ส่งคืนข้อความที่สร้าง
const discordMessage = webhookResponse.data;
```

### ขั้นตอนที่ 6: บันทึกลงฐานข้อมูลและส่ง Socket Event
**ไฟล์:** `backend/routes/webhook.js`

```javascript
// บันทึกข้อความลง MongoDB
const message = new Message({
  ticketId,
  messageId: discordMessage.id,
  authorId: adminId,
  content: content,
  isFromWeb: true,
  isFromAdmin: true
});
await message.save();

// ส่งไปยัง clients ที่เชื่อมต่อทั้งหมดผ่าน Socket.io
io.to(`ticket_${ticketId}`).emit('new_message', {
  ticketId,
  message
});
```

---

## ไดอะแกรมการไหลภาพ

```
┌─────────────────────────────────────────────────────────────┐
│                    การไหลของระบบ WEBHOOK                    │
└─────────────────────────────────────────────────────────────┘

1. ผู้ใช้คลิกปุ่ม "สร้างตั๋ว"
   │
   ▼
2. บอทสร้างช่องส่วนตัว
   │
   ▼
3. บอทสร้าง WEBHOOK สำหรับช่องนั้น ⚠️ สำคัญมาก
   │
   ├─ Webhook URL: https://discord.com/api/webhooks/xxxxx/token
   │
   ▼
4. บันทึก WEBHOOK URL ลง MONGODB
   │
   ├─ Ticket {
   │    webhookUrl: "https://...",
   │    channelId: "123",
   │    userId: "456"
   │  }
   │
   ▼
5. แอดมินเปิดดูตั๋วบนแดชบอร์ดเว็บ
   │
   ▼
6. แอดมินพิมพ์การตอบกลับในอินเทอร์เฟซเว็บ
   │
   ▼
7. FRONTEND ส่งไปยัง BACKEND API
   │
   ├─ POST /api/webhook/send
   │  {
   │    ticketId,
   │    content: "สวัสดี ช่วยอะไรได้บ้าง?",
   │    adminUsername: "John",
   │    adminAvatar: "https://..."
   │  }
   │
   ▼
8. BACKEND ดึง WEBHOOK URL จากฐานข้อมูล
   │
   ├─ const ticket = await Ticket.findById(ticketId)
   │  const webhookUrl = ticket.webhookUrl
   │
   ▼
9. BACKEND เรียกใช้ WEBHOOK ไปยัง DISCORD ⚠️ สำคัญมาก
   │
   ├─ POST https://discord.com/api/webhooks/xxxxx/token
   │  {
   │    content: "สวัสดี ช่วยอะไรได้บ้าง?",
   │    username: "Admin John",        ← OVERRIDE ชื่อ
   │    avatar_url: "https://..."      ← OVERRIDE อวตาร
   │  }
   │
   ▼
10. DISCORD รับคำขอ WEBHOOK
    │
    ├─ สร้างข้อความในช่องตั๋ว
    │  แสดง "Admin John" พร้อมอวตารของ John
    │
    ▼
11. BACKEND บันทึกข้อความลง MONGODB
    │
    ▼
12. BACKEND ส่ง SOCKET.IO EVENT
    │
    ▼
13. แดชบอร์ดเว็บอัปเดตแบบเรียลไทม์
    │
    ▼
14. ผู้ใช้เห็นการตอบกลับของแอดมินใน DISCORD ✅
```

---

## ตำแหน่งโค้ดสำคัญ

| คอมโพเนนต์ | ไฟล์ | บรรทัด/ฟังก์ชัน |
|-----------|------|---------------|
| **สร้าง Webhook** | `bot/handlers/ticketCreate.js` | `ticketChannel.createWebhook()` |
| **เก็บ Webhook** | `shared/models/Ticket.js` | ฟิลด์ `webhookUrl` |
| **Webhook API Route** | `backend/routes/webhook.js` | `POST /api/webhook/send` |
| **เรียกใช้ Webhook** | `backend/routes/webhook.js` | `axios.post(webhookUrl, ...)` |
| **Frontend ส่ง** | `frontend/app/components/ChatInterface.js` | `handleSendMessage()` |

---

## หมายเหตุสำคัญ

### ⚠️ ทำไมต้อง Webhook สำหรับแต่ละช่อง?

แต่ละช่องตั๋วต้องการ webhook เฉพาะของตัวเองเพราะ:
1. Webhooks เป็นเฉพาะช่อง
2. เมื่อแอดมินตอบกลับตั๋ว #1 ข้อความต้องไปที่ช่องของตั๋ว #1
3. เมื่อแอดมินตอบกลับตั๋ว #2 ข้อความต้องไปที่ช่องของตั๋ว #2

### ⚠️ การลบ Webhook อัตโนมัติ

เมื่อมีการลบช่องตั๋ว Discord จะลบ webhooks ทั้งหมดในช่องนั้นโดยอัตโนมัติ นี่คือเหตุผลที่เราไม่ต้องลบ webhook ด้วยตนเอง

### ⚠️ การ Override Username/Avatar

Discord webhooks อนุญาตให้ override:
- ✅ `username` - ชื่อที่แสดง
- ✅ `avatar_url` - รูปอวตาร

สิ่งนี้ทำให้มันดูเหมือนว่าแอดมินส่งข้อความโดยตรง!

### ⚠️ พารามิเตอร์ Wait

เราใช้ `?wait=true` เมื่อเรียกใช้ webhook เพราะ:
- ส่งคืนข้อมูลข้อความที่สร้าง
- ให้ message ID แก่เราเพื่อบันทึกในฐานข้อมูล
- ยืนยันว่าข้อความถูกส่งสำเร็จ

---

## สิ่งที่ทำให้ระบบนี้พิเศษ

### แนวทางแบบดั้งเดิม (ข้อความบอท)
```
❌ บอทพูดว่า: "Admin John ตอบกลับ: สวัสดี"
   - ดูเหมือนบอท
   - ไม่แสดงอวตารของแอดมิน
   - รู้สึกไม่เป็นส่วนตัว
```

### แนวทาง Webhook ของเรา
```
✅ แสดง: "Admin John" พร้อมอวตาร Discord จริงของ John
   - ดูเป็นธรรมชาติ
   - สัมผัสแบบส่วนตัว
   - การนำเสนอที่เป็นมืออาชีพ
```

---

## การทดสอบระบบ Webhook

### การทดสอบ 1: สร้างตั๋ว
```bash
1. คลิก "สร้างตั๋ว" ใน Discord
2. ตรวจสอบ MongoDB - ควรบันทึก webhook URL
3. ตรวจสอบว่า webhook มีอยู่ใน Discord (Server Settings > Integrations > Webhooks)
```

### การทดสอบ 2: การตอบกลับแอดมิน
```bash
1. เข้าสู่ระบบในแดชบอร์ดเว็บ
2. เลือกตั๋ว
3. พิมพ์ข้อความและส่ง
4. ตรวจสอบ Discord - ข้อความควรปรากฏเป็น "Admin ชื่อของคุณ"
5. ตรวจสอบอวตาร - ควรเป็นอวตาร Discord ของคุณ
```

### การทดสอบ 3: อัปเดตแบบเรียลไทม์
```bash
1. เปิดแดชบอร์ดเว็บในเบราว์เซอร์
2. ส่งข้อความจาก Discord ในช่องตั๋ว
3. ข้อความควรปรากฏในแดชบอร์ดเว็บทันที (Socket.io)
4. ตอบกลับจากแดชบอร์ดเว็บ
5. ข้อความควรปรากฏใน Discord พร้อมชื่อ/อวตารของคุณ
```

### แก้ไขปัญหา Webhook

**ถ้าข้อความไม่ปรากฏใน Discord:**

1. ตรวจสอบ webhook URL ในฐานข้อมูล:
```javascript
db.tickets.findOne({ _id: ObjectId("...") })
// ตรวจสอบว่ามีฟิลด์ webhookUrl
```

2. ทดสอบ webhook ด้วยตนเอง:
```bash
curl -X POST "WEBHOOK_URL_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "ข้อความทดสอบ",
    "username": "ผู้ใช้ทดสอบ"
  }'
```

3. ตรวจสอบ backend logs:
```bash
cd backend
npm run dev
# มองหา "Webhook executed successfully"
```

---

## การพิจารณาด้านความปลอดภัย

### การปกป้อง Webhook URL
- ⚠️ Webhook URLs มีข้อมูลลับ (tokens)
- ✅ ห้ามเปิดเผย webhook URLs ให้ frontend
- ✅ Backend ดึง webhook URL จากฐานข้อมูล
- ✅ Backend เรียกใช้ webhook ฝั่งเซิร์ฟเวอร์เท่านั้น

### ข้อจำกัดอัตรา
Discord webhooks มีข้อจำกัดอัตรา:
- 5 คำขอต่อ 2 วินาทีต่อ webhook
- ระบบของเราอยู่ภายใต้ข้อจำกัดนี้โดยธรรมชาติ

### การตรวจสอบ Webhook
```javascript
// ตรวจสอบว่าตั๋วมีอยู่และเปิดอยู่เสมอ
if (ticket.status === 'closed') {
  return res.status(400).json({ error: 'ไม่สามารถส่งไปยังตั๋วที่ปิดแล้ว' });
}
```

---

## ขั้นสูง: Webhook พร้อม Embeds

ส่ง rich embeds ผ่าน webhook (การปรับปรุงในอนาคต):

```javascript
const webhookPayload = {
  username: `Admin ${adminUsername}`,
  avatar_url: adminAvatar,
  embeds: [{
    title: 'อัปเดตตั๋ว',
    description: content,
    color: 0x5865F2,
    timestamp: new Date().toISOString(),
    footer: {
      text: 'ส่งจากแดชบอร์ดเว็บ'
    }
  }]
};
```

---

## สรุป

ระบบ webhook คือ**เวทมนตร์**ที่ทำให้ระบบตั๋วนี้ทำงานได้อย่างราบรื่น:

1. ✅ **แต่ละตั๋ว = หนึ่ง webhook เฉพาะ**
2. ✅ **Webhook URL เก็บใน MongoDB**
3. ✅ **Backend ดึง webhook URL เมื่อแอดมินตอบกลับ**
4. ✅ **Backend เรียกใช้ webhook ด้วยชื่อ/อวตารของแอดมิน**
5. ✅ **ข้อความปรากฏใน Discord อย่างธรรมชาติ**
6. ✅ **Socket.io ซิงค์อัปเดตแบบเรียลไทม์**

แนวทางนี้ให้ประสบการณ์การสนับสนุนแบบมืออาชีพและเรียลไทม์ที่รู้สึกเป็นธรรมชาติกับ Discord!
