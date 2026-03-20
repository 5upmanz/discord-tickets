#!/bin/bash

# Purchase System Quick Setup Script

echo "🚀 Setting up Purchase System..."
echo ""

# Step 1: Install dependencies
echo "📦 Installing dependencies..."
cd backend
npm install nodemailer axios multer promptpay-qr qrcode

# Step 2: Check environment
echo ""
echo "✅ Dependencies installed!"
echo ""
echo "📝 Next steps:"
echo "1. Update your .env file with:"
echo "   - SMTP_HOST, SMTP_USER, SMTP_PASS"
echo "   - SLIPMATE_API_KEY"
echo "   - BANK_ACCOUNT_FULL=7602978673"
echo "   - BANK_ACCOUNT_SHORT=2978673"
echo "   - PROMPTPAY_ID_CARD=1101800837779"
echo ""
echo "2. Test email configuration:"
echo "   cd scripts && node testEmail.js"
echo ""
echo "3. Restart backend server:"
echo "   cd backend && node server.js"
echo ""
echo "4. Test purchase page:"
echo "   http://localhost:3000/purchase"
echo ""
echo "🎉 Setup complete! Check PURCHASE_SYSTEM.md for more details."
