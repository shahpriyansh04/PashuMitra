const { default: axios } = require("axios");
const Messages = require("../constants/Message");
const JsonResponse = require("../helper/JsonResponse");
const TryCatch = require("../helper/TryCatch");
const Farmer = require("../models/Farmer");
const SosDiseaseAlerts = require("../models/SosDiseaseAlerts");
const WhatsappNotification = require("../helper/WhatsappNotification");


exports.createSosDiseaseAlerts = async function (req, res) {
  let farmer = new Farmer()
  let farmerDoc = await farmer.getById(req.body.reportedBy)
  if (!farmerDoc) {
    res.locals.data = { isValid: false };
    res.locals.message = 'Farmer not found';
    return new JsonResponse(req, res).jsonError();
  }
  req.body.speciesType = farmerDoc.species.species_type;
  req.body.pincode = farmerDoc.location.pincode;
  // Optional: tell the district contact on WhatsApp. A failed message must not block the report.
  if (process.env.WHATSAPP_ALERT_NUMBER) {
    const whatsappNotification = new WhatsappNotification(process.env.WHATSAPP_ALERT_NUMBER, `Alert: Disease Type: ${req.body.diseaseType} and Severity: ${req.body.severity} Reported near pincode: ${farmerDoc.location.pincode} for farm type: ${farmerDoc.species.species_type}`);
    await whatsappNotification.sendWhatsappNotification();
  }
  let sosdiseasealerts = new SosDiseaseAlerts(req.body)
  let sosdiseasealertsDoc = await sosdiseasealerts.createSosDiseaseAlerts();
  new JsonResponse(req, res).jsonSuccess(sosdiseasealertsDoc, "Created")
}

exports.getById = async function (req, res) {
  let sosdiseasealerts = new SosDiseaseAlerts()
  let sosdiseasealertsDoc = await sosdiseasealerts.getById(req.params.id)
  new JsonResponse(req, res).jsonSuccess(sosdiseasealertsDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.updateById = async function (req, res) {
  let sosdiseasealerts = new SosDiseaseAlerts();
  let sosdiseasealertsDoc = await sosdiseasealerts.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(sosdiseasealertsDoc, new Messages().SUCCESSFULLY_UPDATED);
};

// Public: return all SOS disease alerts
exports.getAllSosDiseaseAlerts = async function (req, res) {
  let sosdiseasealerts = new SosDiseaseAlerts()
  // call the model method with the correct name
  let sosdiseasealertss = await sosdiseasealerts.getAllSosDiseaseAlerts()
  new JsonResponse(req, res).jsonSuccess(sosdiseasealertss, new Messages().SUCCESSFULLY_RECEIVED)
  return sosdiseasealertss
}

exports.deleteById = async function (req, res) {
  let sosdiseasealerts = new SosDiseaseAlerts();
  await sosdiseasealerts.deleteById()
  new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}


exports.getAlerts30d = async function (req, res) {
  let sosdiseasealerts = new SosDiseaseAlerts()
  let allAlerts = await sosdiseasealerts.getAllSosDiseaseAlerts();
  let farmer = new Farmer();
  let farmerDoc = await farmer.getById(req.apiUser._id);
  let response = await axios.post(`${process.env.AI_AGENTS_URL || "http://localhost:8000"}/nearby_alerts`, {
    "db_records": allAlerts,
    "current_farmer": {
      user_id: req.apiUser._id,
      farm_type: farmerDoc.species.species_type,
      pincode: farmerDoc.location.pincode,
      current_date: new Date().toISOString().split('T')[0]
    }
  })
  new JsonResponse(req, res).jsonSuccess(response.data, new Messages().SUCCESSFULLY_RECEIVED)
}

exports.getAlertsRealTime = async function (req, res) {
  let sosdiseasealerts = new SosDiseaseAlerts()
  let allAlerts = await sosdiseasealerts.getAllSosDiseaseAlerts();

  //fetch all alerts that were posted within 1 minute ago
  let oneMinuteAgo = new Date(Date.now() - 1 * 60 * 1000);
  allAlerts = allAlerts.filter((alert) => new Date(alert.reported_date) > oneMinuteAgo && alert.user_id !== req.apiUser._id);
  new JsonResponse(req, res).jsonSuccess(allAlerts, new Messages().SUCCESSFULLY_RECEIVED)
}