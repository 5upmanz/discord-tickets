const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const { BotSettings } = require('../../shared');

/**
 * Setup Ticket Panel - Sends a message with "Create Ticket" button
 * Reads configuration from database
 */
async function setupTicketPanel(client) {
  try {
    // Get settings from database
    const settings = await BotSettings.get();

    const channelId = settings.panelChannelId || process.env.DISCORD_SETUP_CHANNEL_ID;

    if (!channelId) {
      console.error('⚠️ Panel channel ID not configured');
      return;
    }

    const channel = await client.channels.fetch(channelId);

    if (!channel) {
      console.error('⚠️ Setup channel not found');
      return;
    }

    // Create embed from database settings
    const embed = new EmbedBuilder()
      .setColor(settings.panelColor || '#5865F2')
      .setTitle(settings.panelTitle || '🎫 Support Ticket System')
      .setDescription(settings.panelDescription || 'Need help? Create a support ticket!')
      .setTimestamp();

    // Add footer with icon if configured
    const footerConfig = { text: settings.panelFooterText || 'We\'re here to help!' };

    if (settings.panelFooterIconUrl) {
      let footerIconUrl = settings.panelFooterIconUrl;

      // Convert local path to full URL if needed
      if (!footerIconUrl.startsWith('http')) {
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.BACKEND_URL || 'http://localhost:3001';
        footerIconUrl = `${backendUrl}${footerIconUrl}`;
      }

      footerConfig.iconURL = footerIconUrl;
    }

    embed.setFooter(footerConfig);

    // Add image if configured
    if (settings.panelImageUrl && settings.panelImageType !== 'none') {
      let imageUrl = settings.panelImageUrl;

      // Convert local path to full URL if needed
      if (!imageUrl.startsWith('http')) {
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.BACKEND_URL || 'http://localhost:3001';
        imageUrl = `${backendUrl}${imageUrl}`;
      }

      if (settings.panelImageType === 'thumbnail') {
        embed.setThumbnail(imageUrl);
      } else if (settings.panelImageType === 'image') {
        embed.setImage(imageUrl);
      }
    }

    // Create button from database settings
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('create_ticket')
          .setLabel(settings.panelButtonLabel || 'Create Ticket')
          .setStyle(ButtonStyle.Primary)
          .setEmoji(settings.panelButtonEmoji || '🎫')
      );

    // Check if panel already exists (search last 10 messages)
    const messages = await channel.messages.fetch({ limit: 10 });
    const existingPanel = messages.find(
      msg => msg.author.id === client.user.id &&
      msg.embeds.length > 0 &&
      msg.embeds[0].title === settings.panelTitle
    );

    if (existingPanel) {
      console.log('✅ Ticket panel already exists, updating...');
      await existingPanel.edit({ embeds: [embed], components: [row] });

      // Save panel message ID
      settings.panelMessageId = existingPanel.id;
      await settings.save();
    } else {
      console.log('✅ Sending ticket panel...');
      const sentMessage = await channel.send({ embeds: [embed], components: [row] });

      // Save panel message ID
      settings.panelMessageId = sentMessage.id;
      await settings.save();
    }

    console.log('✅ Ticket panel setup complete');
  } catch (error) {
    console.error('Error setting up ticket panel:', error);
  }
}

module.exports = setupTicketPanel;
