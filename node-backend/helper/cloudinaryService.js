const cloudinary = require('cloudinary').v2;
const fs = require('fs');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

exports.uploadFile = async (filePath, options = {}) => {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new Error('Cloudinary credentials are not set in environment');
  }

  const uploadOptions = Object.assign({ resource_type: 'auto', folder: 'sih_schemes' }, options);

  try {
    const res = await cloudinary.uploader.upload(filePath, uploadOptions);
    return { success: true, url: res.secure_url, raw: res };
  } catch (err) {
    return { success: false, error: err.message };
  } finally {
    // try remove local file if exists
    try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
  }
};
