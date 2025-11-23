const express = require('express');
const router = express.Router();

//imports here
const blogRoutes = require("./blogRoutes");
const dummyuserRoutes = require("./dummyuserRoutes");

//code here
router.use("/blog", blogRoutes);
router.use("/dummyuser", dummyuserRoutes);
router.get("/health-check", (req,res)=>{
  res.json("Server Health: OK");
})

module.exports = router;