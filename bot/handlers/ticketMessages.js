const { Ticket, Message } = require('../../shared');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Simple image downloader for bot (mirrors backend utility)
async function downloadDiscordAttachment(url, ticketId, filename, contentType) {
  try {
    console.log(`📥 [BOT] Downloading attachment: ${filename} from Discord`);
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000 });

    const uploadsDir = path.join(__dirname, '../../backend/uploads');
    const ticketDir = path.join(uploadsDir, ticketId.toString());

    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
    if (!fs.existsSync(ticketDir)) fs.mkdirSync(ticketDir, { recursive: true });

    const ext = path.extname(filename);
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    const localPath = path.join(ticketDir, uniqueName);
    const relativePath = path.join(ticketId.toString(), uniqueName);

    fs.writeFileSync(localPath, response.data);

    console.log(`✅ [BOT] Saved attachment to: ${relativePath}`);

    return {
      url: url,
      localUrl: `/uploads/${relativePath.replace(/\\/g, '/')}`,
      localPath: relativePath,
      filename: filename,
      contentType: contentType || 'application/octet-stream',
      size: response.data.length
    };
  } catch (error) {
    console.error('❌ [BOT] Error downloading attachment:', error.message);
    return {
      url,
      localUrl: url,
      localPath: null,
      filename,
      contentType: contentType || 'application/octet-stream',
      size: 0
    };
  }
}

/**
 * Handle messages sent in ticket channels
 * Save to database and emit to web dashboard via Socket.io
 */
async function handleTicketMessages(client, message, socket) {
  try {
    // Check if this channel is a ticket
    const ticket = await Ticket.findOne({
      channelId: message.channel.id,
      status: 'open'
    });

    if (!ticket) {
      return; // Not a ticket channel
    }

    // Download and save attachments to local storage
    const localAttachments = [];
    if (message.attachments.size > 0) {
      console.log(`📎 [BOT] Found ${message.attachments.size} attachment(s) in message`);
      for (const att of message.attachments.values()) {
        const localAtt = await downloadDiscordAttachment(
          att.url,
          ticket._id,
          att.name,
          att.contentType
        );
        localAttachments.push(localAtt);
      }
    }

    // Save message to database
    const messageDoc = new Message({
      ticketId: ticket._id,
      channelId: message.channel.id,
      messageId: message.id,
      authorId: message.author.id,
      authorUsername: message.author.username,
      authorAvatar: message.author.avatar,
      content: message.content,
      attachments: localAttachments,
      isFromWeb: false,
      isFromAdmin: false // This will be true if sent by an admin role
    });

    await messageDoc.save();

    // Update ticket: message count, unread count, and last message time
    ticket.totalMessages += 1;
    ticket.unreadCount += 1; // Increment unread count for user messages
    ticket.lastMessageAt = new Date();
    await ticket.save();

    console.log(`💬 New message in ticket #${ticket.ticketNumber} from ${message.author.username}`);

    // Emit to web dashboard via Socket.io
    if (socket && socket.connected) {
      socket.emit('new_message', {
        ticketId: ticket._id.toString(),
        ticketNumber: ticket.ticketNumber,
        message: {
          _id: messageDoc._id.toString(),
          id: message.id,
          messageId: message.id,
          authorId: message.author.id,
          authorUsername: message.author.username,
          authorAvatar: message.author.displayAvatarURL(),
          content: message.content,
          attachments: localAttachments,
          createdAt: messageDoc.createdAt,
          isFromAdmin: false,
          isFromWeb: false
        }
      });
    }

  } catch (error) {
    console.error('Error handling ticket message:', error);
  }
}

module.exports = handleTicketMessages;
