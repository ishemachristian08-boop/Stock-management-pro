const express = require('express');
const router = express.Router();
const Adjustment = require('../models/Adjustment');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { authenticate, authorize, managerOrAbove, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { body, query, validationResult } = require('express-validator');

// @route   POST /api/adjustments
// @desc    Create inventory adjustment
// @access  Manager/Admin
router.post('/',
  authenticate,
  managerOrAbove,
  [
    body('product').isMongoId().withMessage('Valid product ID is required'),
    body('warehouse').isMongoId().withMessage('Valid warehouse ID is required'),
    body('quantityChange').isNumeric().withMessage('Quantity change must be a number'),
    body('reason').isIn(['damaged', 'lost', 'expired', 'returned', 'manual_correction', 'theft', 'other']).withMessage('Invalid reason'),
    body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters')
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { product, warehouse, quantityChange, reason, notes } = req.body;
    
    // Get product and warehouse
    const productDoc = await Product.findById(product);
    const warehouseDoc = await Warehouse.findById(warehouse);
    
    if (!productDoc) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    if (!warehouseDoc) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }
    
    // Check if product belongs to warehouse
    if (productDoc.warehouse.toString() !== warehouse) {
      return res.status(400).json({
        success: false,
        message: 'Product does not belong to the specified warehouse'
      });
    }
    
    const previousQuantity = productDoc.quantity;
    const newQuantity = previousQuantity + quantityChange;
    
    // Validate new quantity
    if (newQuantity < 0) {
      return res.status(400).json({
        success: false,
        message: 'Adjustment would result in negative inventory'
      });
    }
    
    // Create adjustment
    const adjustment = await Adjustment.create({
      product,
      warehouse,
      quantityChange,
      reason,
      notes,
      adjustedBy: req.user.id,
      previousQuantity,
      newQuantity
    });
    
    // Update product quantity
    productDoc.quantity = newQuantity;
    await productDoc.save();
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'ADJUSTMENT',
      entityType: 'Adjustment',
      entityId: adjustment._id,
      previousValues: { quantity: previousQuantity },
      newValues: { quantity: newQuantity, reason, notes },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    // Create notification if low stock
    if (newQuantity <= productDoc.minStockLevel && newQuantity > 0) {
      await Notification.create({
        user: req.user.id,
        type: 'low_stock',
        title: 'Low Stock Alert',
        message: `${productDoc.name} is now at low stock level (${newQuantity} units)`,
        relatedEntity: { type: 'Product', id: productDoc._id },
        priority: 'medium'
      });
    } else if (newQuantity === 0) {
      await Notification.create({
        user: req.user.id,
        type: 'out_of_stock',
        title: 'Out of Stock Alert',
        message: `${productDoc.name} is now out of stock`,
        relatedEntity: { type: 'Product', id: productDoc._id },
        priority: 'high'
      });
    }
    
    res.status(201).json({
      success: true,
      data: adjustment
    });
  })
);

// @route   GET /api/adjustments
// @desc    Get all adjustments with filters
// @access  Manager/Admin
router.get('/',
  authenticate,
  managerOrAbove,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('product').optional().isMongoId(),
    query('warehouse').optional().isMongoId(),
    query('reason').optional().isIn(['damaged', 'lost', 'expired', 'returned', 'manual_correction', 'theft', 'other']),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const filter = {};
    
    if (req.query.product) filter.product = req.query.product;
    if (req.query.warehouse) filter.warehouse = req.query.warehouse;
    if (req.query.reason) filter.reason = req.query.reason;
    
    if (req.query.startDate || req.query.endDate) {
      filter.createdAt = {};
      if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
      if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
    }
    
    const adjustments = await Adjustment.find(filter)
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .populate('adjustedBy', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Adjustment.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);
    
    res.json({
      success: true,
      data: adjustments,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  })
);

// @route   GET /api/adjustments/:id
// @desc    Get single adjustment
// @access  Manager/Admin
router.get('/:id',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const adjustment = await Adjustment.findById(req.params.id)
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .populate('adjustedBy', 'username email');
    
    if (!adjustment) {
      return res.status(404).json({
        success: false,
        message: 'Adjustment not found'
      });
    }
    
    res.json({
      success: true,
      data: adjustment
    });
  })
);

module.exports = router;
