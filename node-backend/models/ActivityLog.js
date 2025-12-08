const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
  farmer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'farmer', required: true },

  activity_type: {
    type: String,
    enum: [
      'visitor_entry',
      'vehicle_entry',
      'vaccination',
      'mortality',
      'footbath_disinfection',
      'shed_disinfection',
      'water_disinfection',
      'waste_disposal',
      'disease_report',
      'morbidity',
      'egg_production',
      'feed_check',
      'general_note',
      'inventory_log'
    ],
    required: true
  },

  value: { type: String, default: '' },

  // AI-generated fields
  impact_score: { type: Number, min: 0, max: 5, required: true },
  weight: { type: Number, min: 1, max: 3, required: true },
  description: { type: String, default: '' },

  confidence: { type: Number, min: 0, max: 1, default: 1.0 },

  entryDate: { type: Date, default: Date.now },
  entryTime: { type: String, default: '' },
  exitDate: { type: Date, default: null },
  exitTime: { type: String, default: '' },
  activity_json: { type: mongoose.Schema.Types.Mixed, default: {} },

  meta: {
    location: { type: String, default: '' },
    quantity: { type: Number, default: 0 }
  }
});

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
