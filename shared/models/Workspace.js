const mongoose = require('mongoose');

/**
 * Workspace Schema - แต่ละลูกค้าจะมี workspace เป็นของตัวเอง
 * ใช้สำหรับแยก data isolation ระหว่างลูกค้า
 */
const workspaceSchema = new mongoose.Schema({
  // Workspace Identification
  workspaceId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  workspaceName: {
    type: String,
    required: true
  },
  workspaceSlug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },

  // Product Key ที่ใช้ activate
  productKey: {
    type: String,
    required: true,
    ref: 'ProductKey'
  },

  // Owner (workspace admin คนแรก)
  ownerId: {
    type: String, // Discord ID
    required: true
  },
  ownerName: {
    type: String,
    required: true
  },

  // Discord Bot Configuration
  botConfig: {
    discordBotToken: {
      type: String,
      default: null
    },
    discordClientId: {
      type: String,
      default: null
    },
    discordClientSecret: {
      type: String,
      default: null
    },
    discordGuildId: {
      type: String,
      default: null
    },
    setupChannelId: {
      type: String,
      default: null
    }
  },

  // Bot Status & Process Info
  botStatus: {
    type: String,
    enum: ['not_configured', 'stopped', 'starting', 'running', 'error'],
    default: 'not_configured'
  },
  botPid: {
    type: Number,
    default: null
  },
  botLastStarted: {
    type: Date,
    default: null
  },
  botLastError: {
    type: String,
    default: null
  },

  // Subscription Info
  subscription: {
    plan: {
      type: String,
      enum: ['trial', 'pro', 'enterprise'],
      default: 'trial'
    },
    status: {
      type: String,
      enum: ['trial', 'active', 'expired', 'suspended'],
      default: 'trial'
    },
    maxUsers: {
      type: Number,
      default: 5
    },
    maxTicketsPerMonth: {
      type: Number,
      default: 100
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },

  // Usage Statistics
  stats: {
    totalTickets: {
      type: Number,
      default: 0
    },
    totalUsers: {
      type: Number,
      default: 1
    },
    ticketsThisMonth: {
      type: Number,
      default: 0
    },
    lastTicketAt: {
      type: Date,
      default: null
    }
  },

  // Workspace Status
  isActive: {
    type: Boolean,
    default: true
  },
  isSuspended: {
    type: Boolean,
    default: false
  },
  suspendedReason: {
    type: String,
    default: null
  },

  // Metadata
  activatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
workspaceSchema.index({ ownerId: 1 });
workspaceSchema.index({ productKey: 1 });
workspaceSchema.index({ 'subscription.status': 1 });

// Constants
const GRACE_PERIOD_DAYS = 3;

// Method to check if workspace is operational (strict - without grace period)
workspaceSchema.methods.isOperational = function() {
  return this.isActive &&
         !this.isSuspended &&
         this.subscription.status === 'active' &&
         this.subscription.expiresAt > new Date();
};

// Method to check if bot can operate (includes grace period)
workspaceSchema.methods.canUseBot = function() {
  if (!this.isActive || this.isSuspended) {
    return false;
  }

  const now = new Date();
  const expiresAt = new Date(this.subscription.expiresAt);
  const gracePeriodEnd = new Date(expiresAt.getTime() + (GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000));

  return now <= gracePeriodEnd;
};

// Method to get remaining grace period days
workspaceSchema.methods.getRemainingGraceDays = function() {
  const now = new Date();
  const expiresAt = new Date(this.subscription.expiresAt);

  // If not expired yet, return null
  if (now <= expiresAt) {
    return null;
  }

  const gracePeriodEnd = new Date(expiresAt.getTime() + (GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000));
  const remainingMs = gracePeriodEnd - now;
  const remainingDays = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));

  return remainingDays > 0 ? remainingDays : 0;
};

// Method to get days until expiration
workspaceSchema.methods.getDaysUntilExpiration = function() {
  const now = new Date();
  const expiresAt = new Date(this.subscription.expiresAt);
  const remainingMs = expiresAt - now;
  const remainingDays = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));

  return remainingDays;
};

// Method to get subscription status with grace period
workspaceSchema.methods.getSubscriptionStatus = function() {
  if (this.isSuspended) {
    return {
      status: 'suspended',
      message: 'Workspace is suspended',
      canUseBot: false,
      color: 'red'
    };
  }

  if (!this.isActive) {
    return {
      status: 'inactive',
      message: 'Workspace is inactive',
      canUseBot: false,
      color: 'gray'
    };
  }

  const now = new Date();
  const expiresAt = new Date(this.subscription.expiresAt);
  const daysUntilExpiration = this.getDaysUntilExpiration();

  // Active subscription
  if (now < expiresAt) {
    // Expiring soon (less than 7 days)
    if (daysUntilExpiration <= 7 && daysUntilExpiration > 0) {
      return {
        status: 'expiring_soon',
        message: `License expires in ${daysUntilExpiration} day${daysUntilExpiration > 1 ? 's' : ''}`,
        daysRemaining: daysUntilExpiration,
        canUseBot: true,
        needsRenewal: true,
        color: 'yellow'
      };
    }

    // Normal active
    return {
      status: 'active',
      message: `License active until ${expiresAt.toLocaleDateString()}`,
      daysRemaining: daysUntilExpiration,
      canUseBot: true,
      needsRenewal: false,
      color: 'green'
    };
  }

  // Expired - check grace period
  const remainingGraceDays = this.getRemainingGraceDays();

  if (remainingGraceDays > 0) {
    return {
      status: 'grace_period',
      message: `License expired! Bot will stop in ${remainingGraceDays} day${remainingGraceDays > 1 ? 's' : ''}`,
      graceDaysRemaining: remainingGraceDays,
      canUseBot: true,
      needsRenewal: true,
      urgent: true,
      color: 'orange'
    };
  }

  // Fully expired
  return {
    status: 'expired',
    message: 'License expired. Please renew to continue using the bot.',
    canUseBot: false,
    needsRenewal: true,
    urgent: true,
    color: 'red'
  };
};

// Method to check if bot is configured
workspaceSchema.methods.isBotConfigured = function() {
  return this.botConfig.discordBotToken &&
         this.botConfig.discordClientId &&
         this.botConfig.discordClientSecret &&
         this.botConfig.discordGuildId;
};

// Static method to generate unique workspace ID
workspaceSchema.statics.generateWorkspaceId = function() {
  const crypto = require('crypto');
  return 'ws_' + crypto.randomBytes(16).toString('hex');
};

module.exports = mongoose.model('Workspace', workspaceSchema);
