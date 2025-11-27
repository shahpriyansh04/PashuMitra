const express = require('express');
const router = express.Router();
const schemePdfController = require('../controllers/schemePdfController');
const multer = require('multer');
const upload = multer();

// Use upload.none() to parse multipart/form-data fields (no files expected)
router.post('/send-pdf', upload.none(), schemePdfController.sendSchemesPdf);

module.exports = router;
