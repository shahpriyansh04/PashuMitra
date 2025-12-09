const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const cctvalertController = require('../controllers/cctvalertController');

//imports here

//code here

//Entity - CctvAlert --start
//CRUD Operations - CctvAlert
router.post('/create', AuthHelper.verifyToken, new TryCatch(cctvalertController.createCctvAlert).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(cctvalertController.getById).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(cctvalertController.getAllCctvAlerts).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(cctvalertController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, new TryCatch(cctvalertController.updateById).tryCatchGlobe());
router.get('/get-all-real-time', AuthHelper.verifyToken, new TryCatch(cctvalertController.getAllCctvAlertsRealTime).tryCatchGlobe());
//Entity - CctvAlert - End

module.exports = router;