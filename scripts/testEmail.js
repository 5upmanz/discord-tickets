/**
 * TestEmail Script
 * Run: node scripts/testEmail.js
 */

require('dotenv').config({ path: '../.env' });
const nodemailer = require('nodemailer');

async function testEmail() {
  try {
    console.log('🧪 Testing email configuration...\n');

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    // Verify connection
    console.log('📡 Verifying SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP connection verified!\n');

    // Send test email
    console.log('📧 Sending test email...');
    const info = await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || 'Test'}" <${process.env.SMTP_USER}>`,
      to: process.env.SMTP_USER, // Send to self
      subject: '✅ Test Email from Discord Ticket System',
      html: `
        <h1>🎉 Email Configuration is Working!</h1>
        <p>Your SMTP settings are configured correctly.</p>
        <p><strong>Configuration:</strong></p>
        <ul>
          <li>Host: ${process.env.SMTP_HOST}</li>
          <li>Port: ${process.env.SMTP_PORT}</li>
          <li>User: ${process.env.SMTP_USER}</li>
        </ul>
        <p>Test completed at: ${new Date().toLocaleString()}</p>
      `
    });

    console.log('✅ Test email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('\n📬 Check your inbox:', process.env.SMTP_USER);

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\n💡 Troubleshooting:');
    console.error('1. Check your SMTP credentials in .env file');
    console.error('2. Make sure 2-Step Verification is enabled');
    console.error('3. Use App Password instead of regular password');
    console.error('4. Enable "Less secure app access" if needed');
  }
}

testEmail();
