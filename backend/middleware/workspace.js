const { User, Workspace } = require('../../shared');

/**
 * Workspace Context Middleware
 * ตรวจสอบและเพิ่ม workspace context ใน request
 *
 * ใช้กับ API routes ที่ต้องการ workspace isolation
 */
async function workspaceContext(req, res, next) {
  try {
    // สำหรับ public endpoints ที่ไม่ต้องการ workspace
    if (req.path.includes('/public/') || req.path.includes('/activate')) {
      return next();
    }

    // ดึง user info จาก session/header (จริงๆ ควรมี auth middleware ก่อน)
    const discordId = req.headers['x-discord-id'] || req.body?.discordId || req.query?.discordId;

    if (!discordId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // ดึงข้อมูล user พร้อม workspace
    const user = await User.findOne({ discordId }).lean();

    if (!user || !user.isActive) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Superadmin: อนุญาตให้เห็นทุก workspace
    if (user.globalRole === 'superadmin') {
      req.user = user;
      req.isSuperadmin = true;
      req.workspaceId = req.query.workspaceId || req.body?.workspaceId || null;
      return next();
    }

    // Regular users: ต้องมี workspace
    if (!user.workspaceId) {
      return res.status(403).json({ error: 'No workspace assigned' });
    }

    // ตรวจสอบว่า workspace active อยู่
    const workspace = await Workspace.findOne({ workspaceId: user.workspaceId }).lean();

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (!workspace.isActive || workspace.isSuspended) {
      return res.status(403).json({ error: 'Workspace is not active' });
    }

    // เพิ่ม context ใน request
    req.user = user;
    req.workspace = workspace;
    req.workspaceId = workspace.workspaceId;
    req.isSuperadmin = false;
    req.isWorkspaceAdmin = user.globalRole === 'workspace-admin';

    next();
  } catch (error) {
    console.error('Workspace context middleware error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Superadmin Only Middleware
 * ต้องใช้หลัง workspaceContext
 */
function superadminOnly(req, res, next) {
  if (!req.isSuperadmin) {
    return res.status(403).json({ error: 'Superadmin access required' });
  }
  next();
}

/**
 * Workspace Admin Only Middleware
 * ต้องใช้หลัง workspaceContext
 */
function workspaceAdminOnly(req, res, next) {
  if (!req.isWorkspaceAdmin && !req.isSuperadmin) {
    return res.status(403).json({ error: 'Workspace admin access required' });
  }
  next();
}

module.exports = {
  workspaceContext,
  superadminOnly,
  workspaceAdminOnly
};
