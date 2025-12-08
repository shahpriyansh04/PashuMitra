const mongoose = require('mongoose');

const SavedAnalysisSchema = new mongoose.Schema(
  {
    farmer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farmer',
      required: true,
      index: true
    },
    overall_score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    grade: {
      type: String,
      enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F'],
      default: 'F'
    },
    achievements: {
      access_control: [{
        count: Number,
        days_active: [String],
        last_activity: Date
      }],
      health_management: [{
        count: Number,
        days_active: [String],
        last_activity: Date
      }],
      sanitation: [{
        count: Number,
        days_active: [String],
        last_activity: Date
      }],
      feed_management: [{
        count: Number,
        days_active: [String],
        last_activity: Date
      }],
      bio_security: [{
        count: Number,
        days_active: [String],
        last_activity: Date
      }]
    },
    areas_requiring_attention: [
      {
        category: String,
        issue: String,
        impact_score: Number,
        severity: {
          type: String,
          enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
        }
      }
    ],
    key_achievements: [
      {
        title: String,
        description: String,
        category: String
      }
    ],
    risk_incidents: [
      {
        date: Date,
        incident_type: String,
        severity: String,
        description: String
      }
    ],
    recommendations: [
      {
        priority: {
          type: String,
          enum: ['URGENT', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
        },
        title: String,
        action_items: [String],
        estimated_impact: String,
        timeline: String
      }
    ],
    compliance_analysis_data: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    created_at: {
      type: Number,
      default: () => Date.now()
    },
    updated_at: {
      type: Number,
      default: () => Date.now()
    }
  },
  {
    timestamps: false
  }
);

// Index to get the latest analysis for a farmer quickly
SavedAnalysisSchema.index({ farmer_id: 1, created_at: -1 });

module.exports = mongoose.model('SavedAnalysis', SavedAnalysisSchema);
