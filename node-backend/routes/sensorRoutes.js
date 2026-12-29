const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const sensorController = require('../controllers/sensorController');

//imports here

//code here

//Entity - Sensor --start
//CRUD Operations - Sensor
router.post('/create',  new TryCatch(sensorController.createSensor).tryCatchGlobe());
// Latest reading of each shed of the signed-in farmer
router.get('/my-sheds', AuthHelper.verifyToken, new TryCatch(sensorController.getMySheds).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(sensorController.getById).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(sensorController.getAllSensors).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(sensorController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, new TryCatch(sensorController.updateById).tryCatchGlobe());
//Entity - Sensor - End

module.exports = router;