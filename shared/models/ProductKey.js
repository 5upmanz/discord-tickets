const mongoose = require('mongoose');

/**
 * ProductKey Schema - สำหรับระบบ License Key
 * Superadmin จะ generate key และส่งให้ลูกค้า
 */
const productKeySchema = new mongoose.Schema({
  // Product Key (unique identifier)
  key: {
    type: String,
    required: true,
    unique: true,
    index: true,
    uppercase: true
  },

  // Key Status
  status: {
    type: String,
    enum: ['unused', 'active', 'expired', 'revoked'],
    default: 'unused',
    index: true
  },

  // Plan Details
  plan: {
    type: String,
    enum: ['trial', 'pro', 'enterprise'],
    required: true
  },

  // Limits
  maxUsers: {
    type: Number,
    required: true,
    default: 5
  },
  maxTicketsPerMonth: {
    type: Number,
    required: true,
    default: 100
  },

  // Validity
  validFrom: {
    type: Date,
    default: Date.now
  },
  validUntil: {
    type: Date,
    required: true
  },
  durationDays: {
    type: Number,
    required: true
  },

  // Activation Info
  activatedBy: {
    discordId: {
      type: String,
      default: null
    },
    username: {
      type: String,
      default: null
    }
  },
  activatedAt: {
    type: Date,
    default: null
  },
  workspaceId: {
    type: String,
    default: null,
    ref: 'Workspace'
  },

  // Revocation
  revokedAt: {
    type: Date,
    default: null
  },
  revokedReason: {
    type: String,
    default: null
  },
  revokedBy: {
    type: String,
    default: null
  },

  // Metadata
  generatedBy: {
    type: String,
    required: true // Discord ID of superadmin
  },
  notes: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Index for efficient queries
productKeySchema.index({ status: 1, validUntil: 1 });
productKeySchema.index({ workspaceId: 1 });

// Static method to generate product key
productKeySchema.statics.generateKey = function(plan) {
  const crypto = require('crypto');
  const prefix = {
    trial: 'TRIAL',
    pro: 'PRO',
    enterprise: 'ENT'
  }[plan] || 'KEY';

  // Format: PREFIX-XXXX-XXXX-XXXX-XXXX
  const segments = [];
  for (let i = 0; i < 4; i++) {
    segments.push(crypto.randomBytes(2).toString('hex').toUpperCase());
  }

  return `${prefix}-${segments.join('-')}`;
};

// Method to check if key is valid and can be activated
productKeySchema.methods.canActivate = function() {
  return this.status === 'unused' &&
         this.validUntil > new Date();
};

// Method to activate key
productKeySchema.methods.activate = async function(discordId, username, workspaceId) {
  if (!this.canActivate()) {
    throw new Error('Product key cannot be activated');
  }

  this.status = 'active';
  this.activatedBy = { discordId, username };
  this.activatedAt = new Date();
  this.workspaceId = workspaceId;

  await this.save();
  return this;
};

// Method to revoke key
productKeySchema.methods.revoke = async function(reason, revokedBy) {
  this.status = 'revoked';
  this.revokedAt = new Date();
  this.revokedReason = reason;
  this.revokedBy = revokedBy;

  await this.save();
  return this;
};

// Method to check if key is expired
productKeySchema.methods.isExpired = function() {
  return this.validUntil < new Date();
};

module.exports = mongoose.model('ProductKey', productKeySchema);
