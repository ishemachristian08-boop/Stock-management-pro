const mongoose = require('mongoose');

const StockInSchema = new mongoose.Schema({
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
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  unitPrice: {
    type: Number,
    required: true,
    min: [0, 'Unit price cannot be negative']
  },
  totalPrice: {
    type: Number
  },
  date: {
    type: Date,
    default: Date.now
  },
  supplier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier'
  },
  referenceNumber: {
    type: String,
    unique: true
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Pre-save hook to calculate total price and generate reference
StockInSchema.pre('save', function(next) {
  this.totalPrice = this.quantity * this.unitPrice;
  
  if (!this.referenceNumber) {
    this.referenceNumber = `SI-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }
  
  next();
});

// Indexes
StockInSchema.index({ product: 1, date: -1 });
StockInSchema.index({ warehouse: 1, date: -1 });
StockInSchema.index({ supplier: 1 });
StockInSchema.index({ createdBy: 1 });
StockInSchema.index({ date: -1 });
StockInSchema.index({ referenceNumber: 1 });

module.exports = mongoose.model('StockIn', StockInSchema);
