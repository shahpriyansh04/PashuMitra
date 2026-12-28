const multer = require('multer');
const os = require('os');

// Uploads (notes, identity cards) are only read once, so they go to the temp
// folder and each controller deletes them. They must never be served publicly.
const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

module.exports = upload;
