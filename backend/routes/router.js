const express = require('express');
const router = express.Router();

//imports here
const blogRoutes = require("./blogRoutes");
const dummyuserRoutes = require("./dummyuserRoutes");
const farmerRoutes = require("./farmerRoutes");
const activityRoutes = require('./activityRoutes');
const vapiRoutes = require('./vapiRoutes');

//code here
router.use("/blog", blogRoutes);
router.use("/dummyuser", dummyuserRoutes);
router.use('/farmer', farmerRoutes);
router.use('/activity', activityRoutes);
router.use('/vapi', vapiRoutes);
router.get("/health-check", (req,res)=>{
  res.json("Server Health: OK");
})

module.exports = router;