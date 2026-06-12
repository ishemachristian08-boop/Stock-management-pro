const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { authenticate, handleValidationErrors, asyncHandler } = require('../middleware/auth');

// @route   POST api/auth/register
// @desc    Register new user (Public)
// @access  Public
router.post('/register',
  [
    body('username')
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage('Username must be 3-30 characters')
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username can only contain letters, numbers, and underscores'),
    body('email')
      .isEmail()
      .withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('role')
      .optional()
      .isIn(['admin', 'manager', 'cashier'])
      .withMessage('Role must be admin, manager, or cashier')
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

    // Create user with default role if not provided
    const user = await User.create({
      username,
      email,
      password,
      role: role || 'manager'
    });

    // Log activity
    await ActivityLog.create({
      user: user._id,
      action: 'CREATE',
      entityType: 'User',
      entityId: user._id,
      newValues: { username, email, role: user.role },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET || 'secret',
      { expiresIn: process.env.JWT_EXPIRY || '7d' },
      (err, token) => {
        if (err) {
          console.error('JWT sign error:', err);
          return res.status(500).json({
            success: false,
            message: 'Token generation failed'
          });
        }
        res.status(201).json({
          success: true,
          token,
          user: {
            _id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
          }
        });
      }
    );
  })
);

// @route   POST api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login',
  [
    body('username').notEmpty().withMessage('Username is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    // Find user with password field
    const user = await User.findOne({ username }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Your account has been deactivated'
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Log activity
    await ActivityLog.create({
      user: user._id,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET || 'secret',
      { expiresIn: process.env.JWT_EXPIRY || '7d' },
      (err, token) => {
        if (err) {
          console.error('JWT sign error:', err);
          return res.status(500).json({
            success: false,
            message: 'Token generation failed'
          });
        }
        res.json({
          success: true,
          token,
          user: {
            _id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
          }
        });
      }
    );
  })
);

// @route   GET api/auth/user
// @desc    Get logged in user
// @access  Private
router.get('/user', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  
  res.json({
    success: true,
    data: user
  });
}));

// @route   POST api/auth/logout
// @desc    Logout user (client-side token removal, but we log it)
// @access  Private
router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  await ActivityLog.create({
    user: req.user.id,
    action: 'LOGOUT',
    entityType: 'User',
    entityId: req.user.id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent')
  });

  res.json({
    success: true,
    message: 'Logged out successfully'
  });
}));

module.exports = router;
