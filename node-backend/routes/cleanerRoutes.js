const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const cleanerController = require('../controllers/cleanerController');

//imports here

//code here

//Entity - Cleaner --start
//Authentication - Cleaner
router.post('/register', new TryCatch(cleanerController.apiRegister).tryCatchGlobe());
router.post('/login', new TryCatch(cleanerController.apiLogin).tryCatchGlobe());

//CRUD Operations - Cleaner
router.post('/does-email-exists', AuthHelper.verifyToken, new TryCatch(cleanerController.doesEmailExist).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(cleanerController.getById).tryCatchGlobe());
router.get('/get-by-email/:email', AuthHelper.verifyToken, new TryCatch(cleanerController.getByEmail).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(cleanerController.getAllCleaners).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(cleanerController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, new TryCatch(cleanerController.updateById).tryCatchGlobe());
router.post("/update-by-email/:email", new TryCatch(cleanerController.updateByEmail).tryCatchGlobe());
//Entity - Cleaner - End

module.exports = router;