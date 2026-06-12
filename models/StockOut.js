const mongoose = require('mongoose');

const StockOutSchema = new mongoose.Schema({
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
  sellingPrice: {
    type: Number,
    required: true,
    min: [0, 'Selling price cannot be negative']
  },
  profitPerUnit: {
    type: Number
  },
  totalProfit: {
    type: Number
  },
  totalPrice: {
    type: Number
  },
  date: {
    type: Date,
    default: Date.now
  },
  customerName: {
    type: String,
    trim: true
  },
  customerPhone: {
    type: String
  },
  invoiceId: {
    type: String,
    required: true,
    unique: true
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'mobile', 'credit'],
    default: 'cash'
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Pre-save hook to calculate profits and total
StockOutSchema.pre('save', function(next) {
  this.profitPerUnit = this.sellingPrice - this.unitPrice;
  this.totalProfit = this.profitPerUnit * this.quantity;
  this.totalPrice = this.sellingPrice * this.quantity;
  next();
});

// Indexes
StockOutSchema.index({ product: 1, date: -1 });
StockOutSchema.index({ warehouse: 1, date: -1 });
StockOutSchema.index({ seller: 1 });
StockOutSchema.index({ invoiceId: 1 });
StockOutSchema.index({ date: -1 });
StockOutSchema.index({ customerName: 1 });

module.exports = mongoose.model('StockOut', StockOutSchema);
