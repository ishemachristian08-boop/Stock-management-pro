const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { authenticate, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { query, validationResult } = require('express-validator');

// @route   GET /api/notifications
// @desc    Get user notifications
// @access  All authenticated users
router.get('/',
  authenticate,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('isRead').optional().isBoolean()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const filter = { user: req.user.id };
    
    if (req.query.isRead !== undefined) {
      filter.isRead = req.query.isRead === 'true';
    }
    
    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Notification.countDocuments(filter);
    const unreadCount = await Notification.countDocuments({
      user: req.user.id,
      isRead: false
    });
    
    res.json({
      success: true,
      data: notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  })
);

// @route   PUT /api/notifications/:id/read
// @desc    Mark notification as read
// @access  All authenticated users
router.put('/:id/read',
  authenticate,
  asyncHandler(async (req, res) => {
    const notification = await Notification.findOne({
      _id: req.params.id,
      user: req.user.id
    });
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }
    
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
    
    res.json({
      success: true,
      data: notification
    });
  })
);

// @route   PUT /api/notifications/read-all
// @desc    Mark all notifications as read
// @access  All authenticated users
router.put('/read-all',
  authenticate,
  asyncHandler(async (req, res) => {
    await Notification.updateMany(
      { user: req.user.id, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    
    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  })
);

// @route   DELETE /api/notifications/:id
// @desc    Delete notification
// @access  All authenticated users
router.delete('/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Notification deleted successfully'
    });
  })
);

// @route   DELETE /api/notifications
// @desc    Delete all read notifications
// @access  All authenticated users
router.delete('/',
  authenticate,
  asyncHandler(async (req, res) => {
    const result = await Notification.deleteMany({
      user: req.user.id,
      isRead: true
    });
    
    res.json({
      success: true,
      message: `${result.deletedCount} notifications deleted`
    });
  })
);

module.exports = router;
