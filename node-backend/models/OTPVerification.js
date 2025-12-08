const mongoose = require('mongoose');

const OTPVerificationSchema = new mongoose.Schema(
  {
    phone: {
      type: String,
      required: true,
      index: true,
      unique: true
    },
    otp: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 600 // Automatically delete document after 10 minutes (600 seconds)
    }
  },
  {
    timestamps: false
  }
);

module.exports = mongoose.model('OTPVerification', OTPVerificationSchema);
