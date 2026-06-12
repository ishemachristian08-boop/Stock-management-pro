const mongoose = require('mongoose');

const SupplierSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'Please enter first name'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Please enter last name'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  email: {
    type: String,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    maxlength: [20, 'Phone number cannot exceed 20 characters']
  },
  address: {
    type: String,
    maxlength: [200, 'Address cannot exceed 200 characters']
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company'
  },
  supplyDate: {
    type: Date
  },
  agreementDate: {
    type: Date
  },
  terminationDate: {
    type: Date
  },
  products: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  isActive: {
    type: Boolean,
    default: true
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

// Virtual for full name
SupplierSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Indexes
SupplierSchema.index({ firstName: 1, lastName: 1 });
SupplierSchema.index({ company: 1 });
SupplierSchema.index({ isActive: 1 });
SupplierSchema.index({ email: 1 });

module.exports = mongoose.model('Supplier', SupplierSchema);
