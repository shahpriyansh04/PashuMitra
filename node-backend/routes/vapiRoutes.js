const express = require('express');
const router = express.Router();
const TryCatch = require('../helper/TryCatch');
const AuthHelper = require('../helper/JWTAuthHelper');
const upload = require('../helper/multerConfig');
const vapiController = require('../controllers/vapiController');

// Health/ping endpoint for the vapi
router.get('/ping', new TryCatch(vapiController.ping).tryCatchGlobe());

// Call agent endpoint - accepts JSON or form-data (no files)
router.post('/call', upload.none(), new TryCatch(vapiController.callAgent).tryCatchGlobe());

// Call the signed-in farmer (web app phone button)
router.post('/call-me', AuthHelper.verifyToken, new TryCatch(vapiController.callMe).tryCatchGlobe());

// Outbound calls cost money: signed-in users only
router.post('/therapy-call', AuthHelper.verifyToken, upload.none(), new TryCatch(vapiController.startTherapyCall).tryCatchGlobe());

// Make a squad call - bilingual support (English + Hindi)
router.post('/make-squad-call', AuthHelper.verifyToken, upload.none(), new TryCatch(vapiController.makeSquadCall).tryCatchGlobe());

// Lookup a user by phone (public)
router.post('/lookup-by-phone', upload.none(), new TryCatch(vapiController.getUserByPhone).tryCatchGlobe());

// Create a log synchronously during a call (minimal input)
router.post('/create-log', upload.none(), new TryCatch(vapiController.createLogRealtime).tryCatchGlobe());

// Get weather and news by pincode
router.post('/weather-news', upload.none(), new TryCatch(vapiController.getWeatherAndNews).tryCatchGlobe());

// ==================== HINDI ROUTES ====================

// Lookup a user by phone - Hindi Version
router.post('/lookup-by-phone-hi', upload.none(), new TryCatch(vapiController.getUserByPhoneHindi).tryCatchGlobe());

// Create a log synchronously during a call - Hindi Version
router.post('/create-log-hi', upload.none(), new TryCatch(vapiController.createLogRealtimeHindi).tryCatchGlobe());

module.exports = router;
