const mongoose = require('mongoose');

const ComplianceAnalysisSchema = new mongoose.Schema({
  farmer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'farmer', required: true, unique: true },

  // Overall compliance metrics
  overall_score: { type: Number, min: 0, max: 100, default: 0 },
  grade: { type: String, enum: ['A+', 'A', 'B+', 'B', 'C', 'D', 'F'], default: 'F' },

  // Last calculation timestamp
  calculated_at: { type: Date, default: Date.now },
  cached_for_days: { type: Number, default: 7 }, // Regenerate weekly

  // Achievement data (grouped by activity type)
  achievements: {
    access_control: { count: Number, days_active: [String], last_activity: Date },
    health_management: { count: Number, days_active: [String], last_activity: Date },
    sanitation: { count: Number, days_active: [String], last_activity: Date },
    feed_management: { count: Number, days_active: [String], last_activity: Date },
    bio_security: { count: Number, days_active: [String], last_activity: Date }
  },

  // Areas requiring attention (grouped by severity)
  areas_requiring_attention: [
    {
      activity_type: String,
      severity: { type: String, enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] },
      description: String,
      count: Number,
      examples: [String], // Last 3 incidents
      recommendation: String
    }
  ],

  // Key achievements
  key_achievements: [
    {
      activity_type: String,
      streak_days: Number,
      consistency_percentage: Number,
      description: String
    }
  ],

  // Risk incidents (high severity)
  risk_incidents: [
    {
      incident_type: String, // disease_report, mortality, etc.
      count: Number,
      last_incident: Date,
      description: String
    }
  ],

  // AI-generated recommendations
  recommendations: [
    {
      priority: { type: String, enum: ['URGENT', 'HIGH', 'MEDIUM', 'LOW'] },
      title: String,
      description: String,
      action_items: [String],
      estimated_impact: String // e.g., "Reduce mortality by 20%"
    }
  ],

  // Compliance rate metadata
  total_activities: Number,
  compliance_rate: Number, // percentage

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ComplianceAnalysis', ComplianceAnalysisSchema);
