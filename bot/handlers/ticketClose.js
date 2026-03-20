const { Ticket, User, BotSettings } = require('../../shared');
const { EmbedBuilder } = require('discord.js');
const crypto = require('crypto');

/**
 * Handle Ticket Closure
 * Can be triggered from Discord button or Web Dashboard
 */
async function handleTicketClose(client, channelId, userId) {
  try {
    // Find the ticket
    const ticket = await Ticket.findOne({
      channelId: channelId,
      status: 'open'
    });

    if (!ticket) {
      console.log('Ticket not found or already closed');
      return false;
    }

    // Get the channel
    const channel = await client.channels.fetch(channelId).catch(() => null);

    if (!channel) {
      console.log('Channel not found, marking ticket as closed in database');
      ticket.status = 'closed';
      ticket.closedBy = userId;
      ticket.closedAt = new Date();
      await ticket.save();
      return true;
    }

    // Send closure message
    const closeEmbed = new EmbedBuilder()
      .setColor('#ff0000')
      .setTitle('🔒 Ticket Closed')
      .setDescription(
        'This ticket has been closed.\n\n' +
        'If you need further assistance, please create a new ticket.'
      )
      .setFooter({ text: 'Thank you for contacting support!' })
      .setTimestamp();

    await channel.send({ embeds: [closeEmbed] });

    // Wait a moment before deletion
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Generate unique access token for user to view ticket history
    const accessToken = crypto.randomBytes(32).toString('hex');

    // Update ticket in database
    ticket.status = 'closed';
    ticket.closedBy = userId;
    ticket.closedAt = new Date();
    ticket.accessToken = accessToken;
    await ticket.save();

    // Send DM to ticket owner with access link
    try {
      const ticketOwner = await client.users.fetch(ticket.userId);
      // Use frontend URL for the ticket view page (not backend)
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const accessLink = `${frontendUrl}/ticket/${accessToken}`;

      // Get settings from database for DM customization
      const settings = await BotSettings.get();

      const dmEmbed = new EmbedBuilder()
        .setColor(settings.closedTicketDmColor || '#5865F2')
        .setTitle(settings.closedTicketDmTitle || '🎫 Ticket Closed - Access Your History')
        .setDescription(
          (settings.closedTicketDmDescription ||
          'Your support ticket has been closed.\n\n' +
          'You can view your conversation history anytime using the link below:')
          .replace('{ticketNumber}', ticket.ticketNumber)
        )
        .addFields({
          name: '🔗 Access Link',
          value: `[Click here to view your ticket history](${accessLink})`,
          inline: false
        })
        .setFooter({
          text: settings.closedTicketDmFooterText || 'This link is private and only works for you'
        })
        .setTimestamp();

      await ticketOwner.send({ embeds: [dmEmbed] });
      console.log(`✅ Access link sent to ${ticket.username} (${ticket.userId})`);
    } catch (dmError) {
      console.error('Failed to send DM to user:', dmError.message);
      // Continue even if DM fails (user might have DMs disabled)
    }

    // Update admin statistics if closed by admin
    const user = await User.findOne({ discordId: userId });
    if (user && user.isAdmin) {
      user.ticketsResolved += 1;
      await user.save();
      console.log(`✅ Updated stats for admin ${user.username}`);
    }

    // Delete the channel (this also deletes the webhook automatically)
    await channel.delete('Ticket closed');

    console.log(`✅ Ticket #${ticket.ticketNumber} closed and channel deleted`);

    return true;

  } catch (error) {
    console.error('Error closing ticket:', error);
    return false;
  }
}

module.exports = handleTicketClose;
