const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { BotSettings } = require('../../shared');

// Configure multer for panel image uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
    }
  }
});

/**
 * GET /api/bot-settings - Get bot settings
 * Requires workspaceId via query param, body, or header
 */
router.get('/', async (req, res) => {
  try {
    const workspaceId = req.query.workspaceId || req.headers['x-workspace-id'];

    if (!workspaceId) {
      return res.status(400).json({ error: 'workspaceId is required' });
    }

    const settings = await BotSettings.get(workspaceId);
    res.json(settings);
  } catch (error) {
    console.error('Error fetching bot settings:', error);
    res.status(500).json({ error: 'Failed to fetch bot settings' });
  }
});

/**
 * PUT /api/bot-settings - Update bot settings (with optional image upload)
 * Requires workspaceId via body or header
 */
router.put('/', upload.fields([
  { name: 'panelImage', maxCount: 1 },
  { name: 'footerIcon', maxCount: 1 }
]), async (req, res) => {
  try {
    const workspaceId = req.body.workspaceId || req.headers['x-workspace-id'];

    if (!workspaceId) {
      return res.status(400).json({ error: 'workspaceId is required' });
    }

    const {
      panelChannelId,
      panelTitle,
      panelDescription,
      panelFooterText,
      panelFooterIconUrl,
      panelColor,
      panelButtonLabel,
      panelButtonEmoji,
      panelImageUrl,
      panelImageType,
      removeImage,
      removeFooterIcon,
      closedTicketDmTitle,
      closedTicketDmDescription,
      closedTicketDmFooterText,
      closedTicketDmColor,
      lastUpdatedBy
    } = req.body;

    const settings = await BotSettings.get(workspaceId);

    // Update fields
    if (panelChannelId !== undefined) settings.panelChannelId = panelChannelId;
    if (panelTitle !== undefined) settings.panelTitle = panelTitle;
    if (panelDescription !== undefined) settings.panelDescription = panelDescription;
    if (panelFooterText !== undefined) settings.panelFooterText = panelFooterText;
    if (panelColor !== undefined) settings.panelColor = panelColor;
    if (panelButtonLabel !== undefined) settings.panelButtonLabel = panelButtonLabel;
    if (panelButtonEmoji !== undefined) settings.panelButtonEmoji = panelButtonEmoji;
    if (panelImageType !== undefined) settings.panelImageType = panelImageType;

    // Update closed ticket DM fields
    if (closedTicketDmTitle !== undefined) settings.closedTicketDmTitle = closedTicketDmTitle;
    if (closedTicketDmDescription !== undefined) settings.closedTicketDmDescription = closedTicketDmDescription;
    if (closedTicketDmFooterText !== undefined) settings.closedTicketDmFooterText = closedTicketDmFooterText;
    if (closedTicketDmColor !== undefined) settings.closedTicketDmColor = closedTicketDmColor;

    // Handle panel image removal
    if (removeImage === 'true') {
      if (settings.panelImageFileName) {
        const oldFilePath = path.join(__dirname, '../uploads/panel', settings.panelImageFileName);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
      settings.panelImageUrl = null;
      settings.panelImageFileName = null;
      settings.panelImageType = 'none';
    }
    // Handle panel image file upload
    else if (req.files && req.files['panelImage']) {
      const panelImageFile = req.files['panelImage'][0];

      // Delete old file if exists
      if (settings.panelImageFileName) {
        const oldFilePath = path.join(__dirname, '../uploads/panel', settings.panelImageFileName);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }

      // Create panel uploads directory if not exists
      const panelDir = path.join(__dirname, '../uploads/panel');
      if (!fs.existsSync(panelDir)) {
        fs.mkdirSync(panelDir, { recursive: true });
      }

      // Save new file
      const ext = path.extname(panelImageFile.originalname);
      const filename = `panel-${Date.now()}${ext}`;
      const filePath = path.join(panelDir, filename);
      fs.writeFileSync(filePath, panelImageFile.buffer);

      settings.panelImageUrl = `/uploads/panel/${filename}`;
      settings.panelImageFileName = filename;

      console.log(`✅ Panel image uploaded: ${filename}`);
    }
    // Handle panel image URL input
    else if (panelImageUrl !== undefined) {
      if (panelImageUrl && settings.panelImageFileName) {
        const oldFilePath = path.join(__dirname, '../uploads/panel', settings.panelImageFileName);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
        settings.panelImageFileName = null;
      }
      settings.panelImageUrl = panelImageUrl || null;
    }

    // Handle footer icon removal
    if (removeFooterIcon === 'true') {
      if (settings.panelFooterIconFileName) {
        const oldFilePath = path.join(__dirname, '../uploads/panel', settings.panelFooterIconFileName);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
      settings.panelFooterIconUrl = null;
      settings.panelFooterIconFileName = null;
    }
    // Handle footer icon file upload
    else if (req.files && req.files['footerIcon']) {
      const footerIconFile = req.files['footerIcon'][0];

      // Delete old file if exists
      if (settings.panelFooterIconFileName) {
        const oldFilePath = path.join(__dirname, '../uploads/panel', settings.panelFooterIconFileName);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }

      // Create panel uploads directory if not exists
      const panelDir = path.join(__dirname, '../uploads/panel');
      if (!fs.existsSync(panelDir)) {
        fs.mkdirSync(panelDir, { recursive: true });
      }

      // Save new file
      const ext = path.extname(footerIconFile.originalname);
      const filename = `footer-icon-${Date.now()}${ext}`;
      const filePath = path.join(panelDir, filename);
      fs.writeFileSync(filePath, footerIconFile.buffer);

      settings.panelFooterIconUrl = `/uploads/panel/${filename}`;
      settings.panelFooterIconFileName = filename;

      console.log(`✅ Footer icon uploaded: ${filename}`);
    }
    // Handle footer icon URL input
    else if (panelFooterIconUrl !== undefined) {
      if (panelFooterIconUrl && settings.panelFooterIconFileName) {
        const oldFilePath = path.join(__dirname, '../uploads/panel', settings.panelFooterIconFileName);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
        settings.panelFooterIconFileName = null;
      }
      settings.panelFooterIconUrl = panelFooterIconUrl || null;
    }

    if (lastUpdatedBy !== undefined) settings.lastUpdatedBy = lastUpdatedBy;

    settings.lastUpdatedAt = new Date();

    await settings.save();

    console.log('✅ Bot settings updated by:', lastUpdatedBy);

    res.json({
      message: 'Bot settings updated successfully',
      settings
    });
  } catch (error) {
    console.error('Error updating bot settings:', error);
    res.status(500).json({ error: error.message || 'Failed to update bot settings' });
  }
});

/**
 * POST /api/bot-settings/update-panel - Trigger panel update on Discord
 */
router.post('/update-panel', async (req, res) => {
  try {
    const { adminId } = req.body;

    // Emit socket event to bot
    const io = req.app.get('io');
    io.emit('update_ticket_panel', {
      adminId: adminId,
      timestamp: new Date()
    });

    console.log('📤 Panel update request sent to bot');

    res.json({
      message: 'Panel update request sent successfully'
    });
  } catch (error) {
    console.error('Error triggering panel update:', error);
    res.status(500).json({ error: 'Failed to trigger panel update' });
  }
});

module.exports = router;
