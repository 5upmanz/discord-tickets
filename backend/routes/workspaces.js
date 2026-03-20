const express = require('express');
const router = express.Router();
const { Workspace, User } = require('../../shared');
const { superadminOnly, workspaceContext } = require('../middleware/workspace');
const botManager = require('../managers/BotManager');

/**
 * GET /api/workspaces - Get all workspaces (Superadmin only)
 */
router.get('/', async (req, res) => {
  try {
    const { status, plan, search } = req.query;
    const query = {};

    if (status) query['subscription.status'] = status;
    if (plan) query['subscription.plan'] = plan;
    if (search) {
      query.$or = [
        { workspaceName: new RegExp(search, 'i') },
        { ownerName: new RegExp(search, 'i') },
        { workspaceId: new RegExp(search, 'i') }
      ];
    }

    const workspaces = await Workspace.find(query)
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      workspaces,
      total: workspaces.length
    });
  } catch (error) {
    console.error('Error fetching workspaces:', error);
    res.status(500).json({ error: 'Failed to fetch workspaces' });
  }
});

/**
 * GET /api/workspaces/me - Get current user's workspace
 */
router.get('/me', async (req, res) => {
  try {
    const { discordId } = req.query;

    if (!discordId) {
      return res.status(400).json({ error: 'Discord ID is required' });
    }

    // Get user to find their workspace
    const user = await User.findOne({ discordId }).lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.workspaceId) {
      return res.status(404).json({ error: 'User is not associated with any workspace' });
    }

    // Get workspace
    const workspace = await Workspace.findOne({ workspaceId: user.workspaceId }).lean();

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    res.json({ workspace });
  } catch (error) {
    console.error('Error fetching user workspace:', error);
    res.status(500).json({ error: 'Failed to fetch workspace' });
  }
});

/**
 * GET /api/workspaces/:id - Get workspace by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id }).lean();

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    res.json({ workspace });
  } catch (error) {
    console.error('Error fetching workspace:', error);
    res.status(500).json({ error: 'Failed to fetch workspace' });
  }
});

/**
 * GET /api/workspaces/:id/stats - Get workspace statistics
 */
router.get('/:id/stats', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id }).lean();

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Get member count
    const memberCount = await User.countDocuments({ workspaceId: workspace.workspaceId });

    res.json({
      stats: {
        workspaceId: workspace.workspaceId,
        workspaceName: workspace.workspaceName,
        ...workspace.stats,
        subscription: workspace.subscription,
        botStatus: workspace.botStatus,
        memberCount,
        isOperational: workspace.isOperational ? workspace.isOperational() : false
      }
    });
  } catch (error) {
    console.error('Error fetching workspace stats:', error);
    res.status(500).json({ error: 'Failed to fetch workspace stats' });
  }
});

/**
 * PUT /api/workspaces/:id - Update workspace (Superadmin or Workspace Admin)
 */
router.put('/:id', async (req, res) => {
  try {
    const { workspaceName, workspaceSlug } = req.body;

    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Update fields
    if (workspaceName) workspace.workspaceName = workspaceName;
    if (workspaceSlug) workspace.workspaceSlug = workspaceSlug.toLowerCase();

    await workspace.save();

    res.json({
      message: 'Workspace updated successfully',
      workspace
    });
  } catch (error) {
    console.error('Error updating workspace:', error);
    res.status(500).json({ error: 'Failed to update workspace' });
  }
});

/**
 * PUT /api/workspaces/:id/bot-config - Update bot configuration
 */
router.put('/:id/bot-config', async (req, res) => {
  try {
    const {
      discordBotToken,
      discordClientId,
      discordClientSecret,
      discordGuildId,
      setupChannelId
    } = req.body;

    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Update bot config
    if (discordBotToken) workspace.botConfig.discordBotToken = discordBotToken;
    if (discordClientId) workspace.botConfig.discordClientId = discordClientId;
    if (discordClientSecret) workspace.botConfig.discordClientSecret = discordClientSecret;
    if (discordGuildId) workspace.botConfig.discordGuildId = discordGuildId;
    if (setupChannelId) workspace.botConfig.setupChannelId = setupChannelId;

    // Update status if all required fields are filled
    if (workspace.isBotConfigured()) {
      workspace.botStatus = 'stopped';
    }

    await workspace.save();

    res.json({
      message: 'Bot configuration updated successfully',
      workspace,
      isBotConfigured: workspace.isBotConfigured()
    });
  } catch (error) {
    console.error('Error updating bot config:', error);
    res.status(500).json({ error: 'Failed to update bot configuration' });
  }
});

