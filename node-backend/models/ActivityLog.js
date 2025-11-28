const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
  farmer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'farmer', required: true },

  activity_type: {
    type: String,
    enum: [
      'cleaning',
      'feed_check',
      'water_check',
      'visitor_entry',
      'footbath_change',
      'waste_disposal',
      'vaccination',
      'disease_report',
      'temperature_check',
      'general_note'
    ],
    required: true
  },

  value: { type: String, default: '' },

  // AI-generated fields
  impact_score: { type: Number, min: 0, max: 5, required: true },
  weight: { type: Number, min: 1, max: 3, required: true },
  description: { type: String, default: '' },

  confidence: { type: Number, min: 0, max: 1, default: 1.0 },

  timestamp: { type: Date, default: Date.now },

  meta: {
    location: { type: String, default: '' },
    quantity: { type: Number, default: 0 }
  }
});

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
