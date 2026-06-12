const express = require('express');
const router = express.Router();
const StockIn = require('../models/StockIn');
const StockOut = require('../models/StockOut');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { authenticate, authorize, managerOrAbove, anyRole, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { body, query, validationResult } = require('express-validator');

// @route   POST /api/stock/in
// @desc    Record stock in
// @access  Manager/Admin
router.post('/in',
  authenticate,
  managerOrAbove,
  [
    body('product').isMongoId().withMessage('Valid product ID is required'),
    body('warehouse').isMongoId().withMessage('Valid warehouse ID is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('unitPrice').isNumeric().withMessage('Valid unit price is required'),
    body('supplier').optional().isMongoId(),
    body('notes').optional().trim().isLength({ max: 500 })
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { product, warehouse, quantity, unitPrice, supplier, notes } = req.body;
    
    // Validate product and warehouse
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
    
    // Create stock in record
    const stockIn = await StockIn.create({
      product,
      warehouse,
      quantity,
      unitPrice,
      supplier,
      notes,
      createdBy: req.user.id
    });
    
    // Update product quantity
    productDoc.quantity += quantity;
    await productDoc.save();
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'STOCK_IN',
      entityType: 'StockIn',
      entityId: stockIn._id,
      newValues: {
        product: productDoc.name,
        quantity,
        unitPrice,
        totalPrice: stockIn.totalPrice
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    // Check for low stock notification
    if (productDoc.quantity <= productDoc.minStockLevel) {
      await Notification.create({
        user: req.user.id,
        type: 'low_stock',
        title: 'Low Stock Alert',
        message: `${productDoc.name} is now at low stock level (${productDoc.quantity} units)`,
        relatedEntity: { type: 'Product', id: productDoc._id },
        priority: 'medium'
      });
    }
    
    res.status(201).json({
      success: true,
      data: stockIn
    });
  })
);

// @route   GET /api/stock/in
// @desc    Get stock in history with filters
// @access  Manager/Admin
router.get('/in',
  authenticate,
  managerOrAbove,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('product').optional().isMongoId(),
    query('warehouse').optional().isMongoId(),
    query('supplier').optional().isMongoId(),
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
    if (req.query.supplier) filter.supplier = req.query.supplier;
    
    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) filter.date.$gte = new Date(req.query.startDate);
      if (req.query.endDate) filter.date.$lte = new Date(req.query.endDate);
    }
    
    const stockIns = await StockIn.find(filter)
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .populate('supplier', 'firstName lastName')
      .populate('createdBy', 'username')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await StockIn.countDocuments(filter);
    
    res.json({
      success: true,
      data: stockIns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  })
);

// @route   POST /api/stock/out
// @desc    Record stock out
// @access  Manager/Admin/Cashier
router.post('/out',
  authenticate,
  authorize('admin', 'manager', 'cashier'),
  [
    body('cart').isArray({ min: 1 }).withMessage('Cart must contain at least one item'),
    body('cart.*.product').isMongoId().withMessage('Valid product ID required'),
    body('cart.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('cart.*.unitPrice').isNumeric().withMessage('Valid unit price required'),
    body('cart.*.sellingPrice').isNumeric().withMessage('Valid selling price required'),
    body('customerName').optional().trim(),
    body('customerPhone').optional().trim(),
    body('paymentMethod').optional().isIn(['cash', 'card', 'mobile', 'credit']),
    body('notes').optional().trim().isLength({ max: 500 })
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { cart, customerName, customerPhone, paymentMethod, notes } = req.body;
    
    // Validate all products and check stock
    for (const item of cart) {
      const productDoc = await Product.findById(item.product);
      if (!productDoc) {
        return res.status(404).json({
          success: false,
          message: `Product not found: ${item.product}`
        });
      }
      
      if (productDoc.quantity < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${productDoc.name}. Available: ${productDoc.quantity}`
        });
      }
    }
    
    // Generate invoice ID
    const invoiceId = `INV-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    
    // Process all items
    const createdRecords = [];
    
    for (const item of cart) {
      const productDoc = await Product.findById(item.product);
      
      // Create stock out record
      const stockOut = await StockOut.create({
        product: item.product,
        warehouse: productDoc.warehouse,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        sellingPrice: item.sellingPrice,
        customerName,
        customerPhone,
        invoiceId,
        seller: req.user.id,
        paymentMethod: paymentMethod || 'cash',
        notes
      });
      
      // Update product quantity
      productDoc.quantity -= item.quantity;
      await productDoc.save();
      
      // Log activity
      await ActivityLog.create({
        user: req.user.id,
        action: 'STOCK_OUT',
        entityType: 'StockOut',
        entityId: stockOut._id,
        newValues: {
          product: productDoc.name,
          quantity: item.quantity,
          totalPrice: stockOut.totalPrice,
          totalProfit: stockOut.totalProfit
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      });
      
      // Check for low stock notification
      if (productDoc.quantity <= productDoc.minStockLevel && productDoc.quantity > 0) {
        await Notification.create({
          user: req.user.id,
          type: 'low_stock',
          title: 'Low Stock Alert',
          message: `${productDoc.name} is now at low stock level (${productDoc.quantity} units)`,
          relatedEntity: { type: 'Product', id: productDoc._id },
          priority: 'medium'
        });
      } else if (productDoc.quantity === 0) {
        await Notification.create({
          user: req.user.id,
          type: 'out_of_stock',
          title: 'Out of Stock Alert',
          message: `${productDoc.name} is now out of stock`,
          relatedEntity: { type: 'Product', id: productDoc._id },
          priority: 'high'
        });
      }
      
      await stockOut.populate('product', 'name sku');
      createdRecords.push(stockOut);
    }
    
    res.status(201).json({
      success: true,
      data: createdRecords,
      invoiceId
    });
  })
);

// @route   GET /api/stock/out
// @desc    Get stock out history with filters
// @access  Manager/Admin
router.get('/out',
  authenticate,
  managerOrAbove,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('product').optional().isMongoId(),
    query('warehouse').optional().isMongoId(),
    query('seller').optional().isMongoId(),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('paymentMethod').optional().isIn(['cash', 'card', 'mobile', 'credit'])
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const filter = {};
    
    if (req.query.product) filter.product = req.query.product;
    if (req.query.warehouse) filter.warehouse = req.query.warehouse;
    if (req.query.seller) filter.seller = req.query.seller;
    if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
    
    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) filter.date.$gte = new Date(req.query.startDate);
      if (req.query.endDate) filter.date.$lte = new Date(req.query.endDate);
    }
    
    const stockOuts = await StockOut.find(filter)
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .populate('seller', 'username')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await StockOut.countDocuments(filter);
    
    res.json({
      success: true,
      data: stockOuts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  })
);

// @route   GET /api/stock/out/invoice/:invoiceId
// @desc    Get stock out by invoice ID
// @access  Manager/Admin
router.get('/out/invoice/:invoiceId',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const stockOuts = await StockOut.find({ invoiceId: req.params.invoiceId })
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .populate('seller', 'username')
      .sort({ date: 1 });
    
    if (stockOuts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Invoice not found'
      });
    }
    
    res.json({
      success: true,
      data: stockOuts
    });
  })
);

// @route   GET /api/stock/out/my-sales
// @desc    Get current user's sales
// @access  Cashier/Manager/Admin
router.get('/out/my-sales',
  authenticate,
  authorize('admin', 'manager', 'cashier'),
  asyncHandler(async (req, res) => {
    const stockOuts = await StockOut.find({ seller: req.user.id })
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .sort({ date: -1 });
    
    res.json({
      success: true,
      data: stockOuts
    });
  })
);

module.exports = router;
