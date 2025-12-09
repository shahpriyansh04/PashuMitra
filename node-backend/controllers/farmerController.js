const Messages = require('../constants/Message');
const JsonResponse = require('../helper/JsonResponse');
const Farmer = require('../models/Farmer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { sendOTP, verifyOTP } = require('../helper/otpService');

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

/**
 * Register farmer by phone number without Aadhar card requirement
 * Requires: phone, password, species_type, location details (district, state, village, pincode)
 * Optional: name, email, gender, category, annual_income, land_size_acres, poultry/pig details, sensors, etc.
 */
exports.registerByPhone = async function (req, res) {
  try {
    // Password is mandatory for signup
    const rawPassword = req.body.password;
    if (!rawPassword) {
      res.locals.data = { isValid: false };
      res.locals.message = 'password is required for signup';
      return new JsonResponse(req, res).jsonError();
    }

    // Phone number is mandatory
    const phone = req.body.phone;
    if (!phone) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone is required for signup';
      return new JsonResponse(req, res).jsonError();
    }

    // Required species data
    const species_type = req.body.species_type || 'poultry';
    if (!['poultry', 'pig', 'both'].includes(species_type)) {
      res.locals.data = { isValid: false };
      res.locals.message = 'species_type must be poultry, pig, or both';
      return new JsonResponse(req, res).jsonError();
    }

    // Required location data
    const district = req.body.district;
    const state = req.body.state;
    if (!district || !state) {
      res.locals.data = { isValid: false };
      res.locals.message = 'district and state are required for signup';
      return new JsonResponse(req, res).jsonError();
    }

    // Check if phone already exists
    let farmerModel = new Farmer({ personal_details: { phone } });
    const phoneExists = await farmerModel.doesPhoneExist(phone);
    if (phoneExists) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone already exists';
      return new JsonResponse(req, res).jsonError();
    }

    console.log('[REGISTER_BY_PHONE] Registering farmer with phone:', phone);

    // Build farmer data without Aadhar fields
    const farmerData = {
      personal_details: {
        name: req.body.name || '',
        phone: phone,
        email: req.body.email || '',
        gender: req.body.gender || null,
        category: req.body.category || null,
        annual_income: req.body.annual_income || null
      },
      location: {
        land_size_acres: req.body.land_size_acres || 0,
        village: req.body.village || '',
        district: district,
        state: state,
        pincode: req.body.pincode || ''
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
    const mongoose = require('mongoose');
    const FarmerModel = mongoose.model('Farmer');
    const mongooseFarmer = new FarmerModel(farmerData);

    console.log('[REGISTER_BY_PHONE] Saving farmer data...');
    const saved = await mongooseFarmer.save();

    console.log('[REGISTER_BY_PHONE] Farmer registered successfully with ID:', saved._id);

    // Generate JWT token
    const token = jwt.sign({ _id: saved._id, name: saved.personal_details.name }, process.env.JWTSECRET, { expiresIn: tokenLasts });
    
    // Set httpOnly cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: 1000 * 60 * 60 * 24 * 365
    });

    const tokenData = { token, id: saved._id, name: saved.personal_details.name, role: 'farmer' };
    new JsonResponse(req, res).jsonSuccess(tokenData, 'Register success');
  } catch (error) {
    console.log('[REGISTER_BY_PHONE] Full error:', error);
    console.log('[REGISTER_BY_PHONE] Error code:', error.code);
    console.log('[REGISTER_BY_PHONE] Error keyPattern:', error.keyPattern);
    console.log('[REGISTER_BY_PHONE] Error keyValue:', error.keyValue);

    // Handle duplicate key error specifically
    if (error.code === 11000) {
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

/**
 * Send OTP to phone number for OTP-based registration
 * POST /farmer/send-otp
 * Body: { phone: "9876543210" }
 */
exports.sendOtpForRegistration = async function (req, res) {
  try {
    const phone = req.body.phone;

    if (!phone) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone is required';
      return new JsonResponse(req, res).jsonError();
    }

    // Validate phone is 10 digits
    const cleanedPhone = phone.replace(/\D/g, '');
    if (cleanedPhone.length !== 10) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone must be 10 digits';
      return new JsonResponse(req, res).jsonError();
    }

    console.log('[OTP_REGISTRATION] Sending OTP to phone:', phone);

    // Check if phone already exists
    let farmerModel = new Farmer({ personal_details: { phone: cleanedPhone } });
    const phoneExists = await farmerModel.doesPhoneExist(cleanedPhone);
    if (phoneExists) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone already exists';
      return new JsonResponse(req, res).jsonError();
    }

    // Send OTP via Twilio
    const result = await sendOTP(cleanedPhone);

    if (result.success) {
      console.log('[OTP_REGISTRATION] OTP sent successfully to phone:', phone);
      return new JsonResponse(req, res).jsonSuccess({ phone: cleanedPhone }, result.message);
    } else {
      console.log('[OTP_REGISTRATION] Error sending OTP:', result.message);
      res.locals.data = { isValid: false };
      res.locals.message = result.message;
      return new JsonResponse(req, res).jsonError();
    }
  } catch (error) {
    console.error('[OTP_REGISTRATION] Error in sendOtpForRegistration:', error.message);
    res.locals.data = { isValid: false };
    res.locals.message = error.message || 'Error sending OTP';
    new JsonResponse(req, res).jsonError();
  }
};