/**
 * POST /api/workspaces/:id/bot/start - Start bot
 */
router.post('/:id/bot/start', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (!workspace.isBotConfigured()) {
      return res.status(400).json({ error: 'Bot is not configured yet' });
    }

    if (workspace.botStatus === 'running') {
      return res.status(400).json({ error: 'Bot is already running' });
    }

    // Start bot using BotManager
    await botManager.startBot(workspace.workspaceId);

    res.json({
      message: 'Bot is starting...',
      workspace
    });
  } catch (error) {
    console.error('Error starting bot:', error);
    res.status(500).json({ error: error.message || 'Failed to start bot' });
  }
});

/**
 * POST /api/workspaces/:id/bot/stop - Stop bot
 */
router.post('/:id/bot/stop', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (workspace.botStatus !== 'running') {
      return res.status(400).json({ error: 'Bot is not running' });
    }

    // Stop bot using BotManager
    await botManager.stopBot(workspace.workspaceId);

    res.json({
      message: 'Bot stopped successfully',
      workspace
    });
  } catch (error) {
    console.error('Error stopping bot:', error);
    res.status(500).json({ error: error.message || 'Failed to stop bot' });
  }
});

/**
 * POST /api/workspaces/:id/bot/restart - Restart bot
 */
router.post('/:id/bot/restart', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (!workspace.isBotConfigured()) {
      return res.status(400).json({ error: 'Bot is not configured yet' });
    }

    // Restart bot using BotManager
    await botManager.restartBot(workspace.workspaceId);

    res.json({
      message: 'Bot is restarting...',
      workspace
    });
  } catch (error) {
    console.error('Error restarting bot:', error);
    res.status(500).json({ error: error.message || 'Failed to restart bot' });
  }
});

/**
 * GET /api/workspaces/:id/bot/status - Get detailed bot status
 */
router.get('/:id/bot/status', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    const status = botManager.getBotStatus(workspace.workspaceId);

    res.json({
      workspaceId: workspace.workspaceId,
      botStatus: workspace.botStatus,
      botPid: workspace.botPid,
      botLastStarted: workspace.botLastStarted,
      botLastError: workspace.botLastError,
      processStatus: status
    });
  } catch (error) {
    console.error('Error getting bot status:', error);
    res.status(500).json({ error: 'Failed to get bot status' });
  }
});

/**
 * GET /api/workspaces/:id/bot/logs - Get bot logs
 */
router.get('/:id/bot/logs', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    const lines = parseInt(req.query.lines) || 100;
    const logs = await botManager.getLogs(workspace.workspaceId, lines);

    res.json({
      workspaceId: workspace.workspaceId,
      logs
    });
  } catch (error) {
    console.error('Error getting bot logs:', error);
    res.status(500).json({ error: 'Failed to get bot logs' });
  }
});

/**
 * DELETE /api/workspaces/:id/bot/logs - Clear bot logs
 */
router.delete('/:id/bot/logs', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    await botManager.clearLogs(workspace.workspaceId);

    res.json({
      message: 'Logs cleared successfully'
    });
  } catch (error) {
    console.error('Error clearing bot logs:', error);
    res.status(500).json({ error: 'Failed to clear bot logs' });
  }
});

/**
 * POST /api/workspaces/:id/suspend - Suspend workspace (Superadmin only)
 */
router.post('/:id/suspend', async (req, res) => {
  try {
    const { reason } = req.body;

    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    workspace.isSuspended = true;
    workspace.suspendedReason = reason || 'No reason provided';
    workspace.botStatus = 'stopped';

    await workspace.save();

    res.json({
      message: 'Workspace suspended successfully',
      workspace
    });
  } catch (error) {
    console.error('Error suspending workspace:', error);
    res.status(500).json({ error: 'Failed to suspend workspace' });
  }
});

/**
 * POST /api/workspaces/:id/unsuspend - Unsuspend workspace (Superadmin only)
 */
router.post('/:id/unsuspend', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    workspace.isSuspended = false;
    workspace.suspendedReason = null;

    await workspace.save();

    res.json({
      message: 'Workspace unsuspended successfully',
      workspace
    });
  } catch (error) {
    console.error('Error unsuspending workspace:', error);
    res.status(500).json({ error: 'Failed to unsuspend workspace' });
  }
});

/**
 * DELETE /api/workspaces/:id - Delete workspace (Superadmin only)
 */
