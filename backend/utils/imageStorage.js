const axios = require('axios');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * Image Storage Utility
 * Downloads images from Discord CDN and stores them locally
 * This prevents image expiration issues in ticket history
 */

// Create uploads directory if it doesn't exist
const UPLOADS_DIR = path.join(__dirname, '../uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/**
 * Generate a unique filename for an image
 * @param {string} originalFilename - Original filename from Discord
 * @returns {string} - Unique filename with timestamp and hash
 */
function generateUniqueFilename(originalFilename) {
  const ext = path.extname(originalFilename);
  const timestamp = Date.now();
  const randomHash = crypto.randomBytes(8).toString('hex');
  return `${timestamp}-${randomHash}${ext}`;
}

/**
 * Download an image from a URL and save it locally
 * @param {string} imageUrl - URL of the image to download
 * @param {string} ticketId - Ticket ID for organizing files
 * @param {string} originalFilename - Original filename
 * @returns {Promise<Object>} - Local path and URL
 */
async function downloadAndSaveImage(imageUrl, ticketId, originalFilename = 'image.png') {
  try {
    console.log(`📥 Downloading image from: ${imageUrl}`);

    // Download image
    const response = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      timeout: 30000 // 30 second timeout
    });

    // Create ticket directory if it doesn't exist
    const ticketDir = path.join(UPLOADS_DIR, ticketId.toString());
    if (!fs.existsSync(ticketDir)) {
      fs.mkdirSync(ticketDir, { recursive: true });
    }

    // Generate unique filename
    const filename = generateUniqueFilename(originalFilename);
    const localPath = path.join(ticketDir, filename);
    const relativePath = path.join(ticketId.toString(), filename);

    // Save file
    fs.writeFileSync(localPath, response.data);

    console.log(`✅ Image saved to: ${relativePath}`);

    return {
      localPath: relativePath,
      localUrl: `/uploads/${relativePath.replace(/\\/g, '/')}`, // Convert backslashes to forward slashes for URLs
      filename: filename,
      size: response.data.length
    };
  } catch (error) {
    console.error('❌ Error downloading image:', error.message);
    // Return the original URL if download fails
    return {
      localPath: null,
      localUrl: imageUrl,
      filename: originalFilename,
      size: 0,
      downloadError: true
    };
  }
}

/**
 * Save an uploaded file from multer
 * @param {Object} file - Multer file object
 * @param {string} ticketId - Ticket ID for organizing files
 * @returns {Object} - Local path and URL
 */
function saveUploadedFile(file, ticketId) {
  try {
    console.log(`💾 Saving uploaded file: ${file.originalname}`);

    // Create ticket directory if it doesn't exist
    const ticketDir = path.join(UPLOADS_DIR, ticketId.toString());
    if (!fs.existsSync(ticketDir)) {
      fs.mkdirSync(ticketDir, { recursive: true });
    }

    // Generate unique filename
    const filename = generateUniqueFilename(file.originalname);
    const localPath = path.join(ticketDir, filename);
    const relativePath = path.join(ticketId.toString(), filename);

    // Save file
    fs.writeFileSync(localPath, file.buffer);

    console.log(`✅ File saved to: ${relativePath}`);

    return {
      localPath: relativePath,
      localUrl: `/uploads/${relativePath.replace(/\\/g, '/')}`,
      filename: file.originalname,
      size: file.size
    };
  } catch (error) {
    console.error('❌ Error saving uploaded file:', error.message);
    throw error;
  }
}

/**
 * Delete all images for a ticket (optional cleanup)
 * @param {string} ticketId - Ticket ID
 */
function deleteTicketImages(ticketId) {
  try {
    const ticketDir = path.join(UPLOADS_DIR, ticketId.toString());
    if (fs.existsSync(ticketDir)) {
      fs.rmSync(ticketDir, { recursive: true, force: true });
      console.log(`🗑️ Deleted images for ticket: ${ticketId}`);
    }
  } catch (error) {
    console.error('❌ Error deleting ticket images:', error.message);
  }
}

module.exports = {
  downloadAndSaveImage,
  saveUploadedFile,
  deleteTicketImages
};
