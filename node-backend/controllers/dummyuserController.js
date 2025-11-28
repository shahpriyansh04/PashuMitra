const Messages = require("../constants/Message");
const JsonResponse = require("../helper/JsonResponse");
const TryCatch = require("../helper/TryCatch");
const DummyUser = require("../models/DummyUser");
const jwt = require("jsonwebtoken");


// how long a token lasts before expiring
const tokenLasts = "365d";


//LOGIN
exports.apiLogin = async function (req, res) {
  let dummyuser = new DummyUser(req.body);

  let result = await dummyuser.login();
  if (result) {
    let data = {
      token: jwt.sign(
        { _id: dummyuser.data._id, name: dummyuser.data.name, email: dummyuser.data.email },
        process.env.JWTSECRET,
        { expiresIn: tokenLasts }
      ),
      id: dummyuser.data._id,
      name: dummyuser.data.name,
      role: "dummyuser",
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
  let dummyuser = new DummyUser(req.body);
  console.log(req.body);

  let result = await dummyuser.register();
  if (result) {
    let data = {
      token: jwt.sign(
        { _id: dummyuser.data._id, name: dummyuser.data.fName, email: dummyuser.data.email },
        process.env.JWTSECRET,
        { expiresIn: tokenLasts }
      ),
      id: dummyuser.data._id,
      name: dummyuser.data.name,
      role: "dummyuser",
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

//DummyUser Exists?
exports.doesEmailExist = async function (req, res) {
  // throw new Error("This is a dummy exception for testing");
  console.log(DummyUser.doesEmailExist(req.body.email));
  let emailBool = await DummyUser.doesEmailExist(req.body.email);
  new JsonResponse(req, res).jsonSuccess(
    emailBool,
    new Messages().SUCCESSFULLY_RECEIVED
  );
};



exports.getById = async function(req, res){
  let dummyuser = new DummyUser()
  let dummyuserDoc = await dummyuser.getById(req.params.id)
  new JsonResponse(req, res).jsonSuccess(dummyuserDoc, new Messages().SUCCESSFULLY_RECEIVED)

}

exports.getByEmail = async function(req, res){
  let dummyuser = new DummyUser()
  let dummyuserDoc = await dummyuser.findByEmail(req.params.email)
  console.log(dummyuserDoc)
  new JsonResponse(req, res).jsonSuccess(dummyuserDoc, new Messages().SUCCESSFULLY_RECEIVED)
}

exports.updateById = async function (req, res) {
  let dummyuser = new DummyUser();
  let dummyuserDoc = await dummyuser.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(dummyuserDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.updateByEmail = async function (req, res) {
  let dummyuser = new DummyUser();
  let dummyuserDoc = await dummyuser.updateByEmail(req.params.email, req.body);
  new JsonResponse(req, res).jsonSuccess(dummyuserDoc, new Messages().SUCCESSFULLY_UPDATED);
};


exports.getAllDummyUsers = async function(req, res){
  let dummyuser = new DummyUser()
  let dummyusers = await dummyuser.getAllDummyUsers()
  new JsonResponse(req, res).jsonSuccess(dummyusers, new Messages().SUCCESSFULLY_RECEIVED)
  return dummyusers
}

exports.deleteById= async function(req, res){
 let dummyuser = new DummyUser();
 await dummyuser.deleteById()
 new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED)
}