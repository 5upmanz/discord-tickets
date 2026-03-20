const express = require('express');
const router = express.Router();
const { User, Workspace } = require('../../shared');

/**
 * Middleware to get workspace context from request
 * Expects workspaceId in query, body, or headers
 */
const getWorkspaceContext = async (req) => {
  const workspaceId = req.query.workspaceId || req.body.workspaceId || req.headers['x-workspace-id'];
  const discordId = req.query.discordId || req.body.adminDiscordId || req.headers['x-discord-id'];

  if (!workspaceId && discordId) {
    // Get workspace from user
    const user = await User.findOne({ discordId }).lean();
    if (user) {
      return {
        workspaceId: user.workspaceId,
        globalRole: user.globalRole,
        user
      };
    }
  }

  return { workspaceId, globalRole: null, user: null };
};

/**
 * GET /api/members - Get all members in workspace
 */
router.get('/', async (req, res) => {
  try {
    const context = await getWorkspaceContext(req);

    // Superadmin can see all users
    if (context.globalRole === 'superadmin') {
      const members = await User.find()
        .select('-__v')
        .sort({ createdAt: -1 })
        .lean();
      return res.json(members);
    }

    // Workspace users can only see their workspace members
    if (!context.workspaceId) {
      return res.status(400).json({ error: 'Workspace ID is required' });
    }

    const members = await User.find({ workspaceId: context.workspaceId })
      .select('-__v')
      .sort({ createdAt: -1 })
      .lean();

    res.json(members);
  } catch (error) {
    console.error('Error fetching members:', error);
    res.status(500).json({ error: 'Failed to fetch members' });
  }
});

/**
 * GET /api/members/:id - Get single member
 */
