const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const vetController = require('../controllers/vetController');

//imports here

//code here

//Entity - Vet --start
//Authentication - Vet
router.post('/register', new TryCatch(vetController.apiRegister).tryCatchGlobe());
router.post('/login', new TryCatch(vetController.apiLogin).tryCatchGlobe());

//CRUD Operations - Vet
router.post('/does-email-exists', AuthHelper.verifyToken, new TryCatch(vetController.doesEmailExist).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(vetController.getById).tryCatchGlobe());
router.get('/get-by-email/:email', AuthHelper.verifyToken, new TryCatch(vetController.getByEmail).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(vetController.getAllVets).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, AuthHelper.ownRecordOnly, new TryCatch(vetController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, AuthHelper.ownRecordOnly, new TryCatch(vetController.updateById).tryCatchGlobe());
router.post("/update-by-email/:email", AuthHelper.verifyToken, new TryCatch(vetController.updateByEmail).tryCatchGlobe());
//Entity - Vet - End

module.exports = router;