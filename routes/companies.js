const express = require('express');
const router = express.Router();
const Company = require('../models/Company');
const ActivityLog = require('../models/ActivityLog');
const { authenticate, authorize, managerOrAbove, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { body, query, validationResult } = require('express-validator');

// @route   GET /api/companies
// @desc    Get all categories
// @access  All authenticated users
router.get('/',
  authenticate,
  anyRole,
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
      filter.name = { $regex: req.query.search, $options: 'i' };
    }
    
    const categories = await Company.find(filter)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Company.countDocuments(filter);
    
    res.json({
      success: true,
      data: categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  })
);

// @route   POST /api/companies
// @desc    Create new category
// @access  Manager/Admin
router.post('/',
  authenticate,
  managerOrAbove,
  [
    body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
    body('description').optional().trim().isLength({ max: 200 })
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { name, description } = req.body;
    
    // Check if category exists
    const existingCategory = await Company.findOne({ name });
    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: 'Category already exists'
      });
    }
    
    const category = await Company.create({ name, description });
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'CREATE',
      entityType: 'Company',
      entityId: category._id,
      newValues: category.toObject(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.status(201).json({
      success: true,
      data: category
    });
  })
);

// @route   PUT /api/companies/:id
// @desc    Update category
// @access  Manager/Admin
router.put('/:id',
  authenticate,
  managerOrAbove,
  [
    body('name').optional().trim().isLength({ min: 2, max: 50 }),
    body('description').optional().trim().isLength({ max: 200 }),
    body('isActive').optional().isBoolean()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const category = await Company.findById(req.params.id);
    
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    const previousValues = category.toObject();
    
    // Check if new name already exists
    if (req.body.name && req.body.name !== category.name) {
      const existingCategory = await Company.findOne({ name: req.body.name });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: 'Category name already exists'
        });
      }
    }
    
    Object.assign(category, req.body);
    await category.save();
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'UPDATE',
      entityType: 'Company',
      entityId: category._id,
      previousValues,
      newValues: category.toObject(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      data: category
    });
  })
);

// @route   DELETE /api/companies/:id
// @desc    Delete category
// @access  Admin only
router.delete('/:id',
  authenticate,
  adminOnly,
  asyncHandler(async (req, res) => {
    const category = await Company.findById(req.params.id);
    
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }
    
    // Check if category has products
    const Product = require('../models/Product');
    const productCount = await Product.countDocuments({ category: req.params.id });
    
    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. It has ${productCount} products.`
      });
    }
    
    const previousValues = category.toObject();
    await category.deleteOne();
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'DELETE',
      entityType: 'Company',
      entityId: req.params.id,
      previousValues,
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  })
);

module.exports = router;
