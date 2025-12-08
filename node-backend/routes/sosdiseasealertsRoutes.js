const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const sosdiseasealertsController = require('../controllers/sosdiseasealertsController');

//imports here

//code here

//Entity - SosDiseaseAlerts --start
//CRUD Operations - SosDiseaseAlerts
router.post('/create', AuthHelper.verifyToken, new TryCatch(sosdiseasealertsController.createSosDiseaseAlerts).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(sosdiseasealertsController.getById).tryCatchGlobe());
// Public endpoint - no auth required
router.get('/get-all', new TryCatch(sosdiseasealertsController.getAllSosDiseaseAlerts).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(sosdiseasealertsController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, new TryCatch(sosdiseasealertsController.updateById).tryCatchGlobe());
router.get("/get-alerts-real-time", AuthHelper.verifyToken, new TryCatch(sosdiseasealertsController.getAlertsRealTime).tryCatchGlobe());
router.get("/get-alerts-30d", AuthHelper.verifyToken, new TryCatch(sosdiseasealertsController.getAlerts30d).tryCatchGlobe());
//Entity - SosDiseaseAlerts - End

module.exports = router;