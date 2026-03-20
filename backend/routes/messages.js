const express = require('express');
const router = express.Router();
const { Message, Ticket } = require('../../shared');
const axios = require('axios');
const multer = require('multer');
const FormData = require('form-data');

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
 * GET /api/messages/:ticketId - Get all messages for a ticket
 */
router.get('/:ticketId', async (req, res) => {
  try {
    const messages = await Message.find({
      ticketId: req.params.ticketId
    })
      .sort({ createdAt: 1 })
      .lean();

    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

/**
 * POST /api/messages - Create a new message (used internally)
 * This is typically called by the bot, not directly by the frontend
 */
router.post('/', async (req, res) => {
  try {
    const {
      ticketId,
      channelId,
      messageId,
      authorId,
      authorUsername,
      authorAvatar,
      content,
      attachments,
      isFromWeb,
      isFromAdmin
    } = req.body;

    const message = new Message({
      ticketId,
      channelId,
      messageId,
      authorId,
      authorUsername,
      authorAvatar,
      content,
      attachments: attachments || [],
      isFromWeb: isFromWeb || false,
      isFromAdmin: isFromAdmin || false
    });

    await message.save();

    // Update ticket message count
    await Ticket.findByIdAndUpdate(ticketId, {
      $inc: { totalMessages: 1 }
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(`ticket_${ticketId}`).emit('new_message', {
      ticketId,
      message: message.toObject()
    });

    res.status(201).json(message);
  } catch (error) {
    console.error('Error creating message:', error);
    res.status(500).json({ error: 'Failed to create message' });
  }
});

/**
 * DELETE /api/messages/:messageId - Delete a message
 * Deletes message from Discord and MongoDB
 */
router.delete('/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;

    // Find the message
    const message = await Message.findOne({ messageId: messageId });

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    // Get ticket to find webhook URL
    const ticket = await Ticket.findById(message.ticketId);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Delete message from Discord using webhook
    try {
      const webhookUrl = ticket.webhookUrl;
      const webhookId = webhookUrl.split('/')[5];
      const webhookToken = webhookUrl.split('/')[6];

      await axios.delete(
        `https://discord.com/api/v10/webhooks/${webhookId}/${webhookToken}/messages/${messageId}`
      );

      console.log(`✅ Deleted message ${messageId} from Discord`);
    } catch (discordError) {
      console.error('Error deleting message from Discord:', discordError.response?.data || discordError.message);
      // Continue even if Discord deletion fails
    }

    // Delete from MongoDB
    await Message.deleteOne({ messageId: messageId });

    // Update ticket message count
    await Ticket.findByIdAndUpdate(ticket._id, {
      $inc: { totalMessages: -1 }
    });

    // Emit socket event
    const io = req.app.get('io');
    io.emit('message_deleted', {
      ticketId: ticket._id.toString(),
      messageId: messageId
    });

    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

module.exports = router;
