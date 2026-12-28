const crypto = require('crypto');
const twilio = require('twilio');
const OTPVerification = require('../models/OTPVerification');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

const smsConfigured = Boolean(accountSid && authToken && twilioPhoneNumber);
const client = smsConfigured ? twilio(accountSid, authToken) : null;

// Without Twilio the code is shown on screen instead of sent. That proves nothing
// about who owns the number, so in production it must be switched on explicitly.
const demoOtpAllowed = process.env.ALLOW_DEMO_OTP
  ? process.env.ALLOW_DEMO_OTP === 'true'
  : process.env.NODE_ENV !== 'production';

/**
 * Generate a random 6-digit OTP
 * @returns {string} Random 6-digit OTP
 */
function generateOTP() {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Convert phone number to Twilio format (+91 for India)
 * Accepts 10-digit format and converts to +91XXXXXXXXXX
 * @param {string} phone - 10-digit phone number
 * @returns {string} Phone number in +91 format
 */
function formatPhoneNumber(phone) {
  // Remove any non-digit characters
  const cleaned = phone.replace(/\D/g, '');
  
  // If already has country code, return as is
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return '+' + cleaned;
  }
  
  // If only 10 digits, add +91
  if (cleaned.length === 10) {
    return '+91' + cleaned;
  }
  
  // Return with + if not present
  return phone.startsWith('+') ? phone : '+' + phone;
}

/**
 * Send OTP to phone number via Twilio SMS
 * @param {string} phone - 10-digit phone number (will be converted to +91 format)
 * @returns {Promise<{success: boolean, message: string, otp?: string}>}
 */
async function sendOTP(phone) {
  try {
    // Validate phone number
    if (!phone || phone.replace(/\D/g, '').length !== 10) {
      return {
        success: false,
        message: 'Invalid phone number. Must be 10 digits.'
      };
    }

    if (!smsConfigured && !demoOtpAllowed) {
      return { success: false, message: 'Text messages are not set up on this server yet.' };
    }

    // Generate OTP
    const otp = generateOTP();
    const formattedPhone = formatPhoneNumber(phone);

    if (smsConfigured) {
      await client.messages.create({
        body: `Your OTP for PashuMitra registration is: ${otp}. Valid for 10 minutes. Do not share this OTP.`,
        from: twilioPhoneNumber,
        to: formattedPhone
      });
    }

    // Store OTP in database (will auto-delete after 10 minutes)
    // First, delete any existing OTP for this phone
    await OTPVerification.deleteMany({ phone });

    // Save new OTP
    await OTPVerification.create({
      phone,
      otp,
      createdAt: new Date()
    });


    if (!smsConfigured) {
      return { success: true, message: 'Demo mode: no text message was sent', demo_otp: otp };
    }
    return {
      success: true,
      message: 'OTP sent successfully to your phone number'
    };
  } catch (error) {
    console.error('[OTP] Error sending OTP:', error.message);
    return {
      success: false,
      message: error.message || 'Failed to send OTP. Please try again.'
    };
  }
}

/**
 * Verify OTP for a phone number
 * @param {string} phone - 10-digit phone number
 * @param {string} otp - OTP to verify
 * @returns {Promise<{success: boolean, message: string}>}
 */
async function verifyOTP(phone, otp) {
  try {
    if (!phone || !otp) {
      return {
        success: false,
        message: 'Phone number and OTP are required'
      };
    }


    // Find OTP record
    const otpRecord = await OTPVerification.findOne({ phone });

    if (!otpRecord) {
      return {
        success: false,
        message: 'OTP not found or has expired. Please request a new OTP.'
      };
    }

    // Check if OTP matches
    if (otpRecord.otp !== otp.toString()) {
      return {
        success: false,
        message: 'Invalid OTP. Please try again.'
      };
    }

    // Check if OTP has expired (should be handled by TTL, but double-check)
    const createdTime = new Date(otpRecord.createdAt).getTime();
    const currentTime = new Date().getTime();
    const elapsedSeconds = (currentTime - createdTime) / 1000;

    if (elapsedSeconds > 600) {
      await OTPVerification.deleteOne({ phone });
      return {
        success: false,
        message: 'OTP has expired. Please request a new OTP.'
      };
    }


    // Delete OTP after successful verification
    await OTPVerification.deleteOne({ phone });

    return {
      success: true,
      message: 'OTP verified successfully'
    };
  } catch (error) {
    console.error('[OTP] Error verifying OTP:', error.message);
    return {
      success: false,
      message: error.message || 'Error verifying OTP. Please try again.'
    };
  }
}

module.exports = {
  sendOTP,
  verifyOTP,
  generateOTP,
  formatPhoneNumber
};
