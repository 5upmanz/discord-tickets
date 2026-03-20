const express = require('express');
const router = express.Router();
const { ProductKey, Workspace, User } = require('../../shared');

/**
 * POST /api/activate/validate - Validate product key (Public)
 * ใช้ตรวจสอบว่า key ถูกต้องและใช้งานได้หรือไม่
 */
router.post('/validate', async (req, res) => {
  try {
    const { productKey } = req.body;

    if (!productKey) {
      return res.status(400).json({ error: 'Product key is required' });
    }

    const key = await ProductKey.findOne({ key: productKey.toUpperCase() }).lean();

    if (!key) {
      return res.status(404).json({ error: 'Invalid product key' });
    }

    // Check if key can be activated (manual check since we use .lean())
    const isValidStatus = key.status === 'unused';
    const isNotExpired = new Date(key.validUntil) > new Date();

    if (!isValidStatus || !isNotExpired) {
      return res.status(400).json({
        error: 'Product key cannot be activated',
        reason: key.status === 'active' ? 'Already activated' :
                key.status === 'expired' ? 'Expired' :
                key.status === 'revoked' ? 'Revoked' :
                !isNotExpired ? 'Expired' :
                'Invalid status'
      });
    }

    // Return key info without sensitive data
    res.json({
      valid: true,
      plan: key.plan,
      maxUsers: key.maxUsers,
      maxTicketsPerMonth: key.maxTicketsPerMonth,
      durationDays: key.durationDays,
      validUntil: key.validUntil
    });
  } catch (error) {
    console.error('Error validating product key:', error);
    res.status(500).json({ error: 'Failed to validate product key' });
  }
});

/**
 * POST /api/activate - Activate product key and create workspace (Public)
 */
router.post('/', async (req, res) => {
  try {
    const {
      productKey,
      workspaceName,
      workspaceSlug,
      discordId,
      username
    } = req.body;

    // Validation
    if (!productKey || !workspaceName || !workspaceSlug || !discordId || !username) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if product key exists and can be activated
    const key = await ProductKey.findOne({ key: productKey.toUpperCase() });

    if (!key) {
      return res.status(404).json({ error: 'Invalid product key' });
    }

    if (!key.canActivate()) {
      return res.status(400).json({
        error: 'Product key cannot be activated',
        status: key.status
      });
    }

    // Check if workspace slug is available
    const existingWorkspace = await Workspace.findOne({ workspaceSlug: workspaceSlug.toLowerCase() });
    if (existingWorkspace) {
      return res.status(400).json({ error: 'Workspace slug already taken' });
    }

    // Check if user already has a workspace
    const existingUser = await User.findOne({ discordId });
    if (existingUser && existingUser.workspaceId) {
      return res.status(400).json({
        error: 'User already belongs to a workspace',
        workspaceId: existingUser.workspaceId
      });
    }

    // Generate workspace ID
    const workspaceId = Workspace.generateWorkspaceId();

    // Calculate subscription dates
    const startDate = new Date();
    const expiresAt = new Date(key.validUntil);

    // Create workspace
    const workspace = new Workspace({
      workspaceId,
      workspaceName,
      workspaceSlug: workspaceSlug.toLowerCase(),
      productKey: key.key,
      ownerId: discordId,
      ownerName: username,
      subscription: {
        plan: key.plan,
        status: 'active',
        maxUsers: key.maxUsers,
        maxTicketsPerMonth: key.maxTicketsPerMonth,
        startDate,
        expiresAt
      },
      stats: {
        totalTickets: 0,
        totalUsers: 1,
        ticketsThisMonth: 0
      },
      isActive: true,
      activatedAt: new Date()
    });

    await workspace.save();

    // Activate product key
    await key.activate(discordId, username, workspaceId);

    // Create or update user as workspace admin
    let user = await User.findOne({ discordId });

    if (user) {
      // Update existing user
      user.workspaceId = workspaceId;
      user.globalRole = 'workspace-admin';
      user.username = username;
      await user.save();
    } else {
      // Create new user
      user = new User({
        discordId,
        username,
        workspaceId,
        globalRole: 'workspace-admin',
        isActive: true
      });
      await user.save();
    }

    res.status(201).json({
      message: 'Workspace activated successfully',
      workspace: {
        workspaceId: workspace.workspaceId,
        workspaceName: workspace.workspaceName,
        workspaceSlug: workspace.workspaceSlug,
        plan: workspace.subscription.plan,
        expiresAt: workspace.subscription.expiresAt
      },
      user: {
        discordId: user.discordId,
        username: user.username,
        globalRole: user.globalRole
      }
    });
  } catch (error) {
    console.error('Error activating product key:', error);
    res.status(500).json({ error: 'Failed to activate product key' });
  }
});

/**
 * GET /api/activate/check-slug/:slug - Check if workspace slug is available (Public)
 */
router.get('/check-slug/:slug', async (req, res) => {
  try {
    const slug = req.params.slug.toLowerCase();

    // Basic validation
    if (!/^[a-z0-9-]+$/.test(slug)) {
      return res.json({
        available: false,
        error: 'Slug can only contain lowercase letters, numbers, and hyphens'
      });
    }

    if (slug.length < 3 || slug.length > 30) {
      return res.json({
        available: false,
        error: 'Slug must be between 3 and 30 characters'
      });
    }

    const existing = await Workspace.findOne({ workspaceSlug: slug });

    res.json({
      available: !existing,
      slug
    });
  } catch (error) {
    console.error('Error checking slug:', error);
    res.status(500).json({ error: 'Failed to check slug availability' });
  }
});

module.exports = router;
