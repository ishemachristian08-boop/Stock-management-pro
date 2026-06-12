const mongoose = require('mongoose');

const WarehouseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please enter warehouse name'],
    trim: true,
    maxlength: [100, 'Warehouse name cannot exceed 100 characters']
  },
  location: {
    type: String,
    required: [true, 'Please enter warehouse location'],
    trim: true
  },
  manager: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  capacity: {
    type: Number,
    min: [0, 'Capacity cannot be negative']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  contactInfo: {
    phone: String,
    email: String,
    address: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
WarehouseSchema.index({ name: 1 });
WarehouseSchema.index({ manager: 1 });
WarehouseSchema.index({ isActive: 1 });

module.exports = mongoose.model('Warehouse', WarehouseSchema);
