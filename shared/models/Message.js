const mongoose = require('mongoose');

/**
 * Message Schema - Stores all messages sent in ticket channels
 * Messages can come from Discord users or admins via the web dashboard
 * Multi-tenant: Each message belongs to a workspace
 */
const messageSchema = new mongoose.Schema({
  // Multi-tenant: Workspace association
  workspaceId: {
    type: String,
    required: true,
    ref: 'Workspace',
    index: true
  },
  ticketId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ticket',
    required: true,
    index: true
  },
  channelId: {
    type: String,
    required: true,
    index: true
  },
  messageId: {
    type: String,
    required: true,
    unique: true
  },
  // Who sent the message
  authorId: {
    type: String,
    required: true
  },
  authorUsername: {
    type: String,
    required: true
  },
  authorAvatar: {
    type: String,
    default: null
  },
  // Message content (optional - can be empty if only attachments)
  content: {
    type: String,
    default: ''
  },
  // Attachments (images, files)
  attachments: [{
    url: String, // Original Discord CDN URL (may expire)
    localUrl: String, // Local server URL (permanent)
    localPath: String, // File path on server
    filename: String,
    contentType: String, // MIME type (e.g., image/png, image/jpeg)
    size: Number
  }],
  // Track if message was sent from web dashboard (via webhook)
  isFromWeb: {
    type: Boolean,
    default: false
  },
  isFromAdmin: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for efficient queries
messageSchema.index({ ticketId: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
