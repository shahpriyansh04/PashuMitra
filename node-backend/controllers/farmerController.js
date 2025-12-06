const Messages = require('../constants/Message');
const JsonResponse = require('../helper/JsonResponse');
const Farmer = require('../models/Farmer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const tokenLasts = '365d';

exports.apiRegister = async function (req, res) {
  try {
    // Expect uploaded aadhar file (from upload.any)
    // With upload.any(), files are in req.files array
    const aadharFile = req.files && req.files.find(f => f.fieldname === 'aadhar');
    if (!aadharFile) {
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

    // Required species data
    const species_type = req.body.species_type || 'poultry';
    if (!['poultry', 'pig', 'both'].includes(species_type)) {
      res.locals.data = { isValid: false };
      res.locals.message = 'species_type must be poultry, pig, or both';
      return new JsonResponse(req, res).jsonError();
    }

    const filePath = aadharFile.path;
    const { extractAadharFields } = require('../helper/geminiHelper');
    // extract fields from aadhar using external helper
    const extracted = await extractAadharFields(filePath);

    // Debug: Log extracted data
    console.log('Extracted Aadhaar data:', {
      name: extracted.name,
      aadhaar_number: extracted.aadhaar_number,
      phone: extracted.phone,
      district: extracted.district,
      state: extracted.state,
      pincode: extracted.pincode
    });

    // Validate that name, phone, district, state were extracted from Aadhaar
    if (!extracted.name || !extracted.phone || !extracted.district || !extracted.state) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Could not extract required fields from Aadhaar. Please ensure the image is clear.';
      return new JsonResponse(req, res).jsonError();
    }

    // check uniqueness on personal_details.phone (from extracted data)
    let farmerModel = new Farmer({ personal_details: { phone: extracted.phone } });
    const phoneExists = await farmerModel.doesPhoneExist(extracted.phone);
    if (phoneExists) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone already exists';
      return new JsonResponse(req, res).jsonError();
    }

   
    // Build farmer data with new nested schema structure
    // Using ONLY extracted Aadhaar data for name, phone, district, state, pincode
    // NOTE: password will be hashed by pre-save hook in Farmer model
    const farmerData = {
      personal_details: {
        name: extracted.name,
        phone: extracted.phone,
        email: req.body.email || '',
        gender: req.body.gender || null,
        category: req.body.category || null,
        annual_income: req.body.annual_income || null
      },
      aadhar_fields: {
        aadhaar_number: extracted.aadhaar_number || '',
        aadhar_name: extracted.name || '',
        aadhar_phone: extracted.phone || '',
        aadhar_district: extracted.district || '',
        aadhar_state: extracted.state || '',
        aadhar_pincode: extracted.pincode || ''
      },
      location: {
        land_size_acres: req.body.land_size_acres || 0,
        village: req.body.village || '',
        district: extracted.district,
        state: extracted.state,
        pincode: extracted.pincode || ''
      },
      species: {
        species_type: species_type,
        poultry_details: {
          production_type: req.body.poultry_production_type || null,
          flock_size: req.body.poultry_flock_size || null,
          housing_type: req.body.poultry_housing_type || null,
          batching_system: req.body.poultry_batching_system || null
        },
        pig_details: {
          production_type: req.body.pig_production_type || null,
          herd_size: req.body.pig_herd_size || null,
          housing_type: req.body.pig_housing_type || null
        }
      },
      monitoring: {
        sensors: Array.isArray(req.body.sensors) ? req.body.sensors : [],
        monitoring_equipment: Array.isArray(req.body.monitoring_equipment) ? req.body.monitoring_equipment : []
      },
      financial_profile: {
        has_loan: req.body.has_loan === 'true' || req.body.has_loan === true || false,
        has_insurance: req.body.has_insurance === 'true' || req.body.has_insurance === true || false,
        loan_type: req.body.loan_type || null,
        insurance_type: req.body.insurance_type || null
      },
      password: rawPassword,
      role: 'farmer'
    };

    // Save to database using Mongoose model
    // Create a new Farmer instance using Farmer class
    let newFarmer = new Farmer();
    Object.assign(newFarmer, farmerData);
    
    // Debug: Log what we're about to save
    console.log('Extracted phone:', extracted.phone);
    console.log('Extracted aadhaar_number:', extracted.aadhaar_number);
    console.log('FarmerData personal_details.phone:', farmerData.personal_details.phone);
    console.log('FarmerData aadhar_fields.aadhaar_number:', farmerData.aadhar_fields.aadhaar_number);
    
    // Call the save method from FarmerModel directly
    // Get the underlying Mongoose model
    const mongoose = require('mongoose');
    const FarmerModel = mongoose.model('Farmer');
    const mongooseFarmer = new FarmerModel(farmerData);
    
    // Debug: Log the document before saving
    console.log('Document to save - aadhar_fields:', JSON.stringify(mongooseFarmer.toObject().aadhar_fields, null, 2));
    
    const saved = await mongooseFarmer.save();

    const token = jwt.sign({ _id: saved._id, name: saved.personal_details.name }, process.env.JWTSECRET, { expiresIn: tokenLasts });
    // set httpOnly cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: 1000 * 60 * 60 * 24 * 365
    });
    const tokenData = { token, id: saved._id, name: saved.personal_details.name, role: 'farmer' };
    new JsonResponse(req, res).jsonSuccess(tokenData, 'Register success');
  } catch (error) {
    console.log('Full error:', error);
    console.log('Error code:', error.code);
    console.log('Error keyPattern:', error.keyPattern);
    console.log('Error keyValue:', error.keyValue);
    
    // Handle duplicate key error specifically
    if (error.code === 11000) {
      // Check if it's the phone field causing the issue
      if (error.keyPattern && error.keyPattern.phone) {
        res.locals.data = { isValid: false };
        res.locals.message = 'A farmer with this phone number already exists, or there is a database index conflict. Please contact support.';
        return new JsonResponse(req, res).jsonError();
      }
      // Check if it's personal_details.phone
      if (error.keyPattern && error.keyPattern['personal_details.phone']) {
        res.locals.data = { isValid: false };
        res.locals.message = 'A farmer with this phone number already exists.';
        return new JsonResponse(req, res).jsonError();
      }
    }
    
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};

