const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const { Ticket, Message } = require('../../shared');

/**
 * Handle Ticket Reopening
 * 1. Create a new Discord channel
 * 2. Create a new webhook for the channel
 * 3. Restore all previous messages to the new channel
 * 4. Update ticket status to 'open'
 */
async function handleTicketReopen(client, data, socket) {
  try {
    console.log('🔄 Starting ticket reopen process:', data.ticketId);

    const { ticketId, ticket: oldTicket, messages } = data;

    // Get guild
    const guild = await client.guilds.fetch(process.env.DISCORD_GUILD_ID);
    if (!guild) {
      console.error('❌ Guild not found');
      return false;
    }

    // Get user
    const user = await client.users.fetch(oldTicket.userId).catch(() => null);
    if (!user) {
      console.error('❌ User not found');
      return false;
    }

    // Check if user already has an open ticket
    const existingOpenTicket = await Ticket.findOne({
      userId: oldTicket.userId,
      status: 'open'
    });

    if (existingOpenTicket) {
      console.log('⚠️ User already has an open ticket:', existingOpenTicket.channelId);
      // Notify user via DM
      try {
        await user.send({
          content: `❌ You already have an open ticket: <#${existingOpenTicket.channelId}>\nPlease close it before reopening another ticket.`
        });
      } catch (dmError) {
        console.error('Failed to send DM:', dmError.message);
      }
      return false;
    }

    // Get category and admin role
    const categoryId = process.env.DISCORD_TICKET_CATEGORY_ID;
    const adminRoleId = process.env.DISCORD_ADMIN_ROLE_ID;

    // Create new ticket number
    const ticketCount = await Ticket.countDocuments();
    const newTicketNumber = ticketCount + 1;

    // Create new ticket channel
    const ticketChannel = await guild.channels.create({
      name: `ticket-${newTicketNumber}-${oldTicket.username}`,
      type: ChannelType.GuildText,
      parent: categoryId || null,
      topic: `Reopened ticket - Originally #${oldTicket.ticketNumber} by ${user.tag} (${user.id})`,
      permissionOverwrites: [
        {
          id: guild.id,
          deny: [PermissionFlagsBits.ViewChannel]
        },
        {
          id: user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks
          ]
        },
        ...(adminRoleId ? [{
          id: adminRoleId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.ManageMessages
          ]
        }] : [])
      ]
    });

    console.log(`✅ Created new ticket channel: ${ticketChannel.name}`);

    // Create webhook for this channel
    const webhook = await ticketChannel.createWebhook({
      name: 'Ticket System',
      avatar: client.user.displayAvatarURL(),
      reason: `Webhook for reopened ticket #${newTicketNumber}`
    });

    console.log(`✅ Created webhook for ticket #${newTicketNumber}`);

    // Create new ticket in database
    const newTicket = new Ticket({
      ticketNumber: newTicketNumber,
      channelId: ticketChannel.id,
      webhookUrl: webhook.url,
      webhookId: webhook.id,
      userId: oldTicket.userId,
      username: oldTicket.username,
      userAvatar: oldTicket.userAvatar,
      status: 'open',
      totalMessages: messages.length
    });

    await newTicket.save();
    console.log(`✅ Saved new ticket #${newTicket.ticketNumber} to database`);

    // Send reopened message
    const reopenEmbed = new EmbedBuilder()
      .setColor('#ffaa00')
      .setTitle('🔄 Ticket Reopened')
      .setDescription(
        `Welcome back ${user}!\n\n` +
        `This ticket was reopened from Ticket #${oldTicket.ticketNumber}.\n` +
        `Your previous conversation history has been restored below.\n\n` +
        `Please continue describing your issue, and our support team will assist you.`
      )
      .setFooter({ text: 'Previous messages are shown below' })
      .setTimestamp();

    await ticketChannel.send({
      content: `${user}`,
      embeds: [reopenEmbed]
    });

    // Restore previous messages
    console.log(`📜 Restoring ${messages.length} previous messages...`);

    for (const msg of messages) {
      try {
        // Get the author
        const author = await client.users.fetch(msg.authorId).catch(() => null);
        const authorAvatar = author?.displayAvatarURL() || 'https://cdn.discordapp.com/embed/avatars/0.png';

        // Create an embed to display the old message
        const messageEmbed = new EmbedBuilder()
          .setAuthor({
            name: msg.authorUsername + (msg.isFromAdmin ? ' (ADMIN)' : ''),
            iconURL: authorAvatar
          })
          .setDescription(msg.content || '_No text content_')
          .setColor(msg.isFromAdmin ? '#5865F2' : '#99AAB5')
          .setFooter({
            text: `Original message from ${new Date(msg.createdAt).toLocaleString()}`
          });

        // Send the message
        const sentMessage = await ticketChannel.send({ embeds: [messageEmbed] });

        // Save the restored message to database with new ticket ID
        const restoredMessage = new Message({
          ticketId: newTicket._id,
          channelId: ticketChannel.id,
          messageId: sentMessage.id,
          authorId: msg.authorId,
          authorUsername: msg.authorUsername,
          authorAvatar: msg.authorAvatar,
          content: msg.content,
          attachments: msg.attachments,
          isFromWeb: msg.isFromWeb,
          isFromAdmin: msg.isFromAdmin
        });

        await restoredMessage.save();

        // Add small delay to prevent rate limiting
        await new Promise(resolve => setTimeout(resolve, 300));

      } catch (msgError) {
        console.error('Error restoring message:', msgError.message);
        // Continue even if one message fails
      }
    }

    console.log(`✅ Successfully restored ${messages.length} messages`);

    // Send separator and close button
    const separatorEmbed = new EmbedBuilder()
      .setColor('#00ff00')
      .setDescription('━━━━━━━━━━━━━━━━━━━━━━\n**📝 Continue your conversation below**')
      .setFooter({ text: 'Click "Close Ticket" when your issue is resolved' });

    const closeButton = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('close_ticket')
          .setLabel('Close Ticket')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🔒')
      );

    await ticketChannel.send({
      embeds: [separatorEmbed],
      components: [closeButton]
    });

    // Emit socket event for web dashboard
    if (socket && socket.connected) {
      socket.emit('ticket_created', {
        ticketId: newTicket._id.toString(),
        ticketNumber: newTicket.ticketNumber,
        channelId: ticketChannel.id,
        userId: user.id,
        username: user.username,
        userAvatar: user.displayAvatarURL(),
        createdAt: newTicket.createdAt
      });
    }

    // Send DM to user with success message
    try {
      const dmEmbed = new EmbedBuilder()
        .setColor('#00ff00')
        .setTitle('✅ Ticket Reopened Successfully')
        .setDescription(
          `Your ticket has been reopened!\n\n` +
          `**New Ticket Number:** #${newTicket.ticketNumber}\n` +
          `**Channel:** <#${ticketChannel.id}>\n\n` +
          `All your previous messages have been restored. Please continue your conversation in the new channel.`
        )
        .setTimestamp();

      await user.send({ embeds: [dmEmbed] });
      console.log(`✅ Sent reopened notification to ${user.tag}`);
    } catch (dmError) {
      console.error('Failed to send DM:', dmError.message);
    }

    console.log(`✅ Ticket #${oldTicket.ticketNumber} reopened as #${newTicket.ticketNumber}`);
    return true;

  } catch (error) {
    console.error('❌ Error reopening ticket:', error);
    return false;
  }
}

module.exports = handleTicketReopen;
