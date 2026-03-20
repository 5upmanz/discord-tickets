# 🛒 Purchase System Setup Guide

## ระบบซื้อ Product Key อัตโนมัติ

ระบบนี้ใช้ SlipMate.ai API สำหรับตรวจสอบสลิปการโอนเงินและ auto-generate Product Key

---

## 📦 Packages ที่ต้อง Install

```bash
cd backend
npm install nodemailer axios multer promptpay-qr qrcode
```

---

## 🔧 Environment Variables

เพิ่ม variables เหล่านี้ใน `.env` file:

```env
# Email Configuration (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM_NAME=Discord Ticket System

# SlipMate.ai API
SLIPMATE_API_KEY=your_slipmate_api_key_here

# Bank Account (for SlipMate verification)
BANK_ACCOUNT_FULL=7602978673
BANK_ACCOUNT_SHORT=2978673

# PromptPay (for QR Code generation)
PROMPTPAY_ID_CARD=1101800837779
```

---

## 📧 การตั้งค่า Gmail SMTP

### วิธีที่ 1: ใช้ App Password (แนะนำ)

1. ไปที่ [Google Account Security](https://myaccount.google.com/security)
2. เปิด **2-Step Verification**
3. ไปที่ **App passwords**
4. สร้าง App password ใหม่
5. คัดลอก password 16 ตัวอักษร
6. ใส่ใน `SMTP_PASS` variable

### วิธีที่ 2: ใช้ Less secure app access (ไม่แนะนำ)

1. ไปที่ [Less secure app access](https://myaccount.google.com/lesssecureapps)
2. เปิดการอนุญาต
3. ใช้ password Google ปกติ

---

## 🔑 การสมัคร SlipMate.ai API

1. ไปที่ [SlipMate.ai](https://slipmate.ai)
2. สมัครสมาชิก
3. เข้าไปที่ Dashboard → API Keys
4. สร้าง API Key ใหม่
5. คัดลอก API Key
6. ใส่ใน `SLIPMATE_API_KEY` variable

**ราคา API:**
- Free tier: 50 ครั้ง/เดือน
- Pro tier: 1,000 ครั้ง/เดือน (299 บาท)
- Business tier: Unlimited (999 บาท)

---

## 🏦 ข้อมูลบัญชีธนาคาร

ข้อมูลบัญชีจะถูกแสดงในหน้า Purchase โดยอัตโนมัติ:
`frontend/app/purchase/page.js` (บรรทัด 117-130)

**ข้อมูลปัจจุบัน:**
- 🏦 ธนาคาร: ไทยพาณิชย์ (SCB)
- 📱 เลขที่บัญชี: 760-2-97867-3
- 👤 ชื่อบัญชี: นาย ธนวัฒน์ คำสระ
- 💳 PromptPay: 1101800837779 (เลขบัตรประชาชน)

**หมายเหตุ:**
- QR Code จะถูก generate อัตโนมัติด้วย PromptPay ID
- SlipMate จะตรวจสอบเลขบัญชีปลายทางอัตโนมัติ

---

## 🎯 การทดสอบระบบ

### 1. ทดสอบ Email

```bash
node scripts/testEmail.js
```

### 2. ทดสอบ SlipMate API

```bash
curl -X POST https://api.slipmate.ai/api/v1/verify \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"image": "BASE64_IMAGE", "log": true}'
```

### 3. ทดสอบหน้าซื้อ

1. เปิด http://localhost:3000
2. คลิก "จัดซื้อ Key"
3. เลือกแพ็กเกจ
4. กรอกอีเมล
5. อัปโหลดสลิปตัวอย่าง
6. ตรวจสอบ console logs

---

## 💳 PromptPay QR Code

### คุณสมบัติ

- ✅ **Auto-generate QR Code** ตามราคาแพ็กเกจ
- ✅ **Real-time generation** เมื่อเลือกแพ็กเกจ
- ✅ **Accurate amount** ระบุจำนวนเงินใน QR Code
- ✅ **ID Card support** ใช้เลขบัตรประชาชนเป็น PromptPay ID

### การตั้งค่า

1. **กำหนด PromptPay ID ใน .env:**
   ```env
   PROMPTPAY_ID_CARD=1101800837779
   ```

2. **QR Code จะ generate อัตโนมัติ:**
   - Pro Package: QR Code สำหรับ ฿359
   - Enterprise Package: QR Code สำหรับ ฿559

3. **User Actions:**
   - เลือกแพ็กเกจ → เห็น QR Code
   - สแกน QR ด้วยแอพธนาคาร
   - ยืนยันการโอนเงิน
   - อัปโหลดสลิปในหน้าเว็บ

### API Endpoint

```http
GET /api/orders/qr/:packageType
```

**Response:**
```json
{
  "qrCode": "data:image/png;base64,...",
  "amount": 359,
  "promptpayId": "1101800837779"
}
```

---

## 🔐 Bank Account Verification

### SlipMate ตรวจสอบอะไรบ้าง?

1. **จำนวนเงิน (Amount)**
   - ต้อง >= ราคาแพ็กเกจ
   - Pro: ฿359, Enterprise: ฿559

2. **เลขบัญชีปลายทาง (Receiver Account)**
   - ตรวจสอบกับ `BANK_ACCOUNT_FULL` หรือ `BANK_ACCOUNT_SHORT`
   - รองรับรูปแบบ: `7602978673`, `760-2-97867-3`, `2978673`

3. **วันที่โอน (Transfer Date)**
   - บันทึกเพื่อ audit trail

### การตั้งค่า Bank Account

```env
# เลขบัญชีเต็ม (10 หลัก)
BANK_ACCOUNT_FULL=7602978673

# เลขบัญชีย่อ (7 หลักท้าย)
BANK_ACCOUNT_SHORT=2978673
```

### ตัวอย่าง Slip Data จาก SlipMate

```json
{
  "amount": "359.00",
  "date": "2026-03-18T10:30:00",
  "receiver": {
    "account": {
      "value": "760-2-97867-3",
      "bank": {
        "short": "scb",
        "full": "ธนาคารไทยพาณิชย์"
      }
    },
    "name": "นาย ธนวัฒน์ คำสระ"
  },
  "sender": {
    "account": {
      "value": "xxx-x-xxxxx-x"
    }
  }
}
```

---

## 📋 Flow การทำงาน

```
User เลือกแพ็กเกจ
↓
กรอก Email + แสดง PromptPay QR Code
↓
User สแกน QR และโอนเงิน
↓
User อัปโหลดสลิป
↓
Frontend ส่งไป Backend
↓
Backend อัปโหลดรูปไป SlipMate.ai
↓
SlipMate ตรวจสอบสลิป:
  ✓ จำนวนเงิน (ต้อง >= ราคาแพ็กเกจ)
  ✓ วันที่โอน
  ✓ เลขบัญชีปลายทาง (ตรวจสอบกับ BANK_ACCOUNT)
↓
ถ้าถูกต้อง → Auto-generate Product Key
↓
บันทึก Order ลง Database
↓
ส่ง Email พร้อม Key ไปหาลูกค้า
↓
แสดงหน้า Success พร้อม Key
```

---

## 🗄️ Database Schema

### Orders Collection

```javascript
{
  orderId: "ORD-XXXX-XXXX",
  package: "pro" | "enterprise",
  price: 359 | 559,
  email: "customer@email.com",
  slipData: { ... }, // Full data from SlipMate
  slipImageUrl: "/uploads/slips/xxx.jpg",
  transferAmount: 359,
  transferDate: Date,
  bankAccount: "xxx-xxx-xxx",
  status: "pending" | "verifying" | "completed" | "failed",
  productKey: "PRO-XXXX-XXXX-XXXX-XXXX",
  emailSent: true,
  emailSentAt: Date,
  errorMessage: null,
  createdAt: Date,
  updatedAt: Date
}
```

---

## 🚨 Troubleshooting

### Email ไม่ส่ง

1. **ตรวจสอบ SMTP credentials**
   ```bash
   node scripts/testEmail.js
   ```

2. **Gmail บล็อก**
   - เปิด "Less secure app access"
   - หรือใช้ App Password

3. **ตรวจสอบ logs**
   ```
   Error sending email: ...
   ```

### SlipMate API Error

1. **API Key ไม่ถูกต้อง**
   - ตรวจสอบ `SLIPMATE_API_KEY`
   - ตรวจสอบว่า API Key ยังไม่หมดอายุ

2. **Quota เต็ม**
   - ตรวจสอบ usage ที่ SlipMate Dashboard
   - อัปเกรด plan ถ้าจำเป็น

3. **รูปภาพไม่ชัด**
   - ขอให้ลูกค้าถ่ายรูปใหม่
   - ควรชัดเจน ไม่เบลอ

### การตรวจสอบสลิปล้มเหลว

1. **จำนวนเงินไม่ตรง**
   - ตรวจสอบในหน้า Orders Management
   - อาจต้อง manual approve

2. **SlipMate ตรวจสอบไม่ผ่าน**
   - ดูใน `order.errorMessage`
   - อาจต้องตรวจสอบด้วยมือ

3. **เลขบัญชีปลายทางไม่ตรง**
   - Error: "เลขบัญชีปลายทางไม่ถูกต้อง"
   - สาเหตุ: ลูกค้าโอนผิดบัญชี
   - แก้ไข: ขอให้โอนเข้าบัญชี 760-2-97867-3
   - ตรวจสอบ: `BANK_ACCOUNT_FULL` และ `BANK_ACCOUNT_SHORT` ใน .env

4. **QR Code ไม่แสดง**
   - ตรวจสอบ `PROMPTPAY_ID_CARD` ใน .env
   - ต้องเป็นเลขบัตรประชาชน 13 หลัก
   - หรือเบอร์โทรศัพท์ 10 หลัก (เติม 0066 ด้านหน้า)

---

## 📊 Monitoring

### ดู Orders ทั้งหมด

```javascript
// ใน MongoDB Compass หรือ mongo shell
db.orders.find().sort({ createdAt: -1 })
```

### ดู Failed Orders

```javascript
db.orders.find({ status: "failed" })
```

### Resend Email

```bash
curl -X POST http://localhost:3001/api/orders/ORD-XXX/resend-email
```

---

## 💰 Pricing

### Pro Package - ฿359/เดือน
- 300 Tickets ต่อเดือน
- สูงสุด 50 Users
- Bot Support 24/7
- Priority Support

### Enterprise Package - ฿559/เดือน
- Unlimited Tickets
- Unlimited Users
- Bot Support 24/7
- Priority Support
- Custom Features

---

## 🎉 ขั้นตอนการเริ่มใช้งาน

1. **ติดตั้ง dependencies:**
   ```bash
   cd backend
   npm install nodemailer axios multer promptpay-qr qrcode
   ```

2. **ตั้งค่า Environment Variables:**
   - คัดลอก `.env.example` เป็น `.env`
   - กรอก SMTP credentials
   - กรอก SLIPMATE_API_KEY
   - กรอก BANK_ACCOUNT_FULL และ BANK_ACCOUNT_SHORT
   - กรอก PROMPTPAY_ID_CARD

   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   SLIPMATE_API_KEY=your_slipmate_key
   BANK_ACCOUNT_FULL=7602978673
   BANK_ACCOUNT_SHORT=2978673
   PROMPTPAY_ID_CARD=1101800837779
   ```

3. **Restart backend:**
   ```bash
   cd backend
   node server.js
   ```

4. **ทดสอบ:**
   - ทดสอบ Email: `node scripts/testEmail.js`
   - ทดสอบ QR Code: เปิด http://localhost:3000/purchase
   - เลือกแพ็กเกจ → ดู QR Code
   - สแกน QR → โอนเงิน → อัปโหลดสลิป

---

## 📞 Support

หากมีปัญหาในการใช้งาน กรุณาติดต่อทีมงาน

**ระบบพร้อมใช้งาน!** 🚀
