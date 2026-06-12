const express = require('express');
const router = express.Router();
const Supplier = require('../models/Supplier');
const Company = require('../models/Company');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { authenticate, authorize, managerOrAbove, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { body, query, validationResult } = require('express-validator');

// @route   GET /api/suppliers
// @desc    Get all suppliers with filters
// @access  All authenticated users
router.get('/',
  authenticate,
  anyRole,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('company').optional().isMongoId(),
    query('isActive').optional().isBoolean(),
    query('search').optional().trim()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const filter = {};
    
    if (req.query.company) filter.company = req.query.company;
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
    
    if (req.query.search) {
      filter.$or = [
        { firstName: { $regex: req.query.search, $options: 'i' } },
        { lastName: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { phone: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    const suppliers = await Supplier.find(filter)
      .populate('company', 'name')
      .sort({ firstName: 1, lastName: 1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Supplier.countDocuments(filter);
    
    res.json({
      success: true,
      data: suppliers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  })
);

// @route   POST /api/suppliers
// @desc    Create new supplier
// @access  Manager/Admin
router.post('/',
  authenticate,
  managerOrAbove,
  [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').optional().isEmail(),
    body('phone').optional().trim(),
    body('address').optional().trim(),
    body('company').optional().isMongoId(),
    body('supplyDate').optional().isISO8601(),
    body('agreementDate').optional().isISO8601(),
    body('terminationDate').optional().isISO8601(),
    body('notes').optional().trim().isLength({ max: 500 })
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { firstName, lastName, email, phone, address, company, supplyDate, agreementDate, terminationDate, notes } = req.body;
    
    // Check if company exists
    if (company) {
      const companyExists = await Company.findById(company);
      if (!companyExists) {
        return res.status(404).json({
          success: false,
          message: 'Company not found'
        });
      }
    }
    
    const supplier = await Supplier.create({
      firstName,
      lastName,
      email,
      phone,
      address,
      company,
      supplyDate,
      agreementDate,
      terminationDate,
      notes
    });
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'CREATE',
      entityType: 'Supplier',
      entityId: supplier._id,
      newValues: supplier.toObject(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    // Create notification for admins/managers
    const User = require('../models/User');
    const admins = await User.find({ role: { $in: ['admin', 'manager'] }, isActive: true });
    
    for (const admin of admins) {
      await Notification.create({
        user: admin._id,
        type: 'new_supplier',
        title: 'New Supplier Added',
        message: `New supplier ${supplier.fullName} has been added`,
        relatedEntity: { type: 'Supplier', id: supplier._id },
        priority: 'low'
      });
    }
    
    res.status(201).json({
      success: true,
      data: supplier
    });
  })
);

// @route   PUT /api/suppliers/:id
// @desc    Update supplier
// @access  Manager/Admin
router.put('/:id',
  authenticate,
  managerOrAbove,
  [
    body('firstName').optional().trim().notEmpty(),
    body('lastName').optional().trim().notEmpty(),
    body('email').optional().isEmail(),
    body('phone').optional().trim(),
    body('address').optional().trim(),
    body('company').optional().isMongoId(),
    body('isActive').optional().isBoolean()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const supplier = await Supplier.findById(req.params.id);
    
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }
    
    const previousValues = supplier.toObject();
    
    // Check company if being updated
    if (req.body.company) {
      const companyExists = await Company.findById(req.body.company);
      if (!companyExists) {
        return res.status(404).json({
          success: false,
          message: 'Company not found'
        });
      }
    }
    
    Object.assign(supplier, req.body);
    await supplier.save();
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'UPDATE',
      entityType: 'Supplier',
      entityId: supplier._id,
      previousValues,
      newValues: supplier.toObject(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      data: supplier
    });
  })
);

// @route   DELETE /api/suppliers/:id
// @desc    Delete supplier
// @access  Admin only
router.delete('/:id',
  authenticate,
  adminOnly,
  asyncHandler(async (req, res) => {
    const supplier = await Supplier.findById(req.params.id);
    
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier not found'
      });
    }
    
    const previousValues = supplier.toObject();
    await supplier.deleteOne();
    
    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'DELETE',
      entityType: 'Supplier',
      entityId: req.params.id,
      previousValues,
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      message: 'Supplier deleted successfully'
    });
  })
);

module.exports = router;
