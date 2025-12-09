const twilio = require('twilio');
const OTPVerification = require('../models/OTPVerification');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

const client = twilio(accountSid, authToken);

/**
 * Generate a random 6-digit OTP
 * @returns {string} Random 6-digit OTP
 */
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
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

    console.log('[OTP] Generating OTP for phone:', phone);

    // Generate OTP
    const otp = generateOTP();
    const formattedPhone = formatPhoneNumber(phone);

    console.log('[OTP] Generated OTP:', otp, 'for phone:', formattedPhone);

    // Send SMS via Twilio
    const message = await client.messages.create({
      body: `Your OTP for SIH Pig App registration is: ${otp}. Valid for 10 minutes. Do not share this OTP.`,
      from: twilioPhoneNumber,
      to: formattedPhone
    });

    console.log('[OTP] SMS sent successfully. Message SID:', message.sid);

    // Store OTP in database (will auto-delete after 10 minutes)
    // First, delete any existing OTP for this phone
    await OTPVerification.deleteMany({ phone });

    // Save new OTP
    await OTPVerification.create({
      phone,
      otp,
      createdAt: new Date()
    });

    console.log('[OTP] OTP saved to database for phone:', phone);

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

    console.log('[OTP] Verifying OTP for phone:', phone);

    // Find OTP record
    const otpRecord = await OTPVerification.findOne({ phone });

    if (!otpRecord) {
      console.log('[OTP] No OTP found for phone:', phone);
      return {
        success: false,
        message: 'OTP not found or has expired. Please request a new OTP.'
      };
    }

    // Check if OTP matches
    if (otpRecord.otp !== otp.toString()) {
      console.log('[OTP] OTP mismatch for phone:', phone);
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
      console.log('[OTP] OTP expired for phone:', phone);
      await OTPVerification.deleteOne({ phone });
      return {
        success: false,
        message: 'OTP has expired. Please request a new OTP.'
      };
    }

    console.log('[OTP] OTP verified successfully for phone:', phone);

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
