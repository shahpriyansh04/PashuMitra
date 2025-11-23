const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const dummyuserController = require('../controllers/dummyuserController');

//imports here

//code here

//Entity - DummyUser --start
//Authentication - DummyUser
router.post('/register', new TryCatch(dummyuserController.apiRegister).tryCatchGlobe());
router.post('/login', new TryCatch(dummyuserController.apiLogin).tryCatchGlobe());

//CRUD Operations - DummyUser
router.post('/does-email-exists', AuthHelper.verifyToken, new TryCatch(dummyuserController.doesEmailExist).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(dummyuserController.getById).tryCatchGlobe());
router.get('/get-by-email/:email', AuthHelper.verifyToken, new TryCatch(dummyuserController.getByEmail).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(dummyuserController.getAllDummyUsers).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(dummyuserController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, new TryCatch(dummyuserController.updateById).tryCatchGlobe());
router.post("/update-by-email/:email", new TryCatch(dummyuserController.updateByEmail).tryCatchGlobe());
//Entity - DummyUser - End

module.exports = router;