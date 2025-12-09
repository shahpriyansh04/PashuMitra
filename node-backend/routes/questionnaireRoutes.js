const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const questionnaireController = require('../controllers/questionnaireController');

//imports here

//code here

//Entity - Questionnaire --start
//CRUD Operations - Questionnaire
router.post('/create', AuthHelper.verifyToken, new TryCatch(questionnaireController.createQuestionnaire).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(questionnaireController.getById).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(questionnaireController.getAllQuestionnaires).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(questionnaireController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, new TryCatch(questionnaireController.updateById).tryCatchGlobe());
//Entity - Questionnaire - End

module.exports = router;