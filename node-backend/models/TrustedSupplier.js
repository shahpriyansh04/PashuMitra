const mongoose = require('mongoose');

const TrustedSupplierSchema = new mongoose.Schema({
  farmer_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'farmer', 
    required: true 
  },

  type: {
    type: String,
    enum: ['food', 'tool'],
    required: true
  },

  source_of_purchase: {
    type: String,
    required: true
  },

  first_purchase_date: {
    type: Date,
    default: Date.now
  },

  added_to_trusted: {
    type: Date,
    default: Date.now
  },

  status: {
    type: String,
    enum: ['active', 'blocked'],
    default: 'active'
  },

  notes: {
    type: String,
    default: ''
  },

  created_at: {
    type: Date,
    default: Date.now
  },

  updated_at: {
    type: Date,
    default: Date.now
  }
});

// Compound unique index on farmer_id, type, and source_of_purchase
TrustedSupplierSchema.index({ farmer_id: 1, type: 1, source_of_purchase: 1 }, { unique: true });

module.exports = mongoose.model('TrustedSupplier', TrustedSupplierSchema);
