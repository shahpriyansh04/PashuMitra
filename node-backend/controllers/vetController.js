const Messages = require("../constants/Message");
const JsonResponse = require("../helper/JsonResponse");
const TryCatch = require("../helper/TryCatch");
const Vet = require("../models/Vet");
const jwt = require("jsonwebtoken");


// how long a token lasts before expiring
const tokenLasts = "365d";


//LOGIN
exports.apiLogin = async function (req, res) {
  let vet = new Vet(req.body);

  let result = await vet.login();
  if (result) {
    let data = {
      token: jwt.sign(
        { _id: vet.data._id, name: vet.data.name, email: vet.data.email },
        process.env.JWTSECRET,
        { expiresIn: tokenLasts }
      ),
      id: vet.data._id,
      name: vet.data.name,
      role: "vet",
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
  let vet = new Vet(req.body);

  let result = await vet.register();
  if (result) {
    let data = {
      token: jwt.sign(
        { _id: vet.data._id, name: vet.data.name, email: vet.data.email },
        process.env.JWTSECRET,
        { expiresIn: tokenLasts }
      ),
      id: vet.data._id,
      name: vet.data.name,
      role: "vet",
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

//Vet Exists?
exports.doesEmailExist = async function (req, res) {
  // throw new Error("This is a dummy exception for testing");
  console.log(Vet.doesEmailExist(req.body.email));
  let emailBool = await Vet.doesEmailExist(req.body.email);
  new JsonResponse(req, res).jsonSuccess(
    emailBool,
    new Messages().SUCCESSFULLY_RECEIVED
  );
};



exports.getById = async function(req, res){
  let vet = new Vet()
  let vetDoc = await vet.getById(req.params.id)
  new JsonResponse(req, res).jsonSuccess(vetDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.getByEmail = async function(req, res){
  let vet = new Vet()
  let vetDoc = await vet.findByEmail(req.params.email)
  console.log(vetDoc)
  new JsonResponse(req, res).jsonSuccess(vetDoc, new Messages().SUCCESSFULLY_RECEIVED)
}

exports.updateById = async function (req, res) {
  let vet = new Vet();
  let vetDoc = await vet.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(vetDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.updateByEmail = async function (req, res) {
  if (req.apiUser.email !== req.params.email) {
    res.locals.data = { isValid: false };
    res.locals.message = 'You can only change your own account';
    res.locals.status_code = 403;
    return new JsonResponse(req, res).jsonError();
  }
  let vet = new Vet();
  let vetDoc = await vet.updateByEmail(req.params.email, req.body);
  new JsonResponse(req, res).jsonSuccess(vetDoc, new Messages().SUCCESSFULLY_UPDATED);
};


exports.getAllVets = async function(req, res){
  let vet = new Vet()
  let vets = await vet.getAllVets()
  new JsonResponse(req, res).jsonSuccess(vets, new Messages().SUCCESSFULLY_RECEIVED)
  return vets
}

exports.deleteById= async function(req, res){
 let vet = new Vet();
 await vet.deleteById(req.params.id)
 new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}