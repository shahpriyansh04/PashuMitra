const express = require('express');
const router = express.Router();
const AuthHelper = require('../helper/JWTAuthHelper');
const TryCatch = require('../helper/TryCatch');
const Messages = require('../constants/Message');
const blogController = require('../controllers/blogController');

//imports here

//code here

//Entity - Blog --start
//CRUD Operations - Blog
router.post('/create', AuthHelper.verifyToken, new TryCatch(blogController.createBlog).tryCatchGlobe());
router.get('/get-by-id/:id', AuthHelper.verifyToken, new TryCatch(blogController.getById).tryCatchGlobe());
router.get('/get-all', AuthHelper.verifyToken, new TryCatch(blogController.getAllBlogs).tryCatchGlobe());
router.delete('/delete-by-id/:id', AuthHelper.verifyToken, new TryCatch(blogController.deleteById).tryCatchGlobe());
router.post("/update-by-id/:id", AuthHelper.verifyToken, new TryCatch(blogController.updateById).tryCatchGlobe());
//Entity - Blog - End

module.exports = router;