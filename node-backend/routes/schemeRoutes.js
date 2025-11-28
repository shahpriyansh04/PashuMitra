const express = require('express');
const router = express.Router();
const TryCatch = require('../helper/TryCatch');
const upload = require('../helper/multerConfig');
const schemeController = require('../controllers/schemeController');

// Suggest schemes for a farmer by phone
router.post('/suggest', upload.none(), new TryCatch(schemeController.suggestForPhone).tryCatchGlobe());

module.exports = router;
