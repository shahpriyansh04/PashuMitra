const express = require('express');
const router = express.Router();
const TryCatch = require('../helper/TryCatch');
const upload = require('../helper/multerConfig');
const vapiController = require('../controllers/vapiController');

// Health/ping endpoint for the vapi
router.get('/ping', new TryCatch(vapiController.ping).tryCatchGlobe());

// Call agent endpoint - accepts JSON or form-data (no files)
router.post('/call', upload.none(), new TryCatch(vapiController.callAgent).tryCatchGlobe());

// Start a therapy call via VAPI
router.post('/therapy-call', upload.none(), new TryCatch(vapiController.startTherapyCall).tryCatchGlobe());

module.exports = router;
