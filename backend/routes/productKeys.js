const express = require('express');
const router = express.Router();
const { ProductKey, Workspace, User } = require('../../shared');

/**
 * GET /api/product-keys - Get all product keys (Superadmin only)
 */
router.get('/', async (req, res) => {
  try {
    const { status, plan } = req.query;
    const query = {};

    if (status) query.status = status;
    if (plan) query.plan = plan;

    const keys = await ProductKey.find(query)
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      keys,
      total: keys.length
    });
  } catch (error) {
    console.error('Error fetching product keys:', error);
    res.status(500).json({ error: 'Failed to fetch product keys' });
  }
});

/**
 * GET /api/product-keys/:key - Get product key details
 */
router.get('/:key', async (req, res) => {
  try {
    const key = await ProductKey.findOne({ key: req.params.key.toUpperCase() }).lean();

    if (!key) {
      return res.status(404).json({ error: 'Product key not found' });
    }

    res.json(key);
  } catch (error) {
    console.error('Error fetching product key:', error);
    res.status(500).json({ error: 'Failed to fetch product key' });
  }
});

/**
 * POST /api/product-keys/generate - Generate new product key (Superadmin only)
 */
router.post('/generate', async (req, res) => {
  try {
    const {
      plan,
      maxUsers,
      maxTicketsPerMonth,
      durationDays,
      notes,
      generatedBy
    } = req.body;

    // Validation
    if (!plan || !['trial', 'pro', 'enterprise'].includes(plan)) {
      return res.status(400).json({ error: 'Invalid plan' });
    }

    if (!durationDays || durationDays < 1) {
      return res.status(400).json({ error: 'Invalid duration' });
    }

    if (!generatedBy) {
      return res.status(400).json({ error: 'generatedBy is required' });
    }

    // Generate unique key
    let keyString;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      keyString = ProductKey.generateKey(plan);
      const existing = await ProductKey.findOne({ key: keyString });
      if (!existing) break;
      attempts++;
    } while (attempts < maxAttempts);

    if (attempts >= maxAttempts) {
      return res.status(500).json({ error: 'Failed to generate unique key' });
    }

    // Calculate validity dates
    const validFrom = new Date();
    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + durationDays);

    // Set defaults based on plan
    const planDefaults = {
      trial: { maxUsers: -1, maxTicketsPerMonth: -1 },
      pro: { maxUsers: 50, maxTicketsPerMonth: 300 },
      enterprise: { maxUsers: -1, maxTicketsPerMonth: -1 }
    };

    const productKey = new ProductKey({
      key: keyString,
      plan,
      maxUsers: maxUsers || planDefaults[plan].maxUsers,
      maxTicketsPerMonth: maxTicketsPerMonth || planDefaults[plan].maxTicketsPerMonth,
      durationDays,
      validFrom,
      validUntil,
      generatedBy,
      notes
    });

    await productKey.save();

    res.status(201).json({
      message: 'Product key generated successfully',
      productKey
    });
  } catch (error) {
    console.error('Error generating product key:', error);
    res.status(500).json({ error: 'Failed to generate product key' });
  }
});

/**
 * POST /api/product-keys/bulk-generate - Generate multiple keys (Superadmin only)
 */
router.post('/bulk-generate', async (req, res) => {
  try {
    const { plan, count, durationDays, maxUsers, maxTicketsPerMonth, generatedBy } = req.body;

    if (!plan || !count || !durationDays || !generatedBy) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (count < 1 || count > 100) {
      return res.status(400).json({ error: 'Count must be between 1 and 100' });
    }

    const planDefaults = {
      trial: { maxUsers: -1, maxTicketsPerMonth: -1 },
      pro: { maxUsers: 50, maxTicketsPerMonth: 300 },
      enterprise: { maxUsers: -1, maxTicketsPerMonth: -1 }
    };

    const keys = [];
    const validFrom = new Date();
    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + durationDays);

    for (let i = 0; i < count; i++) {
      let keyString;
      let attempts = 0;

      do {
        keyString = ProductKey.generateKey(plan);
        const existing = await ProductKey.findOne({ key: keyString });
        if (!existing) break;
        attempts++;
      } while (attempts < 10);

      if (attempts >= 10) continue; // Skip if can't generate unique key

      const productKey = new ProductKey({
        key: keyString,
        plan,
        maxUsers: maxUsers || planDefaults[plan].maxUsers,
        maxTicketsPerMonth: maxTicketsPerMonth || planDefaults[plan].maxTicketsPerMonth,
        durationDays,
        validFrom,
        validUntil,
        generatedBy
      });

      await productKey.save();
      keys.push(productKey);
    }

    res.status(201).json({
      message: `Generated ${keys.length} product keys`,
      keys
    });
  } catch (error) {
    console.error('Error bulk generating product keys:', error);
    res.status(500).json({ error: 'Failed to bulk generate product keys' });
  }
});

