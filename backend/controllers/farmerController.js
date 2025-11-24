const Messages = require('../constants/Message');
const JsonResponse = require('../helper/JsonResponse');
const Farmer = require('../models/Farmer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const tokenLasts = '365d';

exports.apiRegister = async function (req, res) {
  try {
    // Expect uploaded aadhar file
    if (!req.file) {
      res.locals.data = { isValid: false };
      res.locals.message = 'aadhar file is required for onboarding';
      return new JsonResponse(req, res).jsonError();
    }

    // Password is mandatory for signup
    const rawPassword = req.body.password;
    if (!rawPassword) {
      res.locals.data = { isValid: false };
      res.locals.message = 'password is required for signup';
      return new JsonResponse(req, res).jsonError();
    }

    const filePath = req.file.path;
    const { extractAadharFields } = require('../helper/geminiHelper');
    // extract fields from aadhar using external helper
    const extracted = await extractAadharFields(filePath);

    // extracted should contain at least phone (used as unique key)
    if (!extracted || !extracted.phone) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Failed to extract phone from aadhar';
      return new JsonResponse(req, res).jsonError();
    }

    // check uniqueness
    let farmerModel = new Farmer(extracted);
    const phoneExists = await farmerModel.doesPhoneExist(extracted.phone);
    if (phoneExists) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone already exists';
      return new JsonResponse(req, res).jsonError();
    }

    // assemble cleaned data and attach aadhar path and any extracted fields
    farmerModel.cleanUp();
    const cleaned = farmerModel.data;
    cleaned.aadhar = filePath;
  // hash password before storing
  const salt = await bcrypt.genSalt(10);
  cleaned.password = await bcrypt.hash(rawPassword, salt);
    // also attach extracted pincode/name/state/district if present
    if (extracted.name) cleaned.name = extracted.name;
    if (extracted.district) cleaned.district = extracted.district;
    if (extracted.state) cleaned.state = extracted.state;
    if (extracted.pincode) cleaned.pincode = extracted.pincode;

    // Merge optional onboarding fields from req.body (form-data)
    // Accept farm_profile, infrastructure, biosecurity, financial_profile, health_status, preferences as JSON strings or objects
    function parseMaybeJSON(field) {
      if (!req.body[field]) return null;
      try {
        return typeof req.body[field] === 'string' ? JSON.parse(req.body[field]) : req.body[field];
      } catch (e) {
        return req.body[field];
      }
    }

    const optionalFields = ['farm_profile', 'infrastructure', 'biosecurity', 'financial_profile', 'health_status', 'preferences'];
    for (const f of optionalFields) {
      const value = parseMaybeJSON(f);
      if (value) cleaned[f] = { ...(cleaned[f] || {}), ...value };
    }

    // ensure minimal farm_profile data exists (either from extraction or provided fields)
    if (!cleaned.farm_profile || !cleaned.farm_profile.farm_type || typeof cleaned.farm_profile.animal_count === 'undefined') {
      res.locals.data = { isValid: false };
      res.locals.message = 'farm_profile.farm_type and farm_profile.animal_count are required (extracted or provided)';
      return new JsonResponse(req, res).jsonError();
    }

    const farmersCollection = require('../db').db().collection('farmer');
    const insertResult = await farmersCollection.insertOne(cleaned);
    const inserted = insertResult.ops && insertResult.ops[0] ? insertResult.ops[0] : (insertResult.insertedId ? { _id: insertResult.insertedId, ...cleaned } : cleaned);

    const token = jwt.sign({ _id: inserted._id, name: inserted.name }, process.env.JWTSECRET, { expiresIn: tokenLasts });
    // set httpOnly cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: 1000 * 60 * 60 * 24 * 365
    });
    const tokenData = { token, id: inserted._id, name: inserted.name, role: 'farmer' };
    new JsonResponse(req, res).jsonSuccess(tokenData, 'Register success');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

