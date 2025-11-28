const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { uploadFile } = require('./cloudinaryService');

function safeText(text) {
  if (!text && text !== 0) return '';
  return String(text);
}

/**
 * Generate a PDF summarizing schemes for a farmer and upload to Cloudinary.
 * @param {Object} farmer - Farmer object (new schema with personal_details, location, etc.)
 * @param {Array} schemes - Array of scheme objects with details
 * @returns {Object} { success, url, raw }
 */
exports.generateSchemesPdfAndUpload = async (farmer, schemes) => {
  // create temp file
  const tmpDir = os.tmpdir();
  const farmerPhone = farmer.personal_details?.phone || Date.now();
  const fileName = `schemes_${farmerPhone}.pdf`;
  const filePath = path.join(tmpDir, fileName);

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header
      doc.fontSize(18).text('Farmer Scheme Recommendations', { align: 'center' });
      doc.moveDown();

      // Farmer info from new schema
      const farmerName = farmer.personal_details?.name || 'N/A';
      const farmerPhoneNum = farmer.personal_details?.phone || '';
      const farmerState = farmer.location?.state || '';
      const farmerDistrict = farmer.location?.district || '';
      const farmerPincode = farmer.location?.pincode || '';
      const farmerSpecies = farmer.species?.species_type || '';

      doc.fontSize(12).text(`Name: ${safeText(farmerName)}`);
      doc.text(`Phone: ${safeText(farmerPhoneNum)}`);
      doc.text(`State: ${safeText(farmerState)}`);
      doc.text(`District: ${safeText(farmerDistrict)}`);
      doc.text(`Pincode: ${safeText(farmerPincode)}`);
      doc.text(`Species Type: ${safeText(farmerSpecies)}`);
      doc.moveDown();

      // Intro
      doc.fontSize(11).text('Based on your farmer profile, the following schemes are recommended. Each entry lists main benefits, eligibility signals, and a short action plan to apply.');
      doc.moveDown();

      // Schemes
      schemes.forEach((s, idx) => {
        doc.fontSize(14).text(`${idx + 1}. ${s.scheme_name}`);
        doc.moveDown(0.2);
        if (s.category) doc.fontSize(10).text(`Category: ${safeText(s.category)}`);
        if (s.level) doc.fontSize(10).text(`Level: ${safeText(s.level)}`);
        if (s.description) {
          doc.moveDown(0.1);
          doc.fontSize(10).text(`Description: ${safeText(s.description)}`);
        }
        if (s.benefits) {
          doc.moveDown(0.1);
          doc.fontSize(10).text('Benefits:');
          doc.fontSize(10).list(Array.isArray(s.benefits) ? s.benefits : [safeText(s.benefits)]);
        }
        if (s.eligibility_signals) {
          doc.moveDown(0.1);
          doc.fontSize(10).text('Why this fits you:');
          const signals = Array.isArray(s.eligibility_signals) ? s.eligibility_signals : [safeText(s.eligibility_signals)];
          doc.fontSize(10).list(signals.slice(0, 8));
        }
        if (s.official_link) {
          doc.moveDown(0.1);
          doc.fontSize(9).fillColor('blue').text(`Official link: ${s.official_link}`);
          doc.fillColor('black');
        }
        doc.moveDown();
      });

      doc.moveDown();
      doc.fontSize(10).text('Next steps (general):');
      doc.list([
        'Gather required documents (ID, land papers, Aadhaar, bank details)',
        'Visit the official scheme link or your local agriculture office',
        'Fill the application form or request help from extension officers',
      ]);

      doc.end();

      stream.on('finish', async () => {
        try {
          const uploadRes = await uploadFile(filePath, { resource_type: 'auto' });
          if (!uploadRes.success) return reject(new Error(uploadRes.error || 'Cloudinary upload failed'));
          resolve({ success: true, url: uploadRes.url, raw: uploadRes.raw });
        } catch (err) {
          return reject(err);
        }
      });

      stream.on('error', (err) => reject(err));
    } catch (err) {
      reject(err);
    }
  });
};