// simple login by phone
exports.apiLogin = async function (req, res) {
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
    const passwordMatch = await bcrypt.compare(password, farmerDoc.password || '');
    
    if (!passwordMatch) {
      res.locals.data = { isValid: false, loginFailed: true };
      res.locals.message = new Messages().INVALID_CREDENTIALS;
      return new JsonResponse(req, res).jsonError();
    }
    const token = jwt.sign({ _id: farmerDoc._id, name: farmerDoc.personal_details.name }, process.env.JWTSECRET, { expiresIn: tokenLasts });
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: 1000 * 60 * 60 * 24 * 365
    });
    const data = { token, id: farmerDoc._id, name: farmerDoc.personal_details.name, role: 'farmer' };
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

    // optionally persist aadhar fields and extracted data if phone present in body
    if (req.body.phone) {
      let farmerModel = new Farmer();
      const existing = await farmerModel.findByPhone(req.body.phone);
      if (existing) {
        // update existing farmer with aadhar_fields
        const updateData = {
          aadhar_fields: {
            aadhar_name: extracted.name || '',
            aadhar_phone: extracted.phone || req.body.phone,
            aadhaar_number: extracted.aadhaar_number || '',
            aadhar_district: extracted.district || '',
            aadhar_state: extracted.state || '',
            aadhar_pincode: extracted.pincode || ''
          }
        };
        await farmerModel.updateById(existing._id, updateData);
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
  if (!farmerDoc) {
    res.locals.data = { isValid: false };
    res.locals.message = 'Farmer not found';
    return new JsonResponse(req, res).jsonError();
  }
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

/**
 * Get farmer details by phone number (No authentication required)
 */
exports.getFarmerByPhone = async function (req, res) {
  try {
    const { phone } = req.params;

    // Validate phone number is provided
    if (!phone) {
      res.locals.data = { isValid: false };
      res.locals.message = 'Phone number is required';
      return new JsonResponse(req, res).jsonError();
    }

    // Find farmer by phone using the static method
    const farmer = await Farmer.findByPhone(phone);

    if (!farmer) {
      res.locals.data = { isValid: false };
      res.locals.message = `No farmer found with phone number ${phone}`;
      return new JsonResponse(req, res).jsonError();
    }

    const response = {
      _id: farmer._id,
      personal_details: farmer.personal_details,
      location: farmer.location,
      species: farmer.species,
      monitoring: farmer.monitoring,
      financial_profile: farmer.financial_profile
    };

    new JsonResponse(req, res).jsonSuccess(response, 'Farmer details retrieved successfully');
  } catch (error) {
    res.locals.data = { isValid: false };
    res.locals.message = error.message || error;
    new JsonResponse(req, res).jsonError();
  }
};
