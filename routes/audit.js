const express = require('express');
const router = express.Router();
const ActivityLog = require('../models/ActivityLog');
const { authenticate, authorize, adminOnly, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { body, query, validationResult } = require('express-validator');

// @route   GET /api/audit/logs
// @desc    Get all audit logs with filters
// @access  Admin only
router.get('/logs', 
  authenticate,
  adminOnly,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('action').optional().isIn(['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT', 'EXPORT', 'IMPORT']),
    query('entityType').optional().isIn(['User', 'Product', 'Company', 'Supplier', 'StockIn', 'StockOut', 'Warehouse', 'Adjustment', 'Notification', 'Report']),
    query('userId').optional().isMongoId(),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('search').optional().trim()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    // Build filter
    const filter = {};
    
    if (req.query.action) filter.action = req.query.action;
    if (req.query.entityType) filter.entityType = req.query.entityType;
    if (req.query.userId) filter.user = req.query.userId;
    
    // Date range filter
    if (req.query.startDate || req.query.endDate) {
      filter.createdAt = {};
      if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
      if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
    }
    
    // Search filter
    if (req.query.search) {
      filter.$or = [
        { 'newValues.name': { $regex: req.query.search, $options: 'i' } },
        { 'previousValues.name': { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    const logs = await ActivityLog.find(filter)
      .populate('user', 'username email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await ActivityLog.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);
    
    res.json({
      success: true,
      data: logs,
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

// @route   GET /api/audit/logs/:id
// @desc    Get single audit log
// @access  Admin only
router.get('/logs/:id',
  authenticate,
  adminOnly,
  asyncHandler(async (req, res) => {
    const log = await ActivityLog.findById(req.params.id)
      .populate('user', 'username email role');
    
    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Audit log not found'
      });
    }
    
    res.json({
      success: true,
      data: log
    });
  })
);

// @route   GET /api/audit/entity/:entityType/:entityId
// @desc    Get audit logs for specific entity
// @access  Admin/Manager
router.get('/entity/:entityType/:entityId',
  authenticate,
  authorize('admin', 'manager'),
  asyncHandler(async (req, res) => {
    const { entityType, entityId } = req.params;
    
    const logs = await ActivityLog.find({
      entityType,
      entityId
    })
      .populate('user', 'username email role')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: logs
    });
  })
);

// @route   GET /api/audit/stats
// @desc    Get audit statistics
// @access  Admin only
router.get('/stats',
  authenticate,
  adminOnly,
  asyncHandler(async (req, res) => {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    
    const stats = await ActivityLog.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      }
    ]);
    
    const totalLogs = await ActivityLog.countDocuments({
      createdAt: { $gte: startDate }
    });
    
    res.json({
      success: true,
      data: {
        totalLogs,
        byAction: stats
      }
    });
  })
);

module.exports = router;
