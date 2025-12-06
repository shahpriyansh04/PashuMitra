const Messages = require("../constants/Message");
const JsonResponse = require("../helper/JsonResponse");
const TryCatch = require("../helper/TryCatch");
const Auditor = require("../models/Auditor");
const jwt = require("jsonwebtoken");


// how long a token lasts before expiring
const tokenLasts = "365d";


//LOGIN
exports.apiLogin = async function (req, res) {
  let auditor = new Auditor(req.body);

  let result = await auditor.login();
  if (result) {
    let data = {
      token: jwt.sign(
        { _id: auditor.data._id, name: auditor.data.name, email: auditor.data.email },
        process.env.JWTSECRET,
        { expiresIn: tokenLasts }
      ),
      id: auditor.data._id,
      name: auditor.data.name,
      role: "auditor",
    };

    new JsonResponse(req, res).jsonSuccess(data, "Login success");
  } else {
    res.locals.data = {
      isValid: false,
      loginFailed: true,
    };
    res.locals.message = new Messages().INVALID_CREDENTIALS;
    new JsonResponse(req, res).jsonError();
  }
};

//REGISTER
exports.apiRegister = async function (req, res) {
  let auditor = new Auditor(req.body);
  console.log(req.body);

  let result = await auditor.register();
  if (result) {
    let data = {
      token: jwt.sign(
        { _id: auditor.data._id, name: auditor.data.fName, email: auditor.data.email },
        process.env.JWTSECRET,
        { expiresIn: tokenLasts }
      ),
      id: auditor.data._id,
      name: auditor.data.name,
      role: "auditor",
    };
    new JsonResponse(req, res).jsonSuccess(data, "Register success");
  } else {
    res.locals.data = {
      isVaild: false,
      authorizationFailed: true,
    };
    res.locals.message = regErrors;
    new JsonResponse(req, res).jsonError();
  }
};

//Auditor Exists?
exports.doesEmailExist = async function (req, res) {
  // throw new Error("This is a dummy exception for testing");
  console.log(Auditor.doesEmailExist(req.body.email));
  let emailBool = await Auditor.doesEmailExist(req.body.email);
  new JsonResponse(req, res).jsonSuccess(
    emailBool,
    new Messages().SUCCESSFULLY_RECEIVED
  );
};



exports.getById = async function(req, res){
  let auditor = new Auditor()
  let auditorDoc = await auditor.getById(req.params.id)
  new JsonResponse(req, res).jsonSuccess(auditorDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.getByEmail = async function(req, res){
  let auditor = new Auditor()
  let auditorDoc = await auditor.findByEmail(req.params.email)
  console.log(auditorDoc)
  new JsonResponse(req, res).jsonSuccess(auditorDoc, new Messages().SUCCESSFULLY_RECEIVED)
}

exports.updateById = async function (req, res) {
  let auditor = new Auditor();
  let auditorDoc = await auditor.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(auditorDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.updateByEmail = async function (req, res) {
  let auditor = new Auditor();
  let auditorDoc = await auditor.updateByEmail(req.params.email, req.body);
  new JsonResponse(req, res).jsonSuccess(auditorDoc, new Messages().SUCCESSFULLY_UPDATED);
};


exports.getAllAuditors = async function(req, res){
  let auditor = new Auditor()
  let auditors = await auditor.getAllAuditors()
  new JsonResponse(req, res).jsonSuccess(auditors, new Messages().SUCCESSFULLY_RECEIVED)
  return auditors
}

exports.deleteById= async function(req, res){
 let auditor = new Auditor();
 await auditor.deleteById()
 new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}