const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/* ----------------------------- 1️⃣ Personal Details ----------------------------- */
const PersonalDetailsSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  email: { type: String },
  gender: { type: String, enum: ['male', 'female', 'other', null], default: null },
  category: { type: String, enum: ['SC', 'ST', 'OBC', 'General', 'Other', null], default: null },
  annual_income: { type: Number, default: null }
}, { _id: false });

/* ----------------------------- 2️⃣ Aadhaar Fields (Raw OCR block) ----------------------------- */
const AadhaarFieldsSchema = new mongoose.Schema({
  aadhaar_number: { type: String },
  aadhar_name: { type: String },
  aadhar_phone: { type: String },
  aadhar_district: { type: String },
  aadhar_state: { type: String },
  aadhar_pincode: { type: String }
}, { _id: false });

/* ----------------------------- 3️⃣ Location ----------------------------- */
const LocationSchema = new mongoose.Schema({
  land_size_acres: { type: Number, default: 0 },
  village: { type: String },
  district: { type: String },
  state: { type: String },
  pincode: { type: String },
  // Boundary drawn on the farm map: [lat, lng] points, and its area in hectares
  farm_boundary: { type: [[Number]], default: [] },
  calculated_area: { type: Number, default: 0 }
}, { _id: false });

/* ----------------------------- 4️⃣ Species & Production ----------------------------- */
const SpeciesSchema = new mongoose.Schema({
  species_type: { type: String, enum: ['poultry', 'pig', 'both'], required: true },

  poultry_details: {
    production_type: { type: String, enum: ['broilers', 'layers', 'breeders', 'desi', 'backyard', null], default: null },
    flock_size: { type: Number, default: null },
    housing_type: { type: String, enum: ['open', 'closed', null], default: null },
    batching_system: { type: String, enum: ['all-in-all-out', 'continuous', 'multi-age', null], default: null }
  },

  pig_details: {
    production_type: { type: String, enum: ['breeding', 'fattening', 'farrow-to-finish', 'farrow_to_finish', 'backyard', null], default: null },
    herd_size: { type: Number, default: null },
    housing_type: { type: String, enum: ['open', 'closed', 'indoor', 'outdoor', 'mixed', 'traditional', null], default: null }
  }
}, { _id: false });

/* ----------------------------- 5️⃣ Sensors & Monitoring (Enums Added) ----------------------------- */
const MonitoringSchema = new mongoose.Schema({
  sensors: [{
    type: String,
    enum: [
      'temperature',
      'humidity',
      'ammonia',
      'co2',
      'water_level',
      'feed_level',
      'motion',
      'activity',
      'body_weight',
      'body_temperature',
      'cough_detection'
    ]
  }],
  monitoring_equipment: [{
    type: String,
    enum: [
      'cctv_basic',
      'cctv_ai',
      'microphone_ai',
      'smart_door',
      'rfid_gate',
      'smoke_detector',
      'gas_leak_detector',
      // names used by the web sign-up form
      'temperature_sensor',
      'humidity_sensor',
      'ultrasonic_sensor',
      'cctv',
      'microphones'
    ]
  }]
}, { _id: false });

/* ----------------------------- 6️⃣ Financial Profile ----------------------------- */
const FinancialProfileSchema = new mongoose.Schema({
  has_loan: { type: Boolean, default: false },
  has_insurance: { type: Boolean, default: false },
  loan_type: { type: String, default: null },
  insurance_type: { type: String, default: null }
}, { _id: false });


/* ----------------------------- Main Farmer Schema ----------------------------- */
const FarmerSchema = new mongoose.Schema({
  personal_details: { type: PersonalDetailsSchema, required: true },
  aadhar_fields: { type: AadhaarFieldsSchema, default: {} },
  location: { type: LocationSchema, required: true },
  species: { type: SpeciesSchema, required: true },
  monitoring: { type: MonitoringSchema, default: {} },
  financial_profile: { type: FinancialProfileSchema, default: {} },
  // Result of the biosecurity questionnaire in the sign-up form
  biosecurity: {
    score: { type: Number, default: null },
    compliance_level: { type: String, default: null }
  },
  password: { type: String, required: true },

  role: { type: String, default: 'farmer' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date }
}, { collection: 'farmer' });

/* ----------------------------- Password Hash ----------------------------- */
FarmerSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  } catch (err) {
    return next(err);
  }
});

