const { ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const farmersCollection = require('../db').db().collection('farmer');

let Farmer = function (data) {
  this.data = data;
  this.errors = [];
};

Farmer.prototype.cleanUp = function () {
  this.data = {
    name: this.data.name || '',
    // password will be provided/hashed in controller; keep field to store hashed password
    password: this.data.password || '',
    phone: this.data.phone,
  district: this.data.district,
  state: this.data.state,
  aadhar: this.data.aadhar || '',
  pincode: this.data.pincode || '',
    farm_profile: {
      farm_type: this.data.farm_profile?.farm_type,
      animal_count: this.data.farm_profile?.animal_count,
      farm_size_acres: this.data.farm_profile?.farm_size_acres || 0,
      land_type: this.data.farm_profile?.land_type || 'owned',
      primary_income: this.data.farm_profile?.primary_income || '',
      goal: this.data.farm_profile?.goal || ''
    },
    infrastructure: {
      has_shed: this.data.infrastructure?.has_shed || false,
      shed_type: this.data.infrastructure?.shed_type || '',
      has_water_connection: this.data.infrastructure?.has_water_connection || false,
      water_source: this.data.infrastructure?.water_source || '',
      has_electricity: this.data.infrastructure?.has_electricity || false,
      has_solar: this.data.infrastructure?.has_solar || false,
      has_cctv: this.data.infrastructure?.has_cctv || false,
      has_iot_sensors: this.data.infrastructure?.has_iot_sensors || false,
      waste_management: this.data.infrastructure?.waste_management || ''
    },
    biosecurity: {
      footbath: this.data.biosecurity?.footbath || false,
      visitor_control: this.data.biosecurity?.visitor_control || false,
      cleaning_frequency: this.data.biosecurity?.cleaning_frequency || '',
      distance_from_main_road: this.data.biosecurity?.distance_from_main_road || '',
      distance_from_nearest_farm: this.data.biosecurity?.distance_from_nearest_farm || ''
    },
    financial_profile: {
      annual_income: this.data.financial_profile?.annual_income || 0,
      has_loan: this.data.financial_profile?.has_loan || false,
      has_insurance: this.data.financial_profile?.has_insurance || false
    },
    health_status: {
      recent_disease_outbreak: this.data.health_status?.recent_disease_outbreak || false,
      vaccinations_up_to_date: this.data.health_status?.vaccinations_up_to_date || false
    },
    preferences: {
      preferred_language: this.data.preferences?.preferred_language || 'marathi',
      experience_level: this.data.preferences?.experience_level || 'beginner',
      region_type: this.data.preferences?.region_type || 'rural'
    },
    role: 'farmer',
    createdAt: new Date()
  };
};

// find farmer by phone
Farmer.prototype.findByPhone = async function (phone) {
  return await farmersCollection.findOne({ phone });
};

Farmer.prototype.doesPhoneExist = async function (phone) {
  const doc = await farmersCollection.findOne({ phone });
  return !!doc;
};

Farmer.prototype.getById = async function (id) {
  return await farmersCollection.findOne({ _id: new ObjectId(id) });
};

Farmer.prototype.updateById = async function (id, data) {
  const update = {
    $set: {
      ...data,
      updatedAt: new Date()
    }
  };
  const result = await farmersCollection.findOneAndUpdate({ _id: new ObjectId(id) }, update, { returnDocument: 'after' });
  return result;
};

Farmer.prototype.getAllFarmers = async function () {
  return await farmersCollection.find({}).toArray();
};

Farmer.prototype.deleteById = async function (id) {
  await farmersCollection.deleteOne({ _id: new ObjectId(id) });
  return true;
};

module.exports = Farmer;
