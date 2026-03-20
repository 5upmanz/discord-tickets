const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs').promises;
const Order = require('../../shared/models/Order');
const { ProductKey } = require('../../shared');
const { generatePromptPayQR } = require('../utils/promptpay');

// Configure multer for slip upload
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/slips');
    await fs.mkdir(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'slip-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only .png, .jpg and .jpeg format allowed!'));
  }
});

// Configure email transporter
const smtpPort = parseInt(process.env.SMTP_PORT) || 587;
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: smtpPort,
  secure: smtpPort === 465, // true for 465 (SSL), false for 587 (TLS)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

/**
 * GET /api/orders/packages - Get available packages
 */
router.get('/packages', async (req, res) => {
  try {
    const packages = {
      trial: Order.getPackageDetails('trial'),
      pro: Order.getPackageDetails('pro'),
      enterprise: Order.getPackageDetails('enterprise')
    };

    res.json({ packages });
  } catch (error) {
    console.error('Error getting packages:', error);
    res.status(500).json({ error: 'Failed to get packages' });
  }
});

/**
 * GET /api/orders/qr/:packageType - Generate PromptPay QR Code
 */
router.get('/qr/:packageType', async (req, res) => {
  try {
    const { packageType } = req.params;

    // Get package details
    const packageDetails = Order.getPackageDetails(packageType);
    if (!packageDetails) {
      return res.status(400).json({ error: 'Invalid package type' });
    }

    // Get PromptPay ID from env
    const promptpayId = process.env.PROMPTPAY_ID_CARD;
    if (!promptpayId) {
      return res.status(500).json({ error: 'PromptPay ID not configured' });
    }

    // Generate QR Code
    const qrCodeImage = await generatePromptPayQR(promptpayId, packageDetails.price);

    res.json({
      qrCode: qrCodeImage,
      amount: packageDetails.price,
      promptpayId: promptpayId
    });

  } catch (error) {
    console.error('Error generating QR code:', error);
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

/**
 * POST /api/orders/trial - Create free trial order
 */
router.post('/trial', async (req, res) => {
  try {
    const { email } = req.body;

    // Validation
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if email already has an active trial
    const existingTrial = await Order.findOne({
      email: email.toLowerCase(),
      package: 'trial',
      status: 'completed'
    });

    if (existingTrial) {
      return res.status(400).json({
        error: 'อีเมลนี้เคยใช้ทดลองแล้ว กรุณาใช้อีเมลอื่นหรือซื้อแพ็กเกจ'
      });
    }

    // Get trial package details
    const packageDetails = Order.getPackageDetails('trial');

    // Create order
    const orderId = Order.generateOrderId();
    const order = new Order({
      orderId,
      package: 'trial',
      price: 0,
      email: email.toLowerCase(),
      status: 'completed' // Trial is immediately completed
    });

    await order.save();

    // Generate product key for trial
    const keyString = ProductKey.generateKey('trial');
    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + packageDetails.durationDays);

    const productKey = new ProductKey({
      key: keyString,
      plan: 'trial',
      maxUsers: packageDetails.maxUsers,
      maxTicketsPerMonth: packageDetails.maxTicketsPerMonth,
      durationDays: packageDetails.durationDays,
      validUntil: validUntil,
      generatedBy: 'auto-trial',
      notes: `Trial key from order ${orderId}`
    });

    await productKey.save();

    // Update order with product key
    order.productKey = productKey.key;
    await order.save();

    // Send email (don't fail if email fails)
    try {
      await sendProductKeyEmail(email, productKey.key, packageDetails, order.orderId);
      order.emailSent = true;
      order.emailSentAt = new Date();
      await order.save();
    } catch (emailError) {
      console.error('Failed to send trial email:', emailError.message);
      // Continue without failing - user can see key on success page
    }

    res.json({
      success: true,
      message: order.emailSent
        ? 'สร้าง Trial Key สำเร็จ! กรุณาตรวจสอบ Email ของคุณ'
        : 'สร้าง Trial Key สำเร็จ! (ไม่สามารถส่ง Email ได้ กรุณาบันทึก Key ไว้)',
      orderId: order.orderId,
      productKey: productKey.key,
      email,
      emailSent: order.emailSent
    });

  } catch (error) {
    console.error('Error creating trial:', error);
    res.status(500).json({ error: 'Failed to create trial' });
  }
});

/**
 * POST /api/orders/create - Create new order and verify slip
 */
router.post('/create', upload.single('slip'), async (req, res) => {
  try {
    const { email, package: packageType } = req.body;

    // Validation
    if (!email || !packageType) {
      return res.status(400).json({ error: 'Email and package are required' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Slip image is required' });
    }

    // Get package details
    const packageDetails = Order.getPackageDetails(packageType);
    if (!packageDetails) {
      return res.status(400).json({ error: 'Invalid package type' });
    }

    // Create order
    const orderId = Order.generateOrderId();
    const order = new Order({
      orderId,
      package: packageType,
      price: packageDetails.price,
      email,
      slipImageUrl: `/uploads/slips/${req.file.filename}`,
      status: 'verifying'
    });

    await order.save();

    // Verify slip with SlipMate.ai
    try {
      const slipVerification = await verifySlipWithSlipMate(req.file.path);

      if (!slipVerification.success) {
        order.status = 'failed';
        order.errorMessage = 'Slip verification failed';
        await order.save();

        return res.status(400).json({
          error: 'ไม่สามารถตรวจสอบสลิปได้ กรุณาตรวจสอบความชัดเจนของรูปภาพ',
          orderId: order.orderId
        });
      }

      // Check amount
      const transferAmount = parseFloat(slipVerification.data.amount);
      if (transferAmount < packageDetails.price) {
        order.status = 'failed';
        order.errorMessage = `Amount mismatch: expected ${packageDetails.price}, got ${transferAmount}`;
        await order.save();

        return res.status(400).json({
          error: `จำนวนเงินไม่ถูกต้อง คาดหวัง ${packageDetails.price} บาท แต่ได้รับ ${transferAmount} บาท`,
          orderId: order.orderId
        });
      }

      // Check bank account (receiver)
      const receiverAccount = slipVerification.data.receiver?.account?.value || '';
      const expectedAccountFull = process.env.BANK_ACCOUNT_FULL || '';
      const expectedAccountShort = process.env.BANK_ACCOUNT_SHORT || '';

      // Check if receiver account matches (full or short)
      const isAccountMatch =
        receiverAccount.includes(expectedAccountFull) ||
        receiverAccount.includes(expectedAccountShort) ||
        receiverAccount.replace(/-/g, '').includes(expectedAccountFull) ||
        receiverAccount.replace(/-/g, '').includes(expectedAccountShort);

      if (!isAccountMatch && expectedAccountFull && expectedAccountShort) {
        order.status = 'failed';
        order.errorMessage = `Account mismatch: expected ${expectedAccountShort}, got ${receiverAccount}`;
        await order.save();

        return res.status(400).json({
          error: `เลขบัญชีปลายทางไม่ถูกต้อง กรุณาตรวจสอบว่าโอนเข้าบัญชีที่ถูกต้อง`,
          orderId: order.orderId
        });
      }

      // Update order with slip data
      order.slipData = slipVerification.data;
      order.transferAmount = transferAmount;
      order.transferDate = slipVerification.data.date || new Date();
      order.bankAccount = receiverAccount;

      // Generate product key
      const keyString = ProductKey.generateKey(packageType);
      const productKey = new ProductKey({
        key: keyString,
        plan: packageType,
        maxUsers: packageDetails.maxUsers,
        maxTicketsPerMonth: packageDetails.maxTicketsPerMonth,
        durationDays: packageDetails.durationDays,
        generatedBy: 'auto-purchase',
        notes: `Auto-generated from order ${orderId}`
      });

      await productKey.save();

      // Update order
      order.productKey = productKey.key;
      order.status = 'completed';
      await order.save();

      // Send email
      await sendProductKeyEmail(email, productKey.key, packageDetails, order.orderId);

      order.emailSent = true;
      order.emailSentAt = new Date();
      await order.save();

      res.json({
        success: true,
        message: 'การสั่งซื้อสำเร็จ! กรุณาตรวจสอบ Email ของคุณ',
        orderId: order.orderId,
        productKey: productKey.key,
        email
      });

    } catch (slipError) {
      console.error('Slip verification error:', slipError);
      order.status = 'failed';
      order.errorMessage = slipError.message;
      await order.save();

      return res.status(500).json({
        error: 'เกิดข้อผิดพลาดในการตรวจสอบสลิป',
        orderId: order.orderId
      });
    }

  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

/**
 * GET /api/orders/:orderId - Get order status
 */
router.get('/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId }).lean();

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Don't expose sensitive slip data
    const sanitized = {
      orderId: order.orderId,
      package: order.package,
      price: order.price,
      email: order.email,
      status: order.status,
      productKey: order.productKey,
      emailSent: order.emailSent,
      createdAt: order.createdAt,
      errorMessage: order.errorMessage
    };

    res.json({ order: sanitized });
  } catch (error) {
    console.error('Error getting order:', error);
    res.status(500).json({ error: 'Failed to get order' });
  }
});

/**
 * POST /api/orders/:orderId/resend-email - Resend product key email
 */
router.post('/:orderId/resend-email', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'completed') {
      return res.status(400).json({ error: 'Order is not completed yet' });
    }

    if (!order.productKey) {
      return res.status(400).json({ error: 'No product key found for this order' });
    }

    const packageDetails = Order.getPackageDetails(order.package);
    await sendProductKeyEmail(order.email, order.productKey, packageDetails, order.orderId);

    res.json({
      success: true,
      message: 'Email sent successfully'
    });

  } catch (error) {
    console.error('Error resending email:', error);
    res.status(500).json({ error: 'Failed to resend email' });
  }
});

/**
 * Verify slip with SlipMate.ai API
 */
async function verifySlipWithSlipMate(slipImagePath) {
  try {
    const SLIPMATE_API_KEY = process.env.SLIPMATE_API_KEY;

    if (!SLIPMATE_API_KEY) {
      throw new Error('SLIPMATE_API_KEY is not configured');
    }

    // Read slip image
    const imageBuffer = await fs.readFile(slipImagePath);
    const base64Image = imageBuffer.toString('base64');

    // Call SlipMate.ai API
    const response = await axios.post(
      'https://api.slipmate.ai/api/v1/verify',
      {
        image: base64Image,
        log: true
      },
      {
        headers: {
          'Authorization': `Bearer ${SLIPMATE_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    if (response.data && response.data.success) {
      return {
        success: true,
        data: response.data.data
      };
    }

    return {
      success: false,
      error: response.data?.message || 'Verification failed'
    };

  } catch (error) {
    console.error('SlipMate API error:', error.response?.data || error.message);
    throw new Error('Failed to verify slip: ' + (error.response?.data?.message || error.message));
  }
}

/**
 * Send product key via email
 */
async function sendProductKeyEmail(email, productKey, packageDetails, orderId) {
  try {
    const activateUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/activate`;

    const mailOptions = {
      from: `"${process.env.SMTP_FROM_NAME || 'Ticket System'}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `🎉 Product Key ของคุณ - ${packageDetails.name} Package`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .key-box { background: white; border: 2px dashed #667eea; padding: 20px; margin: 20px 0; text-align: center; border-radius: 8px; }
            .key { font-size: 24px; font-weight: bold; color: #667eea; letter-spacing: 2px; font-family: monospace; }
            .button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
            .features { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .feature-item { padding: 10px 0; border-bottom: 1px solid #eee; }
            .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 ขอบคุณที่เลือกใช้บริการของเรา!</h1>
              <p>คุณได้รับ ${packageDetails.name} Package แล้ว</p>
            </div>

            <div class="content">
              <h2>Product Key ของคุณ:</h2>
              <div class="key-box">
                <div class="key">${productKey}</div>
                <p style="color: #666; margin-top: 10px; font-size: 14px;">
                  ⚠️ กรุณาเก็บรักษา Key นี้ไว้อย่างดี
                </p>
              </div>

              <h3>📦 รายละเอียดแพ็กเกจ:</h3>
              <div class="features">
                ${packageDetails.features.map(f => `<div class="feature-item">✅ ${f}</div>`).join('')}
              </div>

              <h3>🚀 วิธีเริ่มใช้งาน:</h3>
              <ol>
                <li>คลิกปุ่มด้านล่างเพื่อไปยังหน้า Activate</li>
                <li>Login ด้วย Discord ของคุณ</li>
                <li>กรอก Product Key ที่ได้รับ</li>
                <li>ตั้งค่า Workspace ของคุณ</li>
                <li>เริ่มใช้งานได้ทันที!</li>
              </ol>

              <center>
                <a href="${activateUrl}" class="button">🎯 เริ่มใช้งานเลย</a>
              </center>

              <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin-top: 20px; border-left: 4px solid #ffc107;">
                <strong>📌 หมายเหตุ:</strong><br>
                • Product Key นี้ใช้งานได้ 1 ครั้งเท่านั้น<br>
                • อายุการใช้งาน: ${packageDetails.durationDays} วัน<br>
                • Order ID: ${orderId}<br>
                • หากมีปัญหาในการใช้งาน กรุณาติดต่อทีมงานพร้อมแจ้ง Order ID
              </div>

              <div class="footer">
                <p>Email นี้ถูกส่งอัตโนมัติ กรุณาอย่าตอบกลับ</p>
                <p>© 2026 Discord Ticket System. All rights reserved.</p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Product key email sent to ${email}`);

  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Failed to send email: ' + error.message);
  }
}

module.exports = router;
