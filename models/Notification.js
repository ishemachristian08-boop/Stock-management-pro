const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: {
      values: ['low_stock', 'out_of_stock', 'new_supplier', 'inventory_adjustment', 
               'product_expiry', 'stock_in', 'stock_out', 'system'],
      message: 'Invalid notification type'
    }
  },
  title: {
    type: String,
    required: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  message: {
    type: String,
    required: true,
    maxlength: [500, 'Message cannot exceed 500 characters']
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  relatedEntity: {
    type: {
      type: String,
      enum: ['Product', 'Supplier', 'StockIn', 'StockOut', 'Adjustment', 'Warehouse']
    },
    id: mongoose.Schema.Types.ObjectId
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  actionUrl: {
    type: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
NotificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ type: 1 });
NotificationSchema.index({ createdAt: -1 });

// TTL index - auto delete read notifications after 30 days
NotificationSchema.index({ createdAt: 1, isRead: 1 }, { 
  expireAfterSeconds: 2592000,
  partialFilterExpression: { isRead: true }
});

module.exports = mongoose.model('Notification', NotificationSchema);
