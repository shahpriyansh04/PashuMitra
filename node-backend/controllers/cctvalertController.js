const Messages = require("../constants/Message");
  const JsonResponse = require("../helper/JsonResponse");
  const TryCatch = require("../helper/TryCatch");
  const CctvAlert = require("../models/CctvAlert");
const jwt = require("jsonwebtoken");

exports.createCctvAlert = async function(req, res){
  let cctvalert = new CctvAlert({ ...req.body, farmer_id: String(req.apiUser._id) })
 let cctvalertDoc = await cctvalert.createCctvAlert();
 new JsonResponse(req, res).jsonSuccess(cctvalertDoc, "Created")
}

exports.getById = async function (req, res) {
  let cctvalert = new CctvAlert ()
let cctvalertDoc = await cctvalert.getById(req.params.id)
new JsonResponse(req, res).jsonSuccess(cctvalertDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.updateById = async function (req, res) {
  let cctvalert = new CctvAlert();
  let cctvalertDoc = await cctvalert.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(cctvalertDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.getAllCctvAlerts = async function (req, res) {
  let cctvalert = new CctvAlert ()
let cctvalerts = await cctvalert.getAllCctvAlerts()
// older alerts have no owner; show the rest only to the farm they belong to
cctvalerts = cctvalerts.filter((a) => !a.farmer_id || a.farmer_id === String(req.apiUser._id))
new JsonResponse(req, res).jsonSuccess(cctvalerts, new Messages().SUCCESSFULLY_RECEIVED)
return cctvalerts
}

exports.deleteById = async function (req, res) {
  let cctvalert = new CctvAlert ();
await cctvalert.deleteById()
new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}



exports.getAllCctvAlertsRealTime = async function (req, res) {
  let cctvalert = new CctvAlert ()
  let cctvalerts = await cctvalert.getAllCctvAlerts()
  //get most lastest (only 1)
  cctvalerts = cctvalerts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  cctvalerts = cctvalerts.slice(0, 1)
  new JsonResponse(req, res).jsonSuccess(cctvalerts, new Messages().SUCCESSFULLY_RECEIVED)
  return cctvalerts
}