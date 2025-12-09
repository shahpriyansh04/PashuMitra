const express = require('express');
const router = express.Router();

//imports here
const questionnaireRoutes = require("./questionnaireRoutes");
const cctvalertRoutes = require("./cctvalertRoutes");
const diseaseconcernRoutes = require("./diseaseconcernRoutes");
const sosdiseasealertsRoutes = require("./sosdiseasealertsRoutes");
const chatRoutes = require("./chatRoutes");
const auditorRoutes = require("./auditorRoutes");
const cleanerRoutes = require("./cleanerRoutes");
const vetRoutes = require("./vetRoutes");
const sensorRoutes = require("./sensorRoutes");
const blogRoutes = require("./blogRoutes");
const dummyuserRoutes = require("./dummyuserRoutes");
const farmerRoutes = require("./farmerRoutes");
const activityRoutes = require('./activityRoutes');
const vapiRoutes = require('./vapiRoutes');
const schemeRoutes = require('./schemeRoutes');


//code here
router.use("/questionnaire", questionnaireRoutes);
router.use("/cctvalert", cctvalertRoutes);
router.use("/diseaseconcern", diseaseconcernRoutes);
router.use("/sosdiseasealerts", sosdiseasealertsRoutes);
router.use("/chat", chatRoutes);
router.use("/auditor", auditorRoutes);
router.use("/cleaner", cleanerRoutes);
router.use("/vet", vetRoutes);
router.use("/sensor", sensorRoutes);
router.use("/blog", blogRoutes);
router.use("/dummyuser", dummyuserRoutes);
router.use('/farmer', farmerRoutes);
router.use('/activity', activityRoutes);
router.use('/vapi', vapiRoutes);
router.use('/schemes', schemeRoutes);
router.get("/health-check", (req,res)=>{
  res.json("Server Health: OK");
})

module.exports = router;