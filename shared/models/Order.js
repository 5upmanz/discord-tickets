const mongoose = require('mongoose');

/**
 * Order Schema - Stores purchase orders and payment information
 */
const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  // Package information
  package: {
    type: String,
    enum: ['trial', 'pro', 'enterprise'],
    required: true
  },
  price: {
    type: Number,
    required: true
  },

  // Customer information
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },

  // Payment information
  slipData: {
    type: mongoose.Schema.Types.Mixed, // Store full slip data from SlipMate
    default: null
  },
  slipImageUrl: {
    type: String,
    default: null
  },
  transferAmount: {
    type: Number,
    default: 0
  },
  transferDate: {
    type: Date,
    default: null
  },
  bankAccount: {
    type: String,
    default: null
  },

  // Order status
  status: {
    type: String,
    enum: ['pending', 'verifying', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },

  // Generated product key
  productKey: {
    type: String,
    ref: 'ProductKey',
    default: null
  },

  // Email status
  emailSent: {
    type: Boolean,
    default: false
  },
  emailSentAt: {
    type: Date,
    default: null
  },

  // Error tracking
  errorMessage: {
    type: String,
    default: null
  },

  // Notes
  notes: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Generate unique order ID
orderSchema.statics.generateOrderId = function() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `ORD-${timestamp}-${random}`;
};

// Get package details
orderSchema.statics.getPackageDetails = function(packageType) {
  const packages = {
    trial: {
      name: 'Trial',
      price: 0,
      maxUsers: -1, // unlimited
      maxTicketsPerMonth: -1, // unlimited
      durationDays: 7,
      features: [
        'ทดลองใช้งาน 7 วัน',
        'Unlimited Tickets',
        'Unlimited Users',
        'Bot Support 24/7',
        'ทุกฟีเจอร์เปิดใช้งาน'
      ]
    },
    pro: {
      name: 'Pro',
      price: 150,
      maxUsers: 10,
      maxTicketsPerMonth: 300,
      durationDays: 30,
      features: [
        'ใช้งาน 30 วัน',
        '300 Tickets ต่อเดือน',
        'สูงสุด 10 Users',
        'Bot Support 24/7',
        'Priority Support'
      ]
    },
    enterprise: {
      name: 'Enterprise',
      price: 599,
      maxUsers: -1, // unlimited
      maxTicketsPerMonth: -1, // unlimited
      durationDays: 180,
      features: [
        'ใช้งาน 180 วัน (6 เดือน)',
        'Unlimited Tickets',
        'Unlimited Users',
        'Bot Support 24/7',
        'Priority Support',
        'Custom Features'
      ]
    }
  };

  return packages[packageType] || null;
};

module.exports = mongoose.model('Order', orderSchema);
