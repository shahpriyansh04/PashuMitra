const Messages = require("../constants/Message");
  const JsonResponse = require("../helper/JsonResponse");
  const TryCatch = require("../helper/TryCatch");
  const Questionnaire = require("../models/Questionnaire");
const jwt = require("jsonwebtoken");

exports.createQuestionnaire = async function(req, res){
  let questionnaire = new Questionnaire(req.body)
 let questionnaireDoc = await questionnaire.createQuestionnaire();
 new JsonResponse(req, res).jsonSuccess(questionnaireDoc, "Created")
}

exports.getById = async function (req, res) {
  let questionnaire = new Questionnaire ()
let questionnaireDoc = await questionnaire.getById(req.params.id)
new JsonResponse(req, res).jsonSuccess(questionnaireDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.updateById = async function (req, res) {
  let questionnaire = new Questionnaire();
  let questionnaireDoc = await questionnaire.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(questionnaireDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.getAllQuestionnaires = async function (req, res) {
  let questionnaire = new Questionnaire ()
let questionnaires = await questionnaire.getAllQuestionnaires()
new JsonResponse(req, res).jsonSuccess(questionnaires, new Messages().SUCCESSFULLY_RECEIVED)
return questionnaires
}

exports.deleteById = async function (req, res) {
  let questionnaire = new Questionnaire ();
await questionnaire.deleteById()
new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}