const mongoose = require('mongoose');

const AdjustmentSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  warehouse: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Warehouse',
    required: true
  },
  quantityChange: {
    type: Number,
    required: true
  },
  reason: {
    type: String,
    required: true,
    enum: {
      values: ['damaged', 'lost', 'expired', 'returned', 'manual_correction', 'theft', 'other'],
      message: 'Invalid adjustment reason'
    }
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  adjustedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  previousQuantity: {
    type: Number,
    required: true
  },
  newQuantity: {
    type: Number,
    required: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
AdjustmentSchema.index({ product: 1, createdAt: -1 });
AdjustmentSchema.index({ warehouse: 1, createdAt: -1 });
AdjustmentSchema.index({ reason: 1 });
AdjustmentSchema.index({ adjustedBy: 1 });

module.exports = mongoose.model('Adjustment', AdjustmentSchema);
