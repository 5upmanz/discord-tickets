/**
 * Script to fix superadmin user in database
 * Run this once: node scripts/fixSuperadmin.js
 */

require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const User = require('../shared/models/User');

async function fixSuperadmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find the superadmin user by Discord ID
    const discordId = '870924400428453938';
    let user = await User.findOne({ discordId });

    if (user) {
      console.log('📝 Found existing user, updating...');

      // Update with correct schema
      user.globalRole = 'superadmin';
      user.workspaceId = null;
      // role และ isAdmin จะถูก sync โดย pre-save hook

      await user.save();
      console.log('✅ User updated successfully');
    } else {
      console.log('📝 Creating new superadmin user...');

      // Create new user
      user = new User({
        discordId: '870924400428453938',
        username: '5upmanz',
        discriminator: '0',
        avatar: '5b4a81a24421c3c60330ee51c162cf14',
        globalRole: 'superadmin',
        workspaceId: null,
        isActive: true,
        lastLogin: new Date()
      });

      await user.save();
      console.log('✅ User created successfully');
    }

    console.log('\n📋 Final user data:');
    console.log(JSON.stringify(user.toObject(), null, 2));

    await mongoose.disconnect();
    console.log('\n✅ Done!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

fixSuperadmin();