// Instance method to compare password
FarmerSchema.methods.comparePassword = async function (candidate) {
  if (!this.password) return false;
  return bcrypt.compare(candidate, this.password);
};

const FarmerModel = mongoose.models.Farmer || mongoose.model('Farmer', FarmerSchema);

// Compatibility wrapper to preserve previous API
class Farmer {
  constructor(data) {
    this.data = data || {};
    this.errors = [];
  }

  // mimic previous cleanUp behavior — build a normalized object
  cleanUp() {
    this.data = {
      personal_details: {
        name: this.data.personal_details?.name || this.data.name || '',
        phone: this.data.personal_details?.phone || this.data.phone || '',
        email: this.data.personal_details?.email || this.data.email || '',
        gender: this.data.personal_details?.gender || null,
        category: this.data.personal_details?.category || null,
        annual_income: this.data.personal_details?.annual_income || this.data.annual_income || null
      },
      aadhar_fields: {
        name: this.data.aadhar_fields?.name || '',
        phone: this.data.aadhar_fields?.phone || '',
        aadhar_number: this.data.aadhar_fields?.aadhar_number || '',
        district: this.data.aadhar_fields?.district || '',
        state: this.data.aadhar_fields?.state || '',
        pincode: this.data.aadhar_fields?.pincode || ''
      },
      location: {
        land_size_acres: this.data.location?.land_size_acres || this.data.farm_profile?.farm_size_acres || 0,
        village: this.data.location?.village || '',
        district: this.data.location?.district || this.data.district || '',
        state: this.data.location?.state || this.data.state || '',
        pincode: this.data.location?.pincode || this.data.pincode || ''
      },
      species: {
        species_type: this.data.species?.species_type || 'poultry',
        poultry_details: {
          production_type: this.data.species?.poultry_details?.production_type || null,
          flock_size: this.data.species?.poultry_details?.flock_size || null,
          housing_type: this.data.species?.poultry_details?.housing_type || null,
          batching_system: this.data.species?.poultry_details?.batching_system || null
        },
        pig_details: {
          herd_size: this.data.species?.pig_details?.herd_size || null,
          housing_type: this.data.species?.pig_details?.housing_type || null,
          batching_system: this.data.species?.pig_details?.batching_system || null
        }
      },
      monitoring: {
        sensors: this.data.monitoring?.sensors || [],
        monitoring_equipment: this.data.monitoring?.monitoring_equipment || []
      },
      financial: {
        has_loan: this.data.financial?.has_loan || false,
        has_insurance: this.data.financial?.has_insurance || false,
        loan_type: this.data.financial?.loan_type || null,
        insurance_type: this.data.financial?.insurance_type || null
      },
      password: this.data.password || '',
      role: this.data.role || 'farmer'
    };
  }

  // find farmer by phone - search in personal_details.phone
  async findByPhone(phone) {
    return FarmerModel.findOne({ 'personal_details.phone': phone }).lean();
  }

  async doesPhoneExist(phone) {
    const doc = await FarmerModel.findOne({ 'personal_details.phone': phone }).lean();
    return !!doc;
  }

  async getById(id) {
    if (!id) return null;
    try {
      // never return the password hash or identity-card data
      return await FarmerModel.findById(id).select('-password -aadhar_fields').lean();
    } catch (err) {
      return null;
    }
  }

  async updateById(id, data) {
    const update = { ...data, updatedAt: new Date() };
    const result = await FarmerModel.findByIdAndUpdate(id, update, { new: true }).select('-password -aadhar_fields').lean();
    return result;
  }

  async getAllFarmers() {
    return FarmerModel.find({}).select('-password -aadhar_fields').lean();
  }

  async deleteById(id) {
    await FarmerModel.findByIdAndDelete(id);
    return true;
  }

  // helper to create/save a new farmer (used in controllers)
  async create() {
    const instance = new FarmerModel(this.data);
    const saved = await instance.save();
    return saved.toObject();
  }

  // Static compatibility helpers so callers can use Farmer.findByPhone(...) directly
  static async findByPhone(phone) {
    return FarmerModel.findOne({ 'personal_details.phone': phone }).lean();
  }

  static async doesPhoneExist(phone) {
    const doc = await FarmerModel.findOne({ 'personal_details.phone': phone }).lean();
    return !!doc;
  }
}

module.exports = Farmer;
