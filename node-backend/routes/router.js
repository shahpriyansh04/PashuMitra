const express = require('express');
const router = express.Router();

//imports here
const sensorRoutes = require("./sensorRoutes");
const blogRoutes = require("./blogRoutes");
const dummyuserRoutes = require("./dummyuserRoutes");
const farmerRoutes = require("./farmerRoutes");
const activityRoutes = require('./activityRoutes');
const vapiRoutes = require('./vapiRoutes');
const schemeRoutes = require('./schemeRoutes');
const schemePdfRoutes = require('./schemePdfRoutes');

//code here
router.use("/sensor", sensorRoutes);
router.use("/blog", blogRoutes);
router.use("/dummyuser", dummyuserRoutes);
router.use('/farmer', farmerRoutes);
router.use('/activity', activityRoutes);
router.use('/vapi', vapiRoutes);
router.use('/schemes', schemeRoutes);
router.use('/schemes/pdf', schemePdfRoutes);
router.get("/health-check", (req,res)=>{
  res.json("Server Health: OK");
})

module.exports = router;