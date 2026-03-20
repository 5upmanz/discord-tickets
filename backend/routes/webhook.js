const express = require('express');
const router = express.Router();
const axios = require('axios');
const { Ticket, Message } = require('../../shared');
const multer = require('multer');
const FormData = require('form-data');
const { saveUploadedFile, downloadAndSaveImage } = require('../utils/imageStorage');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    // Allow images only
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

/**
 * CRITICAL: Webhook Execution Route with Image Support
 * POST /api/webhook/send - Send message via Discord webhook
 *
 * This is the core functionality that allows admins to reply from the web dashboard
 * The webhook URL is fetched from the ticket and executed with custom username/avatar
 * Supports text messages and image attachments
 */
router.post('/send', upload.single('image'), async (req, res) => {
  try {
    const {
      ticketId,
      content,
      adminId,
      adminUsername,
      adminAvatar
    } = req.body;

    const imageFile = req.file; // Uploaded image (if any)

    // Validate input - either content or image must be provided
    if (!ticketId || !adminId || !adminUsername) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!content && !imageFile) {
      return res.status(400).json({ error: 'Either content or image must be provided' });
    }

    // Find the ticket to get webhook URL
    const ticket = await Ticket.findById(ticketId);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (ticket.status === 'closed') {
      return res.status(400).json({ error: 'Cannot send message to closed ticket' });
    }

    // Get the webhook URL for this ticket
    const webhookUrl = ticket.webhookUrl;

    if (!webhookUrl) {
      return res.status(500).json({ error: 'Webhook not found for this ticket' });
    }

    console.log(`📤 Sending webhook message for ticket #${ticket.ticketNumber}`);
    console.log(`Admin: ${adminUsername}, Avatar: ${adminAvatar}`);
    if (imageFile) {
      console.log(`📷 With image: ${imageFile.originalname} (${imageFile.size} bytes)`);
    }

    // ⚠️ CRITICAL: Execute webhook with custom username and avatar
    // Use FormData if image is included
    let webhookResponse;
    let attachments = [];

    if (imageFile) {
      // Send with image using FormData
      const formData = new FormData();
      formData.append('file', imageFile.buffer, imageFile.originalname);

      const payload = {
        content: content || '', // Ensure content is always a string
        username: `Admin ${adminUsername}`,
        avatar_url: adminAvatar || undefined
      };

      formData.append('payload_json', JSON.stringify(payload));

      webhookResponse = await axios.post(webhookUrl, formData, {
        headers: formData.getHeaders(),
        params: { wait: true }
      });

      // Save attachment info and download to local storage
      if (webhookResponse.data.attachments && webhookResponse.data.attachments.length > 0) {
        // Download each Discord attachment and save locally for permanent storage
        for (const att of webhookResponse.data.attachments) {
          const localImage = await downloadAndSaveImage(att.url, ticket._id, att.filename);
          attachments.push({
            url: att.url, // Original Discord URL
            localUrl: localImage.localUrl, // Permanent local URL
            localPath: localImage.localPath, // Server file path
            filename: att.filename,
            size: att.size
          });
        }
      }
    } else {
      // Send text only
      const webhookPayload = {
        content: content,
        username: `Admin ${adminUsername}`,
        avatar_url: adminAvatar || undefined,
        allowed_mentions: {
          parse: []
        }
      };

      webhookResponse = await axios.post(webhookUrl, webhookPayload, {
        params: { wait: true }
      });
    }

    const discordMessage = webhookResponse.data;

    console.log(`✅ Webhook executed successfully, message ID: ${discordMessage.id}`);

    // Save message to database
    // CRITICAL: Ensure content is always a string (even if empty) to avoid validation errors
    const messageContent = (content && content.trim()) ? content : '';

    const message = new Message({
      ticketId: ticket._id,
      channelId: ticket.channelId,
      messageId: discordMessage.id,
      authorId: adminId,
      authorUsername: adminUsername,
      authorAvatar: adminAvatar,
      content: messageContent,
      attachments: attachments,
      isFromWeb: true,
      isFromAdmin: true
    });

    await message.save();

    // Update ticket message count and last message time
    ticket.totalMessages += 1;
    ticket.lastMessageAt = new Date();
    await ticket.save();

    // Emit socket event to update all connected clients
    const io = req.app.get('io');
    const eventData = {
      ticketId: ticketId,
      ticketNumber: ticket.ticketNumber,
      message: {
        _id: message._id.toString(),
        id: discordMessage.id,
        messageId: discordMessage.id,
        authorId: adminId,
        authorUsername: adminUsername,
        authorAvatar: adminAvatar,
        content: messageContent,
        attachments: attachments,
        createdAt: message.createdAt,
        isFromAdmin: true,
        isFromWeb: true
      }
    };

    // Broadcast to ALL clients (for both chat view and ticket list updates)
    io.emit('new_message', eventData);

    res.json({
      success: true,
      message: message.toObject(),
      discordMessageId: discordMessage.id
    });

  } catch (error) {
    console.error('Error executing webhook:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to send message via webhook',
      details: error.response?.data || error.message
    });
  }
});

module.exports = router;
