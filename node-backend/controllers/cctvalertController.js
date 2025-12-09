const Messages = require("../constants/Message");
  const JsonResponse = require("../helper/JsonResponse");
  const TryCatch = require("../helper/TryCatch");
  const CctvAlert = require("../models/CctvAlert");
const jwt = require("jsonwebtoken");

exports.createCctvAlert = async function(req, res){
  let cctvalert = new CctvAlert(req.body)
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
new JsonResponse(req, res).jsonSuccess(cctvalerts, new Messages().SUCCESSFULLY_RECEIVED)
return cctvalerts
}

exports.deleteById = async function (req, res) {
  let cctvalert = new CctvAlert ();
await cctvalert.deleteById()
new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}