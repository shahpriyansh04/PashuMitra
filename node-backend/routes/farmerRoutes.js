const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const farmerController = require('../controllers/farmerController');
const upload = require('../helper/multerConfig');

// Authentication
// register accepts multipart form-data with aadhar file + password/species_type fields
router.post('/register', 
  upload.any(), 
  new TryCatch(farmerController.apiRegister).tryCatchGlobe());
// Accept application/json or form-data (no files) for login
router.post('/login', upload.none(), new TryCatch(farmerController.apiLogin).tryCatchGlobe());

// Get farmer id by phone (public) - accepts JSON or form-data
router.post('/get-id-by-phone', upload.none(), new TryCatch(farmerController.getIdByPhone).tryCatchGlobe());

// Get farmer details by phone (public - no auth required)
router.get('/get-by-phone/:phone', new TryCatch(farmerController.getFarmerByPhone).tryCatchGlobe());

// Onboarding - upload aadhar
router.post('/onboard/upload-aadhar', upload.single('aadhar'), new TryCatch(farmerController.uploadAadhar).tryCatchGlobe());

// Utility
router.post('/does-phone-exist', upload.none(), AuthHelper.verifyToken, new TryCatch(farmerController.doesPhoneExist).tryCatchGlobe());

// CRUD
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(farmerController.getById).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(farmerController.getAllFarmers).tryCatchGlobe());
router.post('/update-by-id/:id', upload.none(), AuthHelper.verifyToken, new TryCatch(farmerController.updateById).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(farmerController.deleteById).tryCatchGlobe());

module.exports = router;
