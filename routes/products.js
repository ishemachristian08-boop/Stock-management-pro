const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Company = require('../models/Company');
const Supplier = require('../models/Supplier');
const Warehouse = require('../models/Warehouse');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { authenticate, authorize, managerOrAbove, anyRole, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { body, query, validationResult } = require('express-validator');

// @route   GET /api/products
// @desc    Get all products with filters and pagination
// @access  All authenticated users
router.get('/',
  authenticate,
  anyRole,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('category').optional().isMongoId(),
    query('supplier').optional().isMongoId(),
    query('warehouse').optional().isMongoId(),
    query('status').optional().isIn(['active', 'inactive', 'discontinued']),
    query('stockStatus').optional().isIn(['in_stock', 'low_stock', 'out_of_stock']),
    query('search').optional().trim(),
    query('sortBy').optional().isIn(['name', 'quantity', 'costPrice', 'sellingPrice', 'createdAt']),
    query('sortOrder').optional().isIn(['asc', 'desc'])
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const filter = {};
    
    // Apply filters
    if (req.query.category) filter.category = req.query.category;
    if (req.query.supplier) filter.supplier = req.query.supplier;
    if (req.query.warehouse) filter.warehouse = req.query.warehouse;
    if (req.query.status) filter.status = req.query.status;
    
    // Search
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { sku: { $regex: req.query.search, $options: 'i' } },
        { barcode: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    // Stock status filter
    if (req.query.stockStatus) {
      if (req.query.stockStatus === 'out_of_stock') {
        filter.quantity = 0;
      } else if (req.query.stockStatus === 'low_stock') {
        filter.$expr = { $lte: ['$quantity', '$minStockLevel'] };
        filter.quantity = { $gt: 0 };
      } else if (req.query.stockStatus === 'in_stock') {
        filter.$expr = { $gt: ['$quantity', '$minStockLevel'] };
      }
    }
    
    // Sorting
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortOrder };
    
    const products = await Product.find(filter)
      .populate('category', 'name')
      .populate('supplier', 'firstName lastName')
      .populate('warehouse', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limit);
    
    const total = await Product.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);
    
    res.json({
      success: true,
      data: products,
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

// @route   POST /api/products
// @desc    Create new product
// @access  Manager/Admin
router.post('/',
  authenticate,
  managerOrAbove,
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
    body('category').isMongoId().withMessage('Valid category is required'),
    body('warehouse').isMongoId().withMessage('Valid warehouse is required'),
    body('costPrice').isNumeric().withMessage('Valid cost price is required'),
    body('sellingPrice').isNumeric().withMessage('Valid selling price is required'),
    body('quantity').optional().isInt({ min: 0 }),
    body('minStockLevel').optional().isInt({ min: 0 }),
    body('sku').optional().trim().uppercase(),
    body('description').optional().trim().isLength({ max: 500 })
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { name, category, warehouse, supplier, costPrice, sellingPrice, quantity, minStockLevel, sku, mfgDate, expDate, description, tags } = req.body;
    
    // Check if category exists
    const categoryExists = await Company.findById(category);
    if (!categoryExists) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    // Check if warehouse exists
    const warehouseExists = await Warehouse.findById(warehouse);
    if (!warehouseExists) {
      return res.status(404).json({
        success: false,
        message: 'Warehouse not found'
      });
    }
    
    // Check if SKU already exists
    if (sku) {
      const existingSku = await Product.findOne({ sku: sku.toUpperCase() });
      if (existingSku) {
        return res.status(400).json({
          success: false,
          message: 'SKU already exists'
        });
      }
    }
    
    const product = await Product.create({
      name,
      category,
      warehouse,
      supplier,
      costPrice,
      sellingPrice,
      quantity: quantity || 0,
      minStockLevel: minStockLevel || 10,
      sku: sku ? sku.toUpperCase() : undefined,
      mfgDate,
      expDate,
      description,
      tags
    });
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'CREATE',
      entityType: 'Product',
      entityId: product._id,
      newValues: product.toObject(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.status(201).json({
      success: true,
      data: product
    });
  })
);

// @route   PUT /api/products/:id
// @desc    Update product
// @access  Manager/Admin
router.put('/:id',
  authenticate,
  managerOrAbove,
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('category').optional().isMongoId(),
    body('warehouse').optional().isMongoId(),
    body('costPrice').optional().isNumeric(),
    body('sellingPrice').optional().isNumeric(),
    body('quantity').optional().isInt({ min: 0 }),
    body('minStockLevel').optional().isInt({ min: 0 }),
    body('status').optional().isIn(['active', 'inactive', 'discontinued'])
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const previousValues = product.toObject();
    
    // Check category if being updated
    if (req.body.category) {
      const categoryExists = await Company.findById(req.body.category);
      if (!categoryExists) {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }
    }
    
    // Check warehouse if being updated
    if (req.body.warehouse) {
      const warehouseExists = await Warehouse.findById(req.body.warehouse);
      if (!warehouseExists) {
        return res.status(404).json({
          success: false,
          message: 'Warehouse not found'
        });
      }
    }
    
    Object.assign(product, req.body);
    await product.save();
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'UPDATE',
      entityType: 'Product',
      entityId: product._id,
      previousValues,
      newValues: product.toObject(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      data: product
    });
  })
);

// @route   DELETE /api/products/:id
// @desc    Delete product
// @access  Manager/Admin
router.delete('/:id',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const previousValues = product.toObject();
    await product.deleteOne();
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'DELETE',
      entityType: 'Product',
      entityId: req.params.id,
      previousValues,
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  })
);

// @route   GET /api/products/low-stock
// @desc    Get low stock products
// @access  All authenticated users
router.get('/low-stock',
  authenticate,
  anyRole,
  asyncHandler(async (req, res) => {
    const products = await Product.find({
      $expr: { $lte: ['$quantity', '$minStockLevel'] },
      status: 'active'
    })
      .populate('category', 'name')
      .populate('warehouse', 'name')
      .sort({ quantity: 1 });
    
    res.json({
      success: true,
      data: products
    });
  })
);

// @route   GET /api/products/expiring
// @desc    Get expiring products
// @access  All authenticated users
router.get('/expiring',
  authenticate,
  anyRole,
  [
    query('days').optional().isInt({ min: 1, max: 365 }).withMessage('Days must be 1-365')
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const days = parseInt(req.query.days) || 30;
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + days);
    
    const products = await Product.find({
      expDate: { $lte: expiryDate, $gte: new Date() },
      status: 'active'
    })
      .populate('category', 'name')
      .populate('warehouse', 'name')
      .sort({ expDate: 1 });
    
    res.json({
      success: true,
      data: products
    });
  })
);

// @route   GET /api/products/expired
// @desc    Get expired products
// @access  All authenticated users
router.get('/expired',
  authenticate,
  anyRole,
  asyncHandler(async (req, res) => {
    const products = await Product.find({
      expDate: { $lt: new Date() },
      status: 'active'
    })
      .populate('category', 'name')
      .populate('warehouse', 'name')
      .sort({ expDate: 1 });
    
    res.json({
      success: true,
      data: products
    });
  })
);

module.exports = router;
