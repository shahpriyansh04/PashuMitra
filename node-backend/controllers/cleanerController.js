const Messages = require("../constants/Message");
const JsonResponse = require("../helper/JsonResponse");
const TryCatch = require("../helper/TryCatch");
const Cleaner = require("../models/Cleaner");
const jwt = require("jsonwebtoken");


// how long a token lasts before expiring
const tokenLasts = "365d";


//LOGIN
exports.apiLogin = async function (req, res) {
  let cleaner = new Cleaner(req.body);

  let result = await cleaner.login();
  if (result) {
    let data = {
      token: jwt.sign(
        { _id: cleaner.data._id, name: cleaner.data.name, email: cleaner.data.email },
        process.env.JWTSECRET,
        { expiresIn: tokenLasts }
      ),
      id: cleaner.data._id,
      name: cleaner.data.name,
      role: "cleaner",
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
  let cleaner = new Cleaner(req.body);
  console.log(req.body);

  let result = await cleaner.register();
  if (result) {
    let data = {
      token: jwt.sign(
        { _id: cleaner.data._id, name: cleaner.data.fName, email: cleaner.data.email },
        process.env.JWTSECRET,
        { expiresIn: tokenLasts }
      ),
      id: cleaner.data._id,
      name: cleaner.data.name,
      role: "cleaner",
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

//Cleaner Exists?
exports.doesEmailExist = async function (req, res) {
  // throw new Error("This is a dummy exception for testing");
  console.log(Cleaner.doesEmailExist(req.body.email));
  let emailBool = await Cleaner.doesEmailExist(req.body.email);
  new JsonResponse(req, res).jsonSuccess(
    emailBool,
    new Messages().SUCCESSFULLY_RECEIVED
  );
};



exports.getById = async function(req, res){
  let cleaner = new Cleaner()
  let cleanerDoc = await cleaner.getById(req.params.id)
  new JsonResponse(req, res).jsonSuccess(cleanerDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.getByEmail = async function(req, res){
  let cleaner = new Cleaner()
  let cleanerDoc = await cleaner.findByEmail(req.params.email)
  console.log(cleanerDoc)
  new JsonResponse(req, res).jsonSuccess(cleanerDoc, new Messages().SUCCESSFULLY_RECEIVED)
}

exports.updateById = async function (req, res) {
  let cleaner = new Cleaner();
  let cleanerDoc = await cleaner.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(cleanerDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.updateByEmail = async function (req, res) {
  let cleaner = new Cleaner();
  let cleanerDoc = await cleaner.updateByEmail(req.params.email, req.body);
  new JsonResponse(req, res).jsonSuccess(cleanerDoc, new Messages().SUCCESSFULLY_UPDATED);
};


exports.getAllCleaners = async function(req, res){
  let cleaner = new Cleaner()
  let cleaners = await cleaner.getAllCleaners()
  new JsonResponse(req, res).jsonSuccess(cleaners, new Messages().SUCCESSFULLY_RECEIVED)
  return cleaners
}

exports.deleteById= async function(req, res){
 let cleaner = new Cleaner();
 await cleaner.deleteById()
 new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}