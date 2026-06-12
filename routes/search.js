const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const Company = require('../models/Company');
const StockIn = require('../models/StockIn');
const StockOut = require('../models/StockOut');
const { authenticate, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { query, validationResult } = require('express-validator');

// @route   GET /api/search
// @desc    Global search across entities
// @access  All authenticated users
router.get('/',
  authenticate,
  [
    query('q').notEmpty().withMessage('Search query is required').trim().isLength({ min: 2, max: 100 }),
    query('type').optional().isIn(['all', 'products', 'suppliers', 'categories', 'transactions'])
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { q, type = 'all' } = req.query;
    const searchRegex = new RegExp(q, 'i');
    const results = {
      products: [],
      suppliers: [],
      categories: [],
      transactions: []
    };
    
    // Search products
    if (type === 'all' || type === 'products') {
      const products = await Product.find({
        $or: [
          { name: searchRegex },
          { sku: searchRegex },
          { barcode: searchRegex },
          { tags: searchRegex }
        ]
      })
        .populate('category', 'name')
        .populate('supplier', 'firstName lastName')
        .limit(10);
      
      results.products = products;
    }
    
    // Search suppliers
    if (type === 'all' || type === 'suppliers') {
      const suppliers = await Supplier.find({
        $or: [
          { firstName: searchRegex },
          { lastName: searchRegex },
          { email: searchRegex },
          { phone: searchRegex }
        ]
      })
        .limit(10);
      
      results.suppliers = suppliers;
    }
    
    // Search categories
    if (type === 'all' || type === 'categories') {
      const categories = await Company.find({
        name: searchRegex
      })
        .limit(10);
      
      results.categories = categories;
    }
    
    // Search transactions
    if (type === 'all' || type === 'transactions') {
      const stockIns = await StockIn.find({
        referenceNumber: searchRegex
      })
        .populate('product', 'name')
        .limit(5);
      
      const stockOuts = await StockOut.find({
        invoiceId: searchRegex,
        customerName: searchRegex
      })
        .populate('product', 'name')
        .limit(5);
      
      results.transactions = [...stockIns, ...stockOuts];
    }
    
    const totalResults = results.products.length + results.suppliers.length + 
                        results.categories.length + results.transactions.length;
    
    res.json({
      success: true,
      data: results,
      total: totalResults
    });
  })
);

// @route   GET /api/search/suggestions
// @desc    Get search suggestions
// @access  All authenticated users
router.get('/suggestions',
  authenticate,
  [
    query('q').notEmpty().withMessage('Search query is required').trim().isLength({ min: 2, max: 50 })
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { q } = req.query;
    const searchRegex = new RegExp(q, 'i');
    
    const [products, suppliers, categories] = await Promise.all([
      Product.find({ name: searchRegex }).limit(5).select('name'),
      Supplier.find({ $or: [{ firstName: searchRegex }, { lastName: searchRegex }] }).limit(5).select('firstName lastName'),
      Company.find({ name: searchRegex }).limit(5).select('name')
    ]);
    
    res.json({
      success: true,
      data: {
        products: products.map(p => ({ id: p._id, name: p.name, type: 'product' })),
        suppliers: suppliers.map(s => ({ id: s._id, name: s.fullName, type: 'supplier' })),
        categories: categories.map(c => ({ id: c._id, name: c.name, type: 'category' }))
      }
    });
  })
);

module.exports = router;