router.delete('/:id', async (req, res) => {
  try {
    const workspace = await Workspace.findOneAndDelete({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // TODO: Clean up all related data (tickets, messages, users, bot settings)

    res.json({
      message: 'Workspace deleted successfully',
      workspace
    });
  } catch (error) {
    console.error('Error deleting workspace:', error);
    res.status(500).json({ error: 'Failed to delete workspace' });
  }
});

/**
 * GET /api/workspaces/:id/subscription - Get workspace subscription status with grace period
 */
router.get('/:id/subscription', async (req, res) => {
  try {
    const workspace = await Workspace.findOne({ workspaceId: req.params.id });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    const subscriptionStatus = workspace.getSubscriptionStatus();
    const daysUntilExpiration = workspace.getDaysUntilExpiration();
    const remainingGraceDays = workspace.getRemainingGraceDays();

    res.json({
      workspace: {
        workspaceId: workspace.workspaceId,
        workspaceName: workspace.workspaceName,
        workspaceSlug: workspace.workspaceSlug
      },
      subscription: {
        plan: workspace.subscription.plan,
        status: workspace.subscription.status,
        startDate: workspace.subscription.startDate,
        expiresAt: workspace.subscription.expiresAt,
        maxUsers: workspace.subscription.maxUsers,
        maxTicketsPerMonth: workspace.subscription.maxTicketsPerMonth
      },
      statusInfo: subscriptionStatus,
      daysUntilExpiration,
      remainingGraceDays,
      canUseBot: workspace.canUseBot(),
      needsRenewal: subscriptionStatus.needsRenewal || false
    });
  } catch (error) {
    console.error('Error fetching subscription status:', error);
    res.status(500).json({ error: 'Failed to fetch subscription status' });
  }
});

/**
 * POST /api/workspaces/:id/renew - Renew workspace subscription with product key
 */
router.post('/:id/renew', async (req, res) => {
  try {
    const { productKey: keyString } = req.body;

    if (!keyString) {
      return res.status(400).json({ error: 'Product key is required' });
    }

    // Find workspace
    const workspace = await Workspace.findOne({ workspaceId: req.params.id });
    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Find product key
    const ProductKey = require('../../shared/models/ProductKey');
    const productKey = await ProductKey.findOne({ key: keyString });

    if (!productKey) {
      return res.status(404).json({ error: 'Product key not found' });
    }

    // Check key status
    if (productKey.status === 'revoked') {
      return res.status(400).json({ error: 'This product key has been revoked' });
    }

    if (productKey.status === 'active') {
      return res.status(400).json({ error: 'This product key is already in use' });
    }

    if (productKey.status === 'expired') {
      return res.status(400).json({ error: 'This product key has expired' });
    }

    // Calculate new expiration date (stack on top of current expiration)
    const now = new Date();
    const currentExpiration = new Date(workspace.subscription.expiresAt);
    
    // If current subscription is still active or in grace period, stack on top
    // Otherwise, start from now
    const baseDate = currentExpiration > now ? currentExpiration : now;
    
    const newExpirationDate = new Date(baseDate);
    newExpirationDate.setDate(newExpirationDate.getDate() + productKey.durationDays);

    // Update workspace subscription
    workspace.subscription.plan = productKey.plan;
    workspace.subscription.status = 'active';
    workspace.subscription.expiresAt = newExpirationDate;
    workspace.subscription.maxUsers = productKey.maxUsers;
    workspace.subscription.maxTicketsPerMonth = productKey.maxTicketsPerMonth;

    await workspace.save();

    // Update product key status
    productKey.status = 'active';
    productKey.activatedAt = new Date();
    productKey.activatedBy = workspace.workspaceId;
    productKey.usedBy = workspace.workspaceId;

    await productKey.save();

    // Get updated subscription status
    const subscriptionStatus = workspace.getSubscriptionStatus();

    res.json({
      message: 'Workspace renewed successfully',
      workspace: {
        workspaceId: workspace.workspaceId,
        workspaceName: workspace.workspaceName
      },
      subscription: {
        plan: workspace.subscription.plan,
        expiresAt: workspace.subscription.expiresAt,
        status: workspace.subscription.status
      },
      statusInfo: subscriptionStatus,
      daysAdded: productKey.durationDays
    });

  } catch (error) {
    console.error('Error renewing workspace:', error);
    res.status(500).json({ error: 'Failed to renew workspace' });
  }
});

module.exports = router;
