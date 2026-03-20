const generatePayload = require('promptpay-qr');
const QRCode = require('qrcode');

/**
 * Generate PromptPay QR Code
 * @param {string} mobileNumber - Mobile number or ID card (13 digits)
 * @param {number} amount - Payment amount
 * @returns {Promise<string>} Base64 QR code image
 */
async function generatePromptPayQR(mobileNumber, amount) {
  try {
    // Generate PromptPay payload
    const payload = generatePayload(mobileNumber, { amount });

    // Generate QR code as base64 image
    const qrCodeImage = await QRCode.toDataURL(payload, {
      width: 400,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    return qrCodeImage;
  } catch (error) {
    console.error('Error generating PromptPay QR:', error);
    throw error;
  }
}

/**
 * Generate PromptPay QR Code as buffer (for saving to file)
 */
async function generatePromptPayQRBuffer(mobileNumber, amount) {
  try {
    const payload = generatePayload(mobileNumber, { amount });
    const buffer = await QRCode.toBuffer(payload, {
      width: 400,
      margin: 1
    });
    return buffer;
  } catch (error) {
    console.error('Error generating PromptPay QR buffer:', error);
    throw error;
  }
}

module.exports = {
  generatePromptPayQR,
  generatePromptPayQRBuffer
};
