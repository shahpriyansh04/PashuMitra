const Farmer = require('../models/Farmer');
const schemeMatcher = require('../helper/schemeMatcher');
const { generateSchemesPdfAndUpload } = require('../helper/pdfGenerator');
const { sendWhatsAppPDF, sendWhatsAppPDFAsync } = require('../helper/whatsappService');
const JsonResponse = require('../helper/JsonResponse');

/**
 * POST /schemes/send-pdf
 * body: { phone, toPhone, async }
 */
exports.sendSchemesPdf = async (req, res) => {
  try {
    // Behavior: use only `phone` from request as the recipient (WhatsApp). Always send WhatsApp by default.
  const body = req.body || {};
  const phone = (body.phone || '').toString().trim();
  const isAsync = body.async;
  if (!phone) return res.status(400).json({ success: false, message: 'phone (recipient) is required' });

  // Normalize for DB lookup: farmer phones are stored as 10-digit numbers (e.g. 9819485584).
  // Accept incoming phone with or without country code. Use last 10 digits for lookup.
  const digits = phone.replace(/\D/g, '');
  const dbPhone = digits.length > 10 ? digits.slice(-10) : digits;

  // look up farmer by normalized dbPhone
  const farmer = await Farmer.findByPhone(dbPhone);
  if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found for provided phone' });

    // get top schemes
    const matches = schemeMatcher.findEligibleSchemes(farmer, { limit: 5 });
    const top = matches.slice(0, 5).map(m => ({ ...m.scheme, score: m.score, reasons: m.reasons }));

    // generate and upload PDF
    const uploadRes = await generateSchemesPdfAndUpload(farmer, top);
    if (!uploadRes || !uploadRes.success) return JsonResponse.error(res, 'Failed to create/upload PDF', 500);

    // Always send WhatsApp to the farmer's phone (sender is taken from env TWILIO_PHONE_NUMBER).
    const message = `Hello ${farmer.name || ''}, here are scheme recommendations we've prepared for you.`;

    // Ensure Twilio recipient uses international format with +91 prefix when necessary
    const twilioPhone = phone.startsWith('+') ? phone : `+91${dbPhone}`;

    if (isAsync === false) {
      // synchronous send
      const sendRes = await sendWhatsAppPDF(twilioPhone, uploadRes.url, message);
      if (!sendRes.success) return res.status(500).json({ success: false, message: 'Failed to send WhatsApp message: ' + sendRes.error });
      return res.status(200).json({ success: true, data: { url: uploadRes.url, sid: sendRes.sid, status: sendRes.status } });
    } else {
      // fire-and-forget (default)
      sendWhatsAppPDFAsync(twilioPhone, uploadRes.url, message);
      return res.status(200).json({ success: true, data: { url: uploadRes.url, info: 'Sending async' } });
    }
  } catch (err) {
    console.error('sendSchemesPdf error', err);
    return res.status(500).json({ success: false, message: err.message || 'Internal error' });
  }
};
