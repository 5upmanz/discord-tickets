const mongoose = require('mongoose');

/**
 * BotSettings Schema - Stores bot configuration
 * Allows admins to customize ticket panel and bot behavior
 * Multi-tenant: Each workspace has its own bot settings
 */
const botSettingsSchema = new mongoose.Schema({
  // Multi-tenant: Workspace association
  workspaceId: {
    type: String,
    required: true,
    unique: true, // One settings document per workspace
    ref: 'Workspace',
    index: true
  },
  // Ticket Panel Configuration
  panelChannelId: {
    type: String,
    required: true,
    default: process.env.DISCORD_SETUP_CHANNEL_ID || ''
  },
  panelTitle: {
    type: String,
    default: '🎫 Support Ticket System'
  },
  panelDescription: {
    type: String,
    default: 'Need help? Create a support ticket!\n\n' +
      '**How it works:**\n' +
      '1️⃣ Click the button below\n' +
      '2️⃣ A private channel will be created for you\n' +
      '3️⃣ Describe your issue\n' +
      '4️⃣ Our team will assist you shortly\n\n' +
      '⏱️ Average response time: **< 1 hour**'
  },
  panelFooterText: {
    type: String,
    default: 'We\'re here to help!'
  },
  panelFooterIconUrl: {
    type: String,
    default: null
  },
  panelFooterIconFileName: {
    type: String,
    default: null
  },
  panelColor: {
    type: String,
    default: '#5865F2'
  },
  panelButtonLabel: {
    type: String,
    default: 'Create Ticket'
  },
  panelButtonEmoji: {
    type: String,
    default: '🎫'
  },
  // Panel Image Configuration
  panelImageUrl: {
    type: String,
    default: null
  },
  panelImageType: {
    type: String,
    enum: ['none', 'image', 'thumbnail'],
    default: 'none'
  },
  panelImageFileName: {
    type: String,
    default: null
  },
  // Panel message ID (for updating existing panel)
  panelMessageId: {
    type: String,
    default: null
  },
  // Closed Ticket DM Configuration
  closedTicketDmTitle: {
    type: String,
    default: '🎫 Ticket Closed - Access Your History'
  },
  closedTicketDmDescription: {
    type: String,
    default: 'Your support ticket has been closed.\n\n' +
      'You can view your conversation history anytime using the link below:'
  },
  closedTicketDmFooterText: {
    type: String,
    default: 'This link is private and only works for you'
  },
  closedTicketDmColor: {
    type: String,
    default: '#5865F2'
  },
  // Last updated info
  lastUpdatedBy: {
    type: String,
    default: null
  },
  lastUpdatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Get or create settings for a workspace
botSettingsSchema.statics.get = async function(workspaceId) {
  if (!workspaceId) {
    throw new Error('workspaceId is required');
  }

  let settings = await this.findOne({ workspaceId });
  if (!settings) {
    settings = await this.create({ workspaceId });
  }
  return settings;
};

module.exports = mongoose.model('BotSettings', botSettingsSchema);
