const express = require('express');
const router = express.Router();
const { User } = require('../../shared');

/**
 * GET /api/users/check/:discordId - Check if user exists and is active
 * Used by NextAuth for authentication
 */
router.get('/check/:discordId', async (req, res) => {
  try {
    const user = await User.findOne({ discordId: req.params.discordId }).lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'User is inactive' });
    }

    // Return user data for authentication
    res.json({
      discordId: user.discordId,
      role: user.role,
      globalRole: user.globalRole,
      workspaceId: user.workspaceId,
      isActive: user.isActive
    });
  } catch (error) {
    console.error('Error checking user:', error);
    res.status(500).json({ error: 'Failed to check user' });
  }
});

/**
 * GET /api/users/:discordId - Get user by Discord ID
 */
router.get('/:discordId', async (req, res) => {
  try {
    const user = await User.findOne({ discordId: req.params.discordId }).lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

/**
 * POST /api/users - Create or update user
 */
router.post('/', async (req, res) => {
  try {
    const { discordId, username, discriminator, avatar, isAdmin } = req.body;

    let user = await User.findOne({ discordId });

    if (user) {
      // Update existing user
      user.username = username;
      user.discriminator = discriminator;
      user.avatar = avatar;
      user.isAdmin = isAdmin;
      user.lastLogin = new Date();
      await user.save();
    } else {
      // Create new user
      user = new User({
        discordId,
        username,
        discriminator,
        avatar,
        isAdmin,
        lastLogin: new Date()
      });
      await user.save();
    }

    res.json(user);
  } catch (error) {
    console.error('Error creating/updating user:', error);
    res.status(500).json({ error: 'Failed to create/update user' });
  }
});

/**
 * POST /api/users/login - Update user login info
 * Used by NextAuth on successful login
 */
router.post('/login', async (req, res) => {
  try {
    const { discordId, username, discriminator, avatar } = req.body;

    let user = await User.findOne({ discordId });

    if (user) {
      // Update existing user
      user.username = username;
      user.discriminator = discriminator || user.discriminator;
      user.avatar = avatar;
      user.lastLogin = new Date();
      // Note: Don't update role here - it's synced from globalRole via pre-save hook
      await user.save();
    }

    res.json({ message: 'Login recorded', user });
  } catch (error) {
    console.error('Error recording login:', error);
    res.status(500).json({ error: 'Failed to record login' });
  }
});

/**
 * GET /api/users/stats/admins - Get admin statistics for reports
 */
router.get('/stats/admins', async (req, res) => {
  try {
    const admins = await User.find({ isAdmin: true })
      .select('discordId username avatar ticketsResolved lastLogin')
      .sort({ ticketsResolved: -1 })
      .lean();

    res.json(admins);
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ error: 'Failed to fetch admin statistics' });
  }
});

module.exports = router;
