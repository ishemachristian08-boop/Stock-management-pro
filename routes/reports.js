const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Company = require('../models/Company');
const Supplier = require('../models/Supplier');
const StockIn = require('../models/StockIn');
const StockOut = require('../models/StockOut');
const Adjustment = require('../models/Adjustment');
const Warehouse = require('../models/Warehouse');
const PDFGenerator = require('../utils/pdfGenerator');
const { authenticate, authorize, managerOrAbove, anyRole, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { query, validationResult } = require('express-validator');

// @route   GET /api/reports/dashboard
// @desc    Get comprehensive dashboard statistics
// @access  All authenticated users
router.get('/dashboard',
  authenticate,
  anyRole,
  [
    query('period').optional().isIn(['today', 'week', 'month', 'year', 'all'])
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const period = req.query.period || 'all';
    
    // Calculate date range
    let startDate = new Date();
    switch (period) {
      case 'today':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate = new Date(0);
    }
    
    const dateFilter = { createdAt: { $gte: startDate } };
    
    // Basic counts
    const totalProducts = await Product.countDocuments();
    const totalCategories = await Company.countDocuments();
    const totalSuppliers = await Supplier.countDocuments();
    const totalWarehouses = await Warehouse.countDocuments();
    
    // Stock statistics
    const lowStockProducts = await Product.countDocuments({
      $expr: { $lte: ['$quantity', '$minStockLevel'] },
      quantity: { $gt: 0 }
    });
    
    const outOfStockProducts = await Product.countDocuments({ quantity: 0 });
    const expiredProducts = await Product.countDocuments({
      expDate: { $lt: new Date() }
    });
    
    const expiringSoonProducts = await Product.countDocuments({
      expDate: { 
        $gte: new Date(),
        $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      }
    });
    
    // Total inventory value
    const products = await Product.find();
    const totalInventoryValue = products.reduce((acc, p) => acc + (p.quantity * p.costPrice), 0);
    
    // Sales statistics
    const salesFilter = { date: { $gte: startDate } };
    const stockOuts = await StockOut.find(salesFilter);
    
    const totalSales = stockOuts.reduce((acc, s) => acc + s.totalPrice, 0);
    const totalProfit = stockOuts.reduce((acc, s) => acc + s.totalProfit, 0);
    const totalOrders = stockOuts.length;
    
    // Stock In statistics
    const stockIns = await StockIn.find({ date: { $gte: startDate } });
    const totalPurchases = stockIns.reduce((acc, s) => acc + s.totalPrice, 0);
    
    // Adjustments
    const adjustments = await Adjustment.find({ createdAt: { $gte: startDate } });
    const totalAdjustments = adjustments.length;
    
    // Recent transactions
    const recentStockIns = await StockIn.find()
      .populate('product', 'name')
      .populate('warehouse', 'name')
      .sort({ date: -1 })
      .limit(5);
    
    const recentStockOuts = await StockOut.find()
      .populate('product', 'name')
      .populate('warehouse', 'name')
      .sort({ date: -1 })
      .limit(5);
    
    // Top selling products
    const topProducts = await StockOut.aggregate([
      { $match: { date: { $gte: startDate } } },
      { $group: { _id: '$product', totalQty: { $sum: '$quantity' }, totalRevenue: { $sum: '$totalPrice' } } },
      { $sort: { totalQty: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' }
    ]);
    
    // Category distribution
    const categoryStats = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, totalValue: { $sum: { $multiply: ['$quantity', '$costPrice'] } } } },
      { $lookup: { from: 'companies', localField: '_id', foreignField: '_id', as: 'category' } },
      { $unwind: '$category' },
      { $sort: { count: -1 } }
    ]);
    
    // Supplier performance
    const supplierStats = await StockOut.aggregate([
      { $match: { date: { $gte: startDate } } },
      { $group: { _id: '$product', totalQty: { $sum: '$quantity' } } },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
      { $unwind: '$product' },
      { $group: { _id: '$product.supplier', totalQty: { $sum: '$totalQty' } } },
      { $lookup: { from: 'suppliers', localField: '_id', foreignField: '_id', as: 'supplier' } },
      { $unwind: '$supplier' },
      { $sort: { totalQty: -1 } },
      { $limit: 5 }
    ]);
    
    res.json({
      success: true,
      data: {
        overview: {
          totalProducts,
          totalCategories,
          totalSuppliers,
          totalWarehouses,
          lowStockProducts,
          outOfStockProducts,
          expiredProducts,
          expiringSoonProducts,
          totalInventoryValue
        },
        sales: {
          totalSales,
          totalProfit,
          totalOrders,
          totalPurchases,
          totalAdjustments
        },
        recentTransactions: {
          stockIns: recentStockIns,
          stockOuts: recentStockOuts
        },
        topProducts: topProducts.map(p => ({
          id: p.product._id,
          name: p.product.name,
          totalQty: p.totalQty,
          totalRevenue: p.totalRevenue
        })),
        categoryStats: categoryStats.map(c => ({
          id: c.category._id,
          name: c.category.name,
          count: c.count,
          totalValue: c.totalValue
        })),
        supplierStats: supplierStats.map(s => ({
          id: s.supplier._id,
          name: s.supplier.fullName,
          totalQty: s.totalQty
        }))
      }
    });
  })
);

