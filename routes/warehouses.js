const express = require('express');
const router = express.Router();
const Warehouse = require('../models/Warehouse');
const Product = require('../models/Product');
const ActivityLog = require('../models/ActivityLog');
const { authenticate, authorize, adminOnly, managerOrAbove, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { body, query, validationResult } = require('express-validator');

// @route   POST /api/warehouses
// @desc    Create warehouse
// @access  Admin only
router.post('/',
  authenticate,
  adminOnly,
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('manager').optional().isMongoId(),
    body('capacity').optional().isInt({ min: 0 }),
    body('contactInfo.phone').optional().trim(),
    body('contactInfo.email').optional().isEmail(),
    body('contactInfo.address').optional().trim()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const warehouse = await Warehouse.create(req.body);
    
    await ActivityLog.create({
      user: req.user.id,
      action: 'CREATE',
      entityType: 'Warehouse',
      entityId: warehouse._id,
      newValues: warehouse.toObject(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.status(201).json({
      success: true,
      data: warehouse
    });
  })
);

// @route   GET /api/warehouses
// @desc    Get all warehouses
// @access  All authenticated users
router.get('/',
  authenticate,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;
    
    const filter = {};
    
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { location: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    const warehouses = await Warehouse.find(filter)
      .populate('manager', 'username email')
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Warehouse.countDocuments(filter);
    
    res.json({
      success: true,
      data: warehouses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  })
);

// @route   GET /api/warehouses/:id
// @desc    Get single warehouse
// @access  All authenticated users
router.get('/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const warehouse = await Warehouse.findById(req.params.id)
      .populate('manager', 'username email');
    
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }
    
    res.json({
      success: true,
      data: warehouse
    });
  })
);

// @route   PUT /api/warehouses/:id
// @desc    Update warehouse
// @access  Admin only
router.put('/:id',
  authenticate,
  adminOnly,
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('location').optional().trim().notEmpty(),
    body('manager').optional().isMongoId(),
    body('capacity').optional().isInt({ min: 0 }),
    body('isActive').optional().isBoolean()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const warehouse = await Warehouse.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('manager', 'username email');
    
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }
    
    await ActivityLog.create({
      user: req.user.id,
      action: 'UPDATE',
      entityType: 'Warehouse',
      entityId: warehouse._id,
      newValues: warehouse.toObject(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      data: warehouse
    });
  })
);

// @route   DELETE /api/warehouses/:id
// @desc    Delete warehouse
// @access  Admin only
router.delete('/:id',
  authenticate,
  adminOnly,
  asyncHandler(async (req, res) => {
    const warehouse = await Warehouse.findById(req.params.id);
    
    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }
    
    // Check if warehouse has products
    const productCount = await Product.countDocuments({ warehouse: req.params.id });
    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete warehouse. It has ${productCount} products.`
      });
    }
    
    await warehouse.deleteOne();
    
    await ActivityLog.create({
      user: req.user.id,
      action: 'DELETE',
      entityType: 'Warehouse',
      entityId: req.params.id,
      previousValues: warehouse.toObject(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      message: 'Warehouse deleted successfully'
    });
  })
);

// @route   GET /api/warehouses/:id/products
// @desc    Get products in warehouse
// @access  All authenticated users
router.get('/:id/products',
  authenticate,
  asyncHandler(async (req, res) => {
    const products = await Product.find({ warehouse: req.params.id })
      .populate('category', 'name')
      .populate('supplier', 'firstName lastName')
      .sort({ name: 1 });
    
    res.json({
      success: true,
      data: products
    });
  })
);

module.exports = router;
