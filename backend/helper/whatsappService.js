const twilio = require('twilio');

function getClient() {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) {
    throw new Error('Twilio credentials missing in environment');
  }
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

/**
 * Send PDF to a WhatsApp number
 * @param {string} toPhone - Receiver phone number (e.g. +91XXXXXXXXXX)
 * @param {string} pdfUrl - Public URL of PDF file
 * @param {string} message - Optional message body
 */
exports.sendWhatsAppPDF = async (toPhone, pdfUrl, message = 'Your report is ready') => {
  try {
    const client = getClient();
    const response = await client.messages.create({
      from: `whatsapp:${process.env.TWILIO_PHONE_NUMBER}`,
      to: `whatsapp:${toPhone}`,
      body: message,
      mediaUrl: [pdfUrl],
    });

    return { success: true, sid: response.sid, status: response.status };
  } catch (err) {
    console.error('❌ WhatsApp PDF send error:', err && err.message ? err.message : err);
    return { success: false, error: err && err.message ? err.message : String(err) };
  }
};

/**
 * Fire-and-forget async send (does not throw)
 */
exports.sendWhatsAppPDFAsync = (toPhone, pdfUrl, message = 'Your report is ready') => {
  // don't await, but log errors
  exports.sendWhatsAppPDF(toPhone, pdfUrl, message).then((r) => {
    if (!r.success) console.error('Async send failed', r.error);
  }).catch((err) => console.error('Async send unexpected error', err));
};