// @route   GET /api/reports/sales
// @desc    Get sales report
// @access  Manager/Admin
router.get('/sales',
  authenticate,
  managerOrAbove,
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('groupBy').optional().isIn(['day', 'week', 'month'])
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { startDate, endDate, groupBy = 'day' } = req.query;
    
    const matchStage = {};
    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate) matchStage.date.$gte = new Date(startDate);
      if (endDate) matchStage.date.$lte = new Date(endDate);
    }
    
    let groupStage;
    switch (groupBy) {
      case 'week':
        groupStage = { $week: '$date' };
        break;
      case 'month':
        groupStage = { $month: '$date' };
        break;
      default:
        groupStage = { $dateToString: { format: '%Y-%m-%d', date: '$date' } };
    }
    
    const salesData = await StockOut.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: groupStage,
          totalSales: { $sum: '$totalPrice' },
          totalProfit: { $sum: '$totalProfit' },
          totalOrders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    res.json({
      success: true,
      data: salesData
    });
  })
);

// @route   GET /api/reports/inventory
// @desc    Get inventory report
// @access  Manager/Admin
router.get('/inventory',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const products = await Product.find()
      .populate('category', 'name')
      .populate('warehouse', 'name')
      .sort({ quantity: 1 });
    
    const totalValue = products.reduce((acc, p) => acc + (p.quantity * p.costPrice), 0);
    const totalItems = products.reduce((acc, p) => acc + p.quantity, 0);
    
    res.json({
      success: true,
      data: {
        products,
        summary: {
          totalProducts: products.length,
          totalItems,
          totalValue,
          avgValue: products.length > 0 ? totalValue / products.length : 0
        }
      }
    });
  })
);

// @route   GET /api/reports/low-stock
// @desc    Get low stock report
// @access  Manager/Admin
router.get('/low-stock',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const products = await Product.find({
      $expr: { $lte: ['$quantity', '$minStockLevel'] }
    })
      .populate('category', 'name')
      .populate('supplier', 'firstName lastName')
      .populate('warehouse', 'name')
      .sort({ quantity: 1 });
    
    res.json({
      success: true,
      data: products
    });
  })
);

// @route   GET /api/reports/expiry
// @desc    Get expiry report
// @access  Manager/Admin
router.get('/expiry',
  authenticate,
  managerOrAbove,
  [
    query('days').optional().isInt({ min: 1, max: 365 })
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const days = parseInt(req.query.days) || 30;
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + days);
    
    const products = await Product.find({
      expDate: { $lte: expiryDate },
      status: 'active'
    })
      .populate('category', 'name')
      .populate('warehouse', 'name')
      .sort({ expDate: 1 });
    
    const expired = products.filter(p => new Date(p.expDate) < new Date());
    const expiringSoon = products.filter(p => {
      const daysUntil = Math.ceil((new Date(p.expDate) - new Date()) / (1000 * 60 * 60 * 24));
      return daysUntil >= 0 && daysUntil <= days;
    });
    
    res.json({
      success: true,
      data: {
        all: products,
        expired,
        expiringSoon,
        summary: {
          total: products.length,
          expiredCount: expired.length,
          expiringSoonCount: expiringSoon.length
        }
      }
    });
  })
);

// @route   GET /api/reports/pdf/inventory
// @desc    Generate inventory PDF report
// @access  Manager/Admin
router.get('/pdf/inventory',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const products = await Product.find()
      .populate('category', 'name')
      .populate('warehouse', 'name')
      .sort({ name: 1 });
    
    const pdfBuffer = await PDFGenerator.generateInventoryReport(products);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=inventory-report.pdf');
    res.send(pdfBuffer);
  })
);

// @route   GET /api/reports/pdf/sales
// @desc    Generate sales PDF report
// @access  Manager/Admin
router.get('/pdf/sales',
  authenticate,
  managerOrAbove,
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    
    const filter = {};
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    
    const sales = await StockOut.find(filter)
      .populate('product', 'name')
      .populate('warehouse', 'name')
      .sort({ date: -1 });
    
    const pdfBuffer = await PDFGenerator.generateSalesReport(sales);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=sales-report.pdf');
    res.send(pdfBuffer);
  })
);

// @route   GET /api/reports/pdf/suppliers
// @desc    Generate supplier PDF report
// @access  Manager/Admin
router.get('/pdf/suppliers',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const suppliers = await Supplier.find()
      .populate('company', 'name')
      .sort({ firstName: 1 });
    
    const pdfBuffer = await PDFGenerator.generateSupplierReport(suppliers);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=suppliers-report.pdf');
    res.send(pdfBuffer);
  })
);

// @route   GET /api/reports/pdf/low-stock
// @desc    Generate low stock PDF report
// @access  Manager/Admin
router.get('/pdf/low-stock',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const products = await Product.find({
      $expr: { $lte: ['$quantity', '$minStockLevel'] }
    })
      .populate('category', 'name')
      .populate('warehouse', 'name')
      .sort({ quantity: 1 });
    
    const pdfBuffer = await PDFGenerator.generateLowStockReport(products);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=low-stock-report.pdf');
    res.send(pdfBuffer);
  })
);

module.exports = router;