router.get('/:id', async (req, res) => {
  try {
    const context = await getWorkspaceContext(req);
    const member = await User.findById(req.params.id).lean();

    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    // Check workspace access (superadmin can access all)
    if (context.globalRole !== 'superadmin' && member.workspaceId !== context.workspaceId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(member);
  } catch (error) {
    console.error('Error fetching member:', error);
    res.status(500).json({ error: 'Failed to fetch member' });
  }
});

/**
 * POST /api/members - Add new member to workspace
 *
 * Logic:
 * 1. If discordId doesn't exist → create new user in this workspace
 * 2. If discordId exists with no workspaceId → claim user for this workspace
 * 3. If discordId exists with different workspaceId → error (user belongs to another workspace)
 * 4. If discordId exists with same workspaceId → error (already a member)
 */
router.post('/', async (req, res) => {
  try {
    const { discordId, username, role, isActive, workspaceId, adminDiscordId } = req.body;

    if (!discordId || !username) {
      return res.status(400).json({ error: 'Discord ID and username are required' });
    }

    // Get admin's workspace if not provided
    let targetWorkspaceId = workspaceId;
    if (!targetWorkspaceId && adminDiscordId) {
      const admin = await User.findOne({ discordId: adminDiscordId }).lean();
      if (admin) {
        targetWorkspaceId = admin.workspaceId;
      }
    }

    if (!targetWorkspaceId) {
      return res.status(400).json({ error: 'Workspace ID is required' });
    }

    // Check if workspace exists
    const workspace = await Workspace.findOne({ workspaceId: targetWorkspaceId }).lean();
    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Check if user already exists
    const existing = await User.findOne({ discordId });

    if (existing) {
      // Case 3: User belongs to a different workspace
      if (existing.workspaceId && existing.workspaceId !== targetWorkspaceId) {
        return res.status(400).json({
          error: 'ผู้ใช้นี้อยู่ใน Workspace อื่นแล้ว ไม่สามารถเพิ่มได้',
          code: 'USER_IN_OTHER_WORKSPACE'
        });
      }

      // Case 4: User is already in this workspace
      if (existing.workspaceId === targetWorkspaceId) {
        return res.status(400).json({
          error: 'ผู้ใช้นี้เป็นสมาชิกอยู่แล้ว',
          code: 'ALREADY_MEMBER'
        });
      }

      // Case 2: User exists but no workspace (pending activation) → claim them
      existing.workspaceId = targetWorkspaceId;
      existing.globalRole = role === 'admin' ? 'workspace-admin' : 'workspace-user';
      existing.username = username; // Update username
      existing.isActive = isActive !== undefined ? isActive : true;
      await existing.save();

      return res.status(200).json({
        message: 'ผู้ใช้ถูกเพิ่มเข้า Workspace เรียบร้อยแล้ว',
        member: existing,
        claimed: true
      });
    }

    // Case 1: New user → create and add to workspace
    const user = new User({
      discordId,
      username,
      workspaceId: targetWorkspaceId,
      globalRole: role === 'admin' ? 'workspace-admin' : 'workspace-user',
      role: role || 'user',
      isActive: isActive !== undefined ? isActive : true,
      discriminator: '0',
      avatar: null
    });

    await user.save();

    res.status(201).json({
      message: 'เพิ่มสมาชิกใหม่เรียบร้อยแล้ว',
      member: user,
      claimed: false
    });
  } catch (error) {
    console.error('Error adding member:', error);
    res.status(500).json({ error: 'Failed to add member' });
  }
});

/**
 * PUT /api/members/:id - Update member
 */
router.put('/:id', async (req, res) => {
  try {
    const { role, isActive, username, adminDiscordId } = req.body;
    const context = await getWorkspaceContext({ ...req, body: { adminDiscordId } });

    const member = await User.findById(req.params.id);

    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    // Check workspace access (superadmin can access all)
    if (context.globalRole !== 'superadmin' && member.workspaceId !== context.workspaceId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Update fields
    if (role !== undefined) {
      member.globalRole = role === 'admin' ? 'workspace-admin' : 'workspace-user';
      member.role = role;
    }
    if (isActive !== undefined) member.isActive = isActive;
    if (username !== undefined) member.username = username;

    await member.save();

    res.json({
      message: 'Member updated successfully',
      member
    });
  } catch (error) {
    console.error('Error updating member:', error);
    res.status(500).json({ error: 'Failed to update member' });
  }
});

/**
 * DELETE /api/members/:id - Remove member from workspace
 */
router.delete('/:id', async (req, res) => {
  try {
    const context = await getWorkspaceContext(req);
    const member = await User.findById(req.params.id);

    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    // Check workspace access
    if (context.globalRole !== 'superadmin' && member.workspaceId !== context.workspaceId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Don't allow deleting workspace owner
    if (member.globalRole === 'workspace-admin') {
      const workspace = await Workspace.findOne({ workspaceId: member.workspaceId }).lean();
      if (workspace && workspace.ownerId === member.discordId) {
        return res.status(400).json({
          error: 'ไม่สามารถลบเจ้าของ Workspace ได้',
          code: 'CANNOT_DELETE_OWNER'
        });
      }
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Member removed successfully',
      member
    });
  } catch (error) {
    console.error('Error deleting member:', error);
    res.status(500).json({ error: 'Failed to delete member' });
  }
});

/**
 * POST /api/members/:id/toggle-active - Toggle member active status
 */
router.post('/:id/toggle-active', async (req, res) => {
  try {
    const context = await getWorkspaceContext(req);
    const member = await User.findById(req.params.id);

    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    // Check workspace access
    if (context.globalRole !== 'superadmin' && member.workspaceId !== context.workspaceId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    member.isActive = !member.isActive;
    await member.save();

    res.json({
      message: `Member ${member.isActive ? 'activated' : 'deactivated'}`,
      member
    });
  } catch (error) {
    console.error('Error toggling member status:', error);
    res.status(500).json({ error: 'Failed to toggle member status' });
  }
});

/**
 * POST /api/members/check-discord - Check if Discord ID is available
 */
router.post('/check-discord', async (req, res) => {
  try {
    const { discordId, workspaceId } = req.body;

    if (!discordId) {
      return res.status(400).json({ error: 'Discord ID is required' });
    }

    const existing = await User.findOne({ discordId }).lean();

    if (!existing) {
      return res.json({
        available: true,
        status: 'NEW',
        message: 'Discord ID นี้ยังไม่มีในระบบ สามารถเพิ่มได้'
      });
    }

    // User exists - check their workspace
    if (!existing.workspaceId) {
      return res.json({
        available: true,
        status: 'PENDING',
        message: 'ผู้ใช้นี้ลงทะเบียนแล้วแต่ยังไม่ได้อยู่ Workspace ใดๆ จะถูกเพิ่มเข้า Workspace ของคุณ',
        user: {
          username: existing.username,
          discordId: existing.discordId
        }
      });
    }

    if (existing.workspaceId === workspaceId) {
      return res.json({
        available: false,
        status: 'ALREADY_MEMBER',
        message: 'ผู้ใช้นี้เป็นสมาชิก Workspace นี้อยู่แล้ว'
      });
    }

    return res.json({
      available: false,
      status: 'OTHER_WORKSPACE',
      message: 'ผู้ใช้นี้อยู่ใน Workspace อื่นแล้ว ไม่สามารถเพิ่มได้'
    });

  } catch (error) {
    console.error('Error checking Discord ID:', error);
    res.status(500).json({ error: 'Failed to check Discord ID' });
  }
});

module.exports = router;
