const express = require('express');
const router = express.Router();
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const bcrypt = require('bcryptjs');
const { authenticate, authorize, adminOnly, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { body, query, validationResult } = require('express-validator');

// @route   GET /api/users
// @desc    Get all users
// @access  Admin only
router.get('/',
  authenticate,
  adminOnly,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('role').optional().isIn(['admin', 'manager', 'cashier']),
    query('search').optional().trim()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const filter = {};
    
    if (req.query.role) filter.role = req.query.role;
    if (req.query.search) {
      filter.$or = [
        { username: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await User.countDocuments(filter);
    
    res.json({
      success: true,
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  })
);

// @route   POST /api/users
// @desc    Create new user
// @access  Admin only
router.post('/',
  authenticate,
  adminOnly,
  [
    body('username').trim().isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['admin', 'manager', 'cashier']).withMessage('Invalid role')
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { username, email, password, role } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ username }, { email }]
    });
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: existingUser.username === username ? 'Username already exists' : 'Email already exists'
      });
    }
    
    const user = await User.create({
      username,
      email,
      password,
      role
    });
    
    await ActivityLog.create({
      user: req.user.id,
      action: 'CREATE',
      entityType: 'User',
      entityId: user._id,
      newValues: { username, email, role },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt
      }
    });
  })
);

// @route   PUT /api/users/:id
// @desc    Update user
// @access  Admin only
router.put('/:id',
  authenticate,
  adminOnly,
  [
    body('username').optional().trim().isLength({ min: 3, max: 30 }),
    body('email').optional().isEmail(),
    body('role').optional().isIn(['admin', 'manager', 'cashier']),
    body('isActive').optional().isBoolean()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Prevent self-demotion
    if (user._id.toString() === req.user.id && req.body.role && req.body.role !== user.role) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own role'
      });
    }
    
    const previousValues = user.toObject();
    delete previousValues.password;
    
    Object.assign(user, req.body);
    await user.save();
    
    await ActivityLog.create({
      user: req.user.id,
      action: 'UPDATE',
      entityType: 'User',
      entityId: user._id,
      previousValues,
      newValues: { username: user.username, email: user.email, role: user.role, isActive: user.isActive },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      data: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  })
);

// @route   DELETE /api/users/:id
// @desc    Delete user
// @access  Admin only
router.delete('/:id',
  authenticate,
  adminOnly,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Prevent self-deletion
    if (user._id.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }
    
    await user.deleteOne();
    
    await ActivityLog.create({
      user: req.user.id,
      action: 'DELETE',
      entityType: 'User',
      entityId: req.params.id,
      previousValues: { username: user.username, email: user.email, role: user.role },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  })
);

// @route   PUT /api/users/:id/reset-password
// @desc    Reset user password
// @access  Admin only
router.put('/:id/reset-password',
  authenticate,
  adminOnly,
  [
    body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    user.password = req.body.newPassword;
    await user.save();
    
    await ActivityLog.create({
      user: req.user.id,
      action: 'UPDATE',
      entityType: 'User',
      entityId: user._id,
      metadata: { action: 'password_reset' },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  })
);

// @route   GET /api/users/me
// @desc    Get current user profile
// @access  All authenticated users
router.get('/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).select('-password');
    
    res.json({
      success: true,
      data: user
    });
  })
);

// @route   PUT /api/users/me
// @desc    Update current user profile
// @access  All authenticated users
router.put('/me',
  authenticate,
  [
    body('username').optional().trim().isLength({ min: 3, max: 30 }),
    body('email').optional().isEmail()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    
    const { username, email } = req.body;
    
    if (username) user.username = username;
    if (email) user.email = email;
    
    await user.save();
    
    res.json({
      success: true,
      data: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  })
);

module.exports = router;
