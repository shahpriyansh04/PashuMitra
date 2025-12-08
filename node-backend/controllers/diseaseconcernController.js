const Messages = require("../constants/Message");
  const JsonResponse = require("../helper/JsonResponse");
  const TryCatch = require("../helper/TryCatch");
  const DiseaseConcern = require("../models/DiseaseConcern");
const jwt = require("jsonwebtoken");

exports.createDiseaseConcern = async function(req, res){
  let diseaseconcern = new DiseaseConcern(req.body)
 let diseaseconcernDoc = await diseaseconcern.createDiseaseConcern();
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