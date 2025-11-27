const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const FarmProfileSchema = new mongoose.Schema({
  farm_type: { type: String },
  animal_count: { type: Number },
  farm_size_acres: { type: Number, default: 0 },
  land_type: { type: String, default: 'owned' },
  primary_income: { type: String },
  goal: { type: String }
}, { _id: false });

const InfrastructureSchema = new mongoose.Schema({
  has_shed: { type: Boolean, default: false },
  shed_type: { type: String },
  has_water_connection: { type: Boolean, default: false },
  water_source: { type: String },
  has_electricity: { type: Boolean, default: false },
  has_solar: { type: Boolean, default: false },
  has_cctv: { type: Boolean, default: false },
  has_iot_sensors: { type: Boolean, default: false },
  waste_management: { type: String }
}, { _id: false });

const BiosecuritySchema = new mongoose.Schema({
  footbath: { type: Boolean, default: false },
  visitor_control: { type: Boolean, default: false },
  cleaning_frequency: { type: String },
  distance_from_main_road: { type: String },
  distance_from_nearest_farm: { type: String }
}, { _id: false });

const FinancialProfileSchema = new mongoose.Schema({
  annual_income: { type: Number, default: 0 },
  has_loan: { type: Boolean, default: false },
  has_insurance: { type: Boolean, default: false }
}, { _id: false });

const HealthStatusSchema = new mongoose.Schema({
  recent_disease_outbreak: { type: Boolean, default: false },
  vaccinations_up_to_date: { type: Boolean, default: false }
}, { _id: false });

const PreferencesSchema = new mongoose.Schema({
  preferred_language: { type: String, default: 'marathi' },
  experience_level: { type: String, default: 'beginner' },
  region_type: { type: String, default: 'rural' }
}, { _id: false });

const FarmerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  password: { type: String },
  phone: { type: String, required: true, unique: true, index: true },
  district: { type: String },
  state: { type: String },
  aadhar: { type: String },
  pincode: { type: String },
  farm_profile: { type: FarmProfileSchema, default: {} },
  infrastructure: { type: InfrastructureSchema, default: {} },
  biosecurity: { type: BiosecuritySchema, default: {} },
  financial_profile: { type: FinancialProfileSchema, default: {} },
  health_status: { type: HealthStatusSchema, default: {} },
  preferences: { type: PreferencesSchema, default: {} },
  role: { type: String, default: 'farmer' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date }
}, { collection: 'farmer' });

// Pre-save hook to hash password if modified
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
      name: this.data.name || '',
      password: this.data.password || '',
      phone: this.data.phone,
      district: this.data.district,
      state: this.data.state,
      aadhar: this.data.aadhar || '',
      pincode: this.data.pincode || '',
      farm_profile: this.data.farm_profile || {},
      infrastructure: this.data.infrastructure || {},
      biosecurity: this.data.biosecurity || {},
      financial_profile: this.data.financial_profile || {},
      health_status: this.data.health_status || {},
      preferences: this.data.preferences || {},
      role: this.data.role || 'farmer'
    };
  }

  // find farmer by phone
  async findByPhone(phone) {
    return FarmerModel.findOne({ phone }).lean();
  }

  async doesPhoneExist(phone) {
    const doc = await FarmerModel.findOne({ phone }).lean();
    return !!doc;
  }

  async getById(id) {
    if (!id) return null;
    try {
      return FarmerModel.findById(id).lean();
    } catch (err) {
      return null;
    }
  }

  async updateById(id, data) {
    const update = { ...data, updatedAt: new Date() };
    const result = await FarmerModel.findByIdAndUpdate(id, update, { new: true }).lean();
    return result;
  }

  async getAllFarmers() {
    return FarmerModel.find({}).lean();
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
    return FarmerModel.findOne({ phone }).lean();
  }

  static async doesPhoneExist(phone) {
    const doc = await FarmerModel.findOne({ phone }).lean();
    return !!doc;
  }
}

module.exports = Farmer;