// simple login by farmer_id (could be phone in real apps)
exports.apiLogin = async function (req, res) {
    console.log("Login request body:", req.body);
  const { phone } = req.body;
  const { password } = req.body;
  if (!password) {
    res.locals.data = { isValid: false };
    res.locals.message = 'password is required';
    return new JsonResponse(req, res).jsonError();
  }
  if (!phone) {
    res.locals.data = { isValid: false };
    res.locals.message = 'phone is required';
    return new JsonResponse(req, res).jsonError();
  }

  let farmer = new Farmer();
  let farmerDoc = await farmer.findByPhone(phone);
  if (farmerDoc) {
    // verify password
    const ok = await bcrypt.compare(password, farmerDoc.password || farmerDoc.passwordHash || '');
    if (!ok) {
      res.locals.data = { isValid: false, loginFailed: true };
      res.locals.message = new Messages().INVALID_CREDENTIALS;
      return new JsonResponse(req, res).jsonError();
    }
    const token = jwt.sign({ _id: farmerDoc._id, name: farmerDoc.name }, process.env.JWTSECRET, { expiresIn: tokenLasts });
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: 1000 * 60 * 60 * 24 * 365
    });
    const data = { token, id: farmerDoc._id, name: farmerDoc.name, role: 'farmer' };
    new JsonResponse(req, res).jsonSuccess(data, 'Login success');
  } else {
    res.locals.data = { isValid: false, loginFailed: true };
    res.locals.message = new Messages().INVALID_CREDENTIALS;
    new JsonResponse(req, res).jsonError();
  }
};

// Return farmer _id for a given phone (protected endpoint)
exports.getIdByPhone = async function (req, res) {
  try {
    const { phone } = req.body;
    if (!phone) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone is required';
      return new JsonResponse(req, res).jsonError();
    }
    let farmer = new Farmer();
    const doc = await farmer.findByPhone(phone);
    if (!doc) {
      res.locals.data = { isValid: false };
      res.locals.message = 'no farmer found for this phone';
      return new JsonResponse(req, res).jsonError();
    }
    new JsonResponse(req, res).jsonSuccess({ id: doc._id }, 'Found');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.doesPhoneExist = async function (req, res) {
  let farmer = new Farmer();
  let exists = await farmer.doesPhoneExist(req.body.phone);
  new JsonResponse(req, res).jsonSuccess(exists, new Messages().SUCCESSFULLY_RECEIVED);
};

// Upload aadhar and extract fields via external helper
exports.uploadAadhar = async function (req, res) {
  try {
    if (!req.file) {
      res.locals.data = { isValid: false };
      res.locals.message = 'aadhar file is required';
      return new JsonResponse(req, res).jsonError();
    }

    const filePath = req.file.path;
    const { extractAadharFields } = require('../helper/geminiHelper');
    const extracted = await extractAadharFields(filePath);

    // optionally persist aadhar path and extracted fields if phone present in body
    if (req.body.phone) {
      let farmerModel = new Farmer(req.body);
      const existing = await farmerModel.findByPhone(req.body.phone);
      if (existing) {
        // update existing farmer with aadhar path and extracted fields
        await farmerModel.updateById(existing._id, { aadhar: filePath, ...extracted });
      }
    }

    new JsonResponse(req, res).jsonSuccess(extracted, 'Extracted');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

exports.getById = async function (req, res) {
  let farmer = new Farmer();
  let farmerDoc = await farmer.getById(req.params.id);
  new JsonResponse(req, res).jsonSuccess(farmerDoc, new Messages().SUCCESSFULLY_RECEIVED);
};

exports.getByFarmerId = async function (req, res) {
  let farmer = new Farmer();
  let farmerDoc = await farmer.findByFarmerId(req.params.farmer_id);
  new JsonResponse(req, res).jsonSuccess(farmerDoc, new Messages().SUCCESSFULLY_RECEIVED);
};

exports.updateById = async function (req, res) {
  let farmer = new Farmer();
  let farmerDoc = await farmer.updateById(req.params.id, req.body);
  new JsonResponse(req, res).jsonSuccess(farmerDoc, new Messages().SUCCESSFULLY_UPDATED);
};

exports.getAllFarmers = async function (req, res) {
  let farmer = new Farmer();
  let docs = await farmer.getAllFarmers();
  new JsonResponse(req, res).jsonSuccess(docs, new Messages().SUCCESSFULLY_RECEIVED);
};

exports.deleteById = async function (req, res) {
  let farmer = new Farmer();
  await farmer.deleteById(req.params.id);
  new JsonResponse(req, res).jsonSuccess(true, new Messages().SUCCESSFULLY_DELETED);
};
