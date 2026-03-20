const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const { Ticket } = require('../../shared');

/**
 * CRITICAL: Handle Ticket Creation
 * 1. Create private channel
 * 2. Create webhook for this channel (MOST IMPORTANT)
 * 3. Save ticket with webhook URL to MongoDB
 */
async function handleTicketCreate(client, interaction, socket) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const guild = interaction.guild;
    const user = interaction.user;

    // Check if user already has an open ticket
    const existingTicket = await Ticket.findOne({
      userId: user.id,
      status: 'open'
    });

    if (existingTicket) {
      return await interaction.editReply({
        content: `❌ You already have an open ticket: <#${existingTicket.channelId}>`
      });
    }

    // Get category for tickets
    const categoryId = process.env.DISCORD_TICKET_CATEGORY_ID;
    const adminRoleId = process.env.DISCORD_ADMIN_ROLE_ID;

    // Create ticket number
    const ticketCount = await Ticket.countDocuments();
    const ticketNumber = ticketCount + 1;

    // Create private ticket channel
    const ticketChannel = await guild.channels.create({
      name: `ticket-${ticketNumber}-${user.username}`,
      type: ChannelType.GuildText,
      parent: categoryId || null,
      topic: `Ticket created by ${user.tag} (${user.id})`,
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

    console.log(`✅ Created ticket channel: ${ticketChannel.name}`);

    // ⚠️ CRITICAL: Create webhook for this ticket channel
    // This webhook will be used by admins to send messages from the web dashboard
    const webhook = await ticketChannel.createWebhook({
      name: 'Ticket System',
      avatar: client.user.displayAvatarURL(),
      reason: `Webhook for ticket #${ticketNumber}`
    });

    console.log(`✅ Created webhook for ticket #${ticketNumber}: ${webhook.url}`);

    // Save ticket to MongoDB with webhook information
    const ticket = new Ticket({
      ticketNumber: ticketNumber,
      channelId: ticketChannel.id,
      webhookUrl: webhook.url,
      webhookId: webhook.id,
      userId: user.id,
      username: user.username,
      userAvatar: user.avatar,
      status: 'open'
    });

    await ticket.save();
    console.log(`✅ Saved ticket #${ticket.ticketNumber} to database`);

    // Send welcome message in ticket channel
    const welcomeEmbed = new EmbedBuilder()
      .setColor('#00ff00')
      .setTitle(`🎫 Ticket #${ticket.ticketNumber}`)
      .setDescription(
        `Welcome ${user}!\n\n` +
        'Please describe your issue in detail.\n' +
        'Our support team will respond shortly.\n\n' +
        '**Tips:**\n' +
        '• Be specific about your problem\n' +
        '• Include screenshots if relevant\n' +
        '• Stay patient, we\'ll help you!'
      )
      .setFooter({ text: 'Click "Close Ticket" when your issue is resolved' })
      .setTimestamp();

    const closeButton = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('close_ticket')
          .setLabel('Close Ticket')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🔒')
      );

    await ticketChannel.send({
      content: `${user}`,
      embeds: [welcomeEmbed],
      components: [closeButton]
    });

    // Emit socket event for web dashboard
    if (socket && socket.connected) {
      socket.emit('ticket_created', {
        ticketId: ticket._id.toString(),
        ticketNumber: ticket.ticketNumber,
        channelId: ticketChannel.id,
        userId: user.id,
        username: user.username,
        userAvatar: user.displayAvatarURL(),
        createdAt: ticket.createdAt
      });
    }

    await interaction.editReply({
      content: `✅ Ticket created! Check out ${ticketChannel}`
    });

  } catch (error) {
    console.error('Error creating ticket:', error);
    await interaction.editReply({
      content: '❌ Failed to create ticket. Please try again later.'
    }).catch(console.error);
  }
}

module.exports = handleTicketCreate;
