const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const auditorController = require('../controllers/auditorController');

//imports here

//code here

//Entity - Auditor --start
//Authentication - Auditor
router.post('/register', new TryCatch(auditorController.apiRegister).tryCatchGlobe());
router.post('/login', new TryCatch(auditorController.apiLogin).tryCatchGlobe());

//CRUD Operations - Auditor
router.post('/does-email-exists', AuthHelper.verifyToken, new TryCatch(auditorController.doesEmailExist).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(auditorController.getById).tryCatchGlobe());
router.get('/get-by-email/:email', AuthHelper.verifyToken, new TryCatch(auditorController.getByEmail).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(auditorController.getAllAuditors).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(auditorController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, new TryCatch(auditorController.updateById).tryCatchGlobe());
router.post("/update-by-email/:email", new TryCatch(auditorController.updateByEmail).tryCatchGlobe());
//Entity - Auditor - End

module.exports = router;