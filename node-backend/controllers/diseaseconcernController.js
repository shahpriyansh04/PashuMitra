const Messages = require("../constants/Message");
  const JsonResponse = require("../helper/JsonResponse");
  const TryCatch = require("../helper/TryCatch");
const WhatsappNotification = require("../helper/WhatsappNotification");
  const DiseaseConcern = require("../models/DiseaseConcern");
const jwt = require("jsonwebtoken");

exports.createDiseaseConcern = async function(req, res){
  let diseaseconcern = new DiseaseConcern(req.body)
 let diseaseconcernDoc = await diseaseconcern.createDiseaseConcern();
 let whatsappNotification = new WhatsappNotification("919930990504", `Alert: Disease Concern: Disease Type: ${req.body.category} and Severity: ${req.body.severity} and Symptoms: ${req.body.symptoms} Reported by VET for farm type: ${req.body.speciesType}`);
 await whatsappNotification.sendWhatsappNotification();
 new JsonResponse(req, res).jsonSuccess(diseaseconcernDoc, "Created")
}

exports.getById = async function (req, res) {
  let diseaseconcern = new DiseaseConcern ()
let diseaseconcernDoc = await diseaseconcern.getById(req.params.id)
new JsonResponse(req, res).jsonSuccess(diseaseconcernDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.updateById = async function (req, res) {
  let diseaseconcern = new DiseaseConcern();
  let diseaseconcernDoc = await diseaseconcern.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(diseaseconcernDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.getAllDiseaseConcerns = async function (req, res) {
  let diseaseconcern = new DiseaseConcern ()
let diseaseconcerns = await diseaseconcern.getAllDiseaseConcerns()
new JsonResponse(req, res).jsonSuccess(diseaseconcerns, new Messages().SUCCESSFULLY_RECEIVED)
return diseaseconcerns
}

exports.deleteById = async function (req, res) {
  let diseaseconcern = new DiseaseConcern ();
await diseaseconcern.deleteById()
new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}

exports.getDiseaseConcernRealTime = async function (req, res) {
  let diseaseconcern = new DiseaseConcern();
  let allConcerns = await diseaseconcern.getAllDiseaseConcerns();

  //fetch all concerns that were posted within 1 minute ago
  let oneMinuteAgo = new Date(Date.now() - 1 * 60 * 1000);
  allConcerns = allConcerns.filter((concern) => new Date(concern.createdAt) > oneMinuteAgo);
  new JsonResponse(req, res).jsonSuccess(allConcerns, new Messages().SUCCESSFULLY_RECEIVED);
}