/**
 * Verify OTP and register farmer
 * POST /farmer/verify-otp-and-register
 * Body: { 
 *   phone: "9876543210", 
 *   otp: "123456",
 *   password: "securePassword123",
 *   name: "Farmer Name",
 *   species_type: "poultry",
 *   state: "Madhya Pradesh",
 *   district: "Indore",
 *   village: "Village Name",
 *   pincode: "452001",
 *   ... other optional fields
 * }
 */
exports.verifyOtpAndRegister = async function (req, res) {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone and otp are required';
      return new JsonResponse(req, res).jsonError();
    }

    // Validate phone is 10 digits
    const cleanedPhone = phone.replace(/\D/g, '');
    if (cleanedPhone.length !== 10) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone must be 10 digits';
      return new JsonResponse(req, res).jsonError();
    }

    console.log('[OTP_REGISTRATION] Verifying OTP for phone:', cleanedPhone);

    // Verify OTP
    const verifyResult = await verifyOTP(cleanedPhone, otp);
    if (!verifyResult.success) {
      res.locals.data = { isValid: false };
      res.locals.message = verifyResult.message;
      return new JsonResponse(req, res).jsonError();
    }

    console.log('[OTP_REGISTRATION] OTP verified successfully. Proceeding with registration for phone:', cleanedPhone);

    // OTP verified! Now proceed with registration
    // Use the registerByPhone logic here with cleaned phone
    const password = req.body.password;
    if (!password) {
      res.locals.data = { isValid: false };
      res.locals.message = 'password is required for signup';
      return new JsonResponse(req, res).jsonError();
    }

    const species_type = req.body.species_type || 'poultry';
    if (!['poultry', 'pig', 'both'].includes(species_type)) {
      res.locals.data = { isValid: false };
      res.locals.message = 'species_type must be poultry, pig, or both';
      return new JsonResponse(req, res).jsonError();
    }

    const district = req.body.district;
    const state = req.body.state;
    if (!district || !state) {
      res.locals.data = { isValid: false };
      res.locals.message = 'district and state are required for signup';
      return new JsonResponse(req, res).jsonError();
    }

    // Check if phone already exists (double check)
    let farmerModel = new Farmer({ personal_details: { phone: cleanedPhone } });
    const phoneExists = await farmerModel.doesPhoneExist(cleanedPhone);
    if (phoneExists) {
      res.locals.data = { isValid: false };
      res.locals.message = 'phone already exists';
      return new JsonResponse(req, res).jsonError();
    }

    // Build farmer data
    const farmerData = {
      personal_details: {
        name: req.body.name || '',
        phone: cleanedPhone,
        email: req.body.email || '',
        gender: req.body.gender || null,
        category: req.body.category || null,
        annual_income: req.body.annual_income || null
      },
      location: {
        land_size_acres: req.body.land_size_acres || 0,
        village: req.body.village || '',
        district: district,
        state: state,
        pincode: req.body.pincode || ''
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
      password: password,
      role: 'farmer'
    };

    // Save to database
    const mongoose = require('mongoose');
    const FarmerModel = mongoose.model('Farmer');
    const mongooseFarmer = new FarmerModel(farmerData);

    console.log('[OTP_REGISTRATION] Saving farmer data...');
    const saved = await mongooseFarmer.save();

    console.log('[OTP_REGISTRATION] Farmer registered successfully via OTP with ID:', saved._id);

    // Return success message - ask user to login
    return new JsonResponse(req, res).jsonSuccess(
      { id: saved._id, phone: cleanedPhone },
      'Registration successful! Please login with your phone number and password.'
    );
  } catch (error) {
    console.error('[OTP_REGISTRATION] Error in verifyOtpAndRegister:', error.message);
    
    // Handle duplicate key error
    if (error.code === 11000) {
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
