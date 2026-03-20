const mongoose = require('mongoose');

/**
 * Ticket Schema - Stores ticket information and webhook data
 * CRITICAL: The webhookUrl is essential for admins to reply from the web dashboard
 * Multi-tenant: Each ticket belongs to a workspace
 */
const ticketSchema = new mongoose.Schema({
  // Multi-tenant: Workspace association
  workspaceId: {
    type: String,
    required: true,
    ref: 'Workspace',
    index: true
  },
  ticketNumber: {
    type: Number,
    required: true,
    index: true // Changed from unique to support per-workspace numbering
  },
  channelId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  // CRITICAL: Webhook URL for this specific ticket channel
  webhookUrl: {
    type: String,
    required: true
  },
  webhookId: {
    type: String,
    required: true
  },
  // User who created the ticket
  userId: {
    type: String,
    required: true,
    index: true
  },
  username: {
    type: String,
    required: true
  },
  userAvatar: {
    type: String,
    default: null
  },
  // Admin assigned to this ticket
  assignedAdminId: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ['open', 'closed'],
    default: 'open',
    index: true
  },
  closedBy: {
    type: String,
    default: null
  },
  closedAt: {
    type: Date,
    default: null
  },
  // For statistics
  totalMessages: {
    type: Number,
    default: 0
  },
  // Unread message count for notifications
  unreadCount: {
    type: Number,
    default: 0
  },
  // Last message timestamp for sorting
  lastMessageAt: {
    type: Date,
    default: Date.now
  },
  // Access token for user to view ticket history after closure
  accessToken: {
    type: String,
    default: null,
    unique: true,
    sparse: true, // Allows null values while keeping unique constraint
    index: true
  }
}, {
  timestamps: true
});

// Auto-increment ticket number
ticketSchema.pre('save', async function(next) {
  if (this.isNew) {
    try {
      const lastTicket = await this.constructor.findOne().sort({ ticketNumber: -1 });
      this.ticketNumber = lastTicket ? lastTicket.ticketNumber + 1 : 1;
    } catch (error) {
      return next(error);
    }
  }
  next();
});

module.exports = mongoose.model('Ticket', ticketSchema);