/**
 * POST /api/product-keys/:key/revoke - Revoke product key (Superadmin only)
 * Optionally delete workspace if deleteWorkspace=true
 */
router.post('/:key/revoke', async (req, res) => {
  try {
    const { reason, revokedBy, deleteWorkspace } = req.body;

    const productKey = await ProductKey.findOne({ key: req.params.key.toUpperCase() });

    if (!productKey) {
      return res.status(404).json({ error: 'Product key not found' });
    }

    if (productKey.status === 'revoked') {
      return res.status(400).json({ error: 'Product key is already revoked' });
    }

    await productKey.revoke(reason || 'No reason provided', revokedBy || 'superadmin');

    let deletedWorkspace = null;
    let updatedUsersCount = 0;

    // If key has associated workspace
    if (productKey.workspaceId) {
      if (deleteWorkspace) {
        // Delete workspace and clear user data
        deletedWorkspace = await Workspace.findOneAndDelete({ workspaceId: productKey.workspaceId });

        const updateResult = await User.updateMany(
          { workspaceId: productKey.workspaceId },
          {
            $set: {
              workspaceId: null,
              globalRole: null
            }
          }
        );
        updatedUsersCount = updateResult.modifiedCount;
      } else {
        // Just suspend the workspace
        const workspace = await Workspace.findOne({ workspaceId: productKey.workspaceId });
        if (workspace) {
          workspace.isSuspended = true;
          workspace.suspendedReason = 'Product key revoked: ' + (reason || 'No reason provided');
          await workspace.save();
        }
      }
    }

    res.json({
      message: 'ระงับ Product Key สำเร็จ',
      productKey,
      deletedWorkspace: deletedWorkspace ? {
        workspaceId: deletedWorkspace.workspaceId,
        workspaceName: deletedWorkspace.workspaceName
      } : null,
      clearedUsersCount: updatedUsersCount
    });
  } catch (error) {
    console.error('Error revoking product key:', error);
    res.status(500).json({ error: 'Failed to revoke product key' });
  }
});

/**
 * PUT /api/product-keys/:key/extend - Extend product key validity (Superadmin only)
 */
router.put('/:key/extend', async (req, res) => {
  try {
    const { additionalDays } = req.body;

    if (!additionalDays || additionalDays < 1) {
      return res.status(400).json({ error: 'Invalid additionalDays' });
    }

    const productKey = await ProductKey.findOne({ key: req.params.key.toUpperCase() });

    if (!productKey) {
      return res.status(404).json({ error: 'Product key not found' });
    }

    if (productKey.status === 'revoked') {
      return res.status(400).json({ error: 'Cannot extend revoked key' });
    }

    // Extend validity
    productKey.validUntil = new Date(productKey.validUntil.getTime() + additionalDays * 24 * 60 * 60 * 1000);
    productKey.durationDays += additionalDays;

    await productKey.save();

    // Update workspace subscription if active
    if (productKey.workspaceId) {
      const workspace = await Workspace.findOne({ workspaceId: productKey.workspaceId });
      if (workspace) {
        workspace.subscription.expiresAt = productKey.validUntil;
        await workspace.save();
      }
    }

    res.json({
      message: 'Product key extended successfully',
      productKey
    });
  } catch (error) {
    console.error('Error extending product key:', error);
    res.status(500).json({ error: 'Failed to extend product key' });
  }
});

/**
 * DELETE /api/product-keys/:key - Delete product key (Superadmin only)
 * Also deletes associated workspace and clears user workspaceId
 */
router.delete('/:key', async (req, res) => {
  try {
    const productKey = await ProductKey.findOne({ key: req.params.key.toUpperCase() });

    if (!productKey) {
      return res.status(404).json({ error: 'Product key not found' });
    }

    let deletedWorkspace = null;
    let updatedUsersCount = 0;

    // If key has associated workspace, delete it and clear user data
    if (productKey.workspaceId) {
      // Find and delete workspace
      deletedWorkspace = await Workspace.findOneAndDelete({ workspaceId: productKey.workspaceId });

      // Clear workspaceId from all users in this workspace
      const updateResult = await User.updateMany(
        { workspaceId: productKey.workspaceId },
        {
          $set: {
            workspaceId: null,
            globalRole: null
          }
        }
      );
      updatedUsersCount = updateResult.modifiedCount;
    }

    // Delete the product key
    await ProductKey.deleteOne({ key: productKey.key });

    res.json({
      message: 'ลบ Product Key สำเร็จ',
      productKey,
      deletedWorkspace: deletedWorkspace ? {
        workspaceId: deletedWorkspace.workspaceId,
        workspaceName: deletedWorkspace.workspaceName
      } : null,
      clearedUsersCount: updatedUsersCount
    });
  } catch (error) {
    console.error('Error deleting product key:', error);
    res.status(500).json({ error: 'Failed to delete product key' });
  }
});

module.exports = router;
