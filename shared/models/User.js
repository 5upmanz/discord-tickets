const mongoose = require('mongoose');

/**
 * User Schema - Stores Discord user information
 * Multi-tenant: Each user belongs to a workspace (except superadmin)
 */
const userSchema = new mongoose.Schema({
  discordId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  username: {
    type: String,
    required: true
  },
  discriminator: {
    type: String,
    default: '0'
  },
  avatar: {
    type: String,
    default: null
  },

  // Multi-tenant: Workspace association
  workspaceId: {
    type: String,
    ref: 'Workspace',
    default: null, // null = superadmin (no workspace)
    index: true
  },

  // Global Role (system-wide)
  globalRole: {
    type: String,
    enum: ['superadmin', 'workspace-admin', 'workspace-user'],
    default: 'workspace-user'
  },

  // Legacy fields (backward compatibility)
  isAdmin: {
    type: Boolean,
    default: false
  },
  role: {
    type: String,
    enum: ['admin', 'user'],
    default: 'user'
  },

  // Control access to the system
  isActive: {
    type: Boolean,
    default: true
  },

  // Statistics for admin reports (workspace-specific)
  ticketsResolved: {
    type: Number,
    default: 0
  },
  lastLogin: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Pre-save hook to sync legacy fields with globalRole
userSchema.pre('save', function(next) {
  // Sync isAdmin and role based on globalRole
  if (this.globalRole === 'superadmin' || this.globalRole === 'workspace-admin') {
    this.isAdmin = true;
    this.role = 'admin';
  } else {
    this.isAdmin = false;
    this.role = 'user';
  }
  next();
});

// Method to get user's avatar URL
userSchema.methods.getAvatarUrl = function() {
  if (this.avatar) {
    return `https://cdn.discordapp.com/avatars/${this.discordId}/${this.avatar}.png`;
  }
  // Default Discord avatar based on discriminator
  const defaultAvatarNumber = parseInt(this.discriminator) % 5;
  return `https://cdn.discordapp.com/embed/avatars/${defaultAvatarNumber}.png`;
};

// Method to get display name
userSchema.methods.getDisplayName = function() {
  return this.discriminator === '0' ? this.username : `${this.username}#${this.discriminator}`;
};

module.exports = mongoose.model('User', userSchema);
