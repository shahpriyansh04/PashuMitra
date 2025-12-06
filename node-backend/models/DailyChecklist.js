const mongoose = require('mongoose');

const DailyChecklistSchema = new mongoose.Schema({
  farmer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Farmer',
    required: true
  },

  // Date in YYYY-MM-DD format (server timezone)
  date: {
    type: String,
    required: true
  },

  // Required activities based on animal type
  // For poultry: all 5
  // For pig: only 4 (no egg_production)
  activities: {
    mortality: {
      completed: { type: Boolean, default: false },
      activity_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ActivityLog', default: null },
      completed_at: { type: Date, default: null }
    },
    morbidity: {
      completed: { type: Boolean, default: false },
      activity_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ActivityLog', default: null },
      completed_at: { type: Date, default: null }
    },
    footbath_disinfection: {
      completed: { type: Boolean, default: false },
      activity_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ActivityLog', default: null },
      completed_at: { type: Date, default: null }
    },
    feed_check: {
      completed: { type: Boolean, default: false },
      activity_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ActivityLog', default: null },
      completed_at: { type: Date, default: null }
    },
    egg_production: {
      completed: { type: Boolean, default: false },
      activity_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ActivityLog', default: null },
      completed_at: { type: Date, default: null },
      note: { type: String, default: 'N/A for pig farmers' }
    }
  },

  // Metadata
  animal_type: { type: String, enum: ['pig', 'poultry', 'both'], default: 'poultry' },
  total_required: { type: Number, default: 5 }, // 5 for poultry, 4 for pig
  total_completed: { type: Number, default: 0 },
  completion_percentage: { type: Number, default: 0, min: 0, max: 100 },
  checklist_completed: { type: Boolean, default: false },

  // Timestamps
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  completed_at: { type: Date, default: null }
}, { collection: 'daily_checklist' });

// Compound index for fast lookups
DailyChecklistSchema.index({ farmer_id: 1, date: 1 }, { unique: true });
DailyChecklistSchema.index({ farmer_id: 1, checklist_completed: 1 });

module.exports = mongoose.model('DailyChecklist', DailyChecklistSchema);
