const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const diseaseconcernController = require('../controllers/diseaseconcernController');

//imports here

//code here

//Entity - DiseaseConcern --start
//CRUD Operations - DiseaseConcern
router.post('/create', AuthHelper.verifyToken, new TryCatch(diseaseconcernController.createDiseaseConcern).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(diseaseconcernController.getById).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(diseaseconcernController.getAllDiseaseConcerns).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(diseaseconcernController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, new TryCatch(diseaseconcernController.updateById).tryCatchGlobe());
router.get("/get-disease-concern-real-time", AuthHelper.verifyToken, new TryCatch(diseaseconcernController.getDiseaseConcernRealTime).tryCatchGlobe());

//Entity - DiseaseConcern - End

module.exports = router;