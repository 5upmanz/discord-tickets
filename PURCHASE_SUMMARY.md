# 🎯 Purchase System - Quick Summary

## ✅ Features Implemented

### 1. PromptPay QR Code
- ✅ Auto-generate QR Code ตามราคาแพ็กเกจ
- ✅ ใช้เลขบัตรประชาชน (ID Card) เป็น PromptPay ID
- ✅ แสดง QR Code พร้อมข้อมูลการโอนเงิน
- ✅ API Endpoint: `GET /api/orders/qr/:packageType`

### 2. Bank Account Verification
- ✅ ตรวจสอบเลขบัญชีปลายทาง (Receiver)
- ✅ รองรับทั้งเลขบัญชีเต็ม (10 หลัก) และย่อ (7 หลัก)
- ✅ รองรับรูปแบบ: `7602978673`, `760-2-97867-3`, `2978673`
- ✅ SlipMate API ส่ง receiver.account.value มาเพื่อตรวจสอบ

### 3. Slip Verification
- ✅ ตรวจสอบจำนวนเงิน (ต้อง >= ราคา)
- ✅ ตรวจสอบเลขบัญชีปลายทาง
- ✅ บันทึกวันที่โอน
- ✅ บันทึก Slip Data เต็มรูปแบบ

## 📁 Files Created/Updated

### New Files:
```
backend/
├── utils/
│   └── promptpay.js ✅ (PromptPay QR generator)
└── routes/
    └── orders.js ✅ (Updated with QR endpoint)

frontend/
└── app/
    └── purchase/
        └── page.js ✅ (Updated with QR display)

scripts/
├── setupPurchase.sh ✅ (Setup script)
└── testEmail.js (Existing)

docs/
├── PURCHASE_SYSTEM.md ✅ (Updated)
├── INSTALL_PROMPTPAY.txt ✅
└── PURCHASE_SUMMARY.md ✅ (This file)

.env.example ✅ (Updated)
```

## 🔑 Environment Variables

ต้องเพิ่มใน `.env`:

```env
# Bank Account (for SlipMate verification)
BANK_ACCOUNT_FULL=7602978673
BANK_ACCOUNT_SHORT=2978673

# PromptPay (for QR Code)
PROMPTPAY_ID_CARD=1101800837779

# Email & SlipMate (ต้องมีอยู่แล้ว)
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SLIPMATE_API_KEY=your_key
```

## 🚀 Installation

```bash
# 1. Install packages
cd backend
npm install promptpay-qr qrcode

# 2. Update .env
# เพิ่ม BANK_ACCOUNT_FULL, BANK_ACCOUNT_SHORT, PROMPTPAY_ID_CARD

# 3. Restart backend
node server.js
```

## 🧪 Testing

### 1. Test QR Code Generation
```
เปิด: http://localhost:3000/purchase
เลือกแพ็กเกจ → ดู QR Code
```

### 2. Test API Endpoint
```bash
curl http://localhost:3001/api/orders/qr/pro
```

Response:
```json
{
  "qrCode": "data:image/png;base64,...",
  "amount": 359,
  "promptpayId": "1101800837779"
}
```

### 3. Test Full Flow
1. เปิด http://localhost:3000/purchase
2. เลือก Pro Package (฿359)
3. เห็น QR Code พร้อมข้อมูลบัญชี
4. สแกน QR ด้วยแอพธนาคาร
5. โอนเงิน ฿359
6. อัปโหลดสลิป
7. SlipMate ตรวจสอบ:
   - ✅ Amount: 359
   - ✅ Receiver: 7602978673 (หรือ 2978673)
8. Auto-generate Key
9. ส่ง Email

## 📊 SlipMate Response Structure

```json
{
  "success": true,
  "data": {
    "amount": "359.00",
    "date": "2026-03-18T10:30:00",
    "receiver": {
      "account": {
        "value": "760-2-97867-3",  // ← นี่คือที่เราตรวจสอบ
        "bank": {
          "short": "scb",
          "full": "ธนาคารไทยพาณิชย์"
        }
      },
      "name": "นาย ธนวัฒน์ คำสระ"
    }
  }
}
```

## 🎨 UI Updates

### Purchase Page - Step 2

```
┌─────────────────────────────────────┐
│  ชำระเงิน Pro Package               │
├─────────────┬───────────────────────┤
│ข้อมูลโอนเงิน│   PromptPay QR Code   │
│             │                       │
│ 🏦 SCB      │       [QR CODE]       │
│ 📱 760-..   │                       │
│ 👤 ธนวัฒน์   │   สแกนเพื่อจ่าย      │
│ 💰 ฿359     │       ฿359            │
└─────────────┴───────────────────────┘
```

## 🔒 Security Checks

### Slip Verification Checks:
1. ✅ **Amount**: Must >= package price
2. ✅ **Receiver Account**: Must match BANK_ACCOUNT_FULL or BANK_ACCOUNT_SHORT
3. ✅ **Transfer Date**: Recorded for audit

### Error Cases:
- ❌ Amount < Price → "จำนวนเงินไม่ถูกต้อง"
- ❌ Wrong Account → "เลขบัญชีปลายทางไม่ถูกต้อง"
- ❌ Slip Invalid → "ไม่สามารถตรวจสอบสลิปได้"

## 📝 Order Flow

```
User เลือกแพ็กเกจ
  ↓
Generate PromptPay QR Code (API call)
  ↓
Display QR + Bank Info
  ↓
User สแกน QR → โอนเงิน
  ↓
User อัปโหลดสลิป
  ↓
Backend → SlipMate API
  ↓
Verify:
  ✓ amount >= 359
  ✓ receiver = 7602978673
  ↓
Generate Product Key
  ↓
Send Email
  ↓
Success!
```

## 🎓 Example Usage

### Scenario 1: ลูกค้าซื้อ Pro Package

1. **User**: เลือก Pro (฿359)
2. **System**: Generate QR Code with amount=359
3. **User**: สแกน QR → ยืนยันโอน
4. **User**: อัปโหลดสลิป
5. **SlipMate**:
   - Amount: 359.00 ✅
   - Receiver: 760-2-97867-3 ✅
6. **System**: Generate `PRO-XXXX-XXXX-XXXX-XXXX`
7. **System**: Email → customer@email.com
8. **User**: Activate key → Create workspace

### Scenario 2: เลขบัญชีผิด

1. **User**: โอนเข้าบัญชีอื่น
2. **SlipMate**: Receiver: 123-4-56789-0 ≠ 760-2-97867-3 ❌
3. **System**: Return error "เลขบัญชีปลายทางไม่ถูกต้อง"
4. **User**: โอนใหม่เข้าบัญชีที่ถูกต้อง

## 🛠️ Maintenance

### Update Bank Account
แก้ไขใน `.env`:
```env
BANK_ACCOUNT_FULL=xxxxxxxx
BANK_ACCOUNT_SHORT=xxxxxx
```

### Update PromptPay ID
แก้ไขใน `.env`:
```env
PROMPTPAY_ID_CARD=1301234567890
```

**หมายเหตุ**: ไม่ต้องแก้ไข code เลย แค่ update .env!

## 📞 Support

หากมีปัญหา:
1. ตรวจสอบ logs ใน console
2. ดู order.errorMessage ใน database
3. ทดสอบ SlipMate API ด้วยตัวอย่างสลิป
4. ตรวจสอบค่า env variables

---

**System Ready!** 🚀

สามารถเริ่มใช้งานได้ทันทีหลัง setup .env และ restart backend
