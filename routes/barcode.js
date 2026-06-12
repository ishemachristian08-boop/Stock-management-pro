const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { authenticate, authorize, anyRole, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { body, query, validationResult } = require('express-validator');
const bwipjs = require('bwip-js');

// @route   POST /api/barcode/generate
// @desc    Generate barcode for product
// @access  Manager/Admin
router.post('/generate',
  authenticate,
  managerOrAbove,
  [
    body('productId').isMongoId().withMessage('Valid product ID is required')
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { productId } = req.body;
    
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    // Generate barcode if not exists
    if (!product.barcode) {
      // Generate unique barcode (EAN-13 format simulation)
      const timestamp = Date.now().toString().slice(-8);
      const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
      product.barcode = `${timestamp}${random}`;
      await product.save();
    }
    
    // Generate barcode image
    let barcodeImage;
    try {
      barcodeImage = bwipjs.toBuffer({
        bcid: 'ean13',       // Barcode type
        text: product.barcode,    // Text to encode
        scale: 3,            // 3x scaling factor
        height: 10,          // Bar height, in millimeters
        includetext: true,   // Show human-readable text
        textxalign: 'center' // Center text
      });
    } catch (e) {
      // Fallback to Code128 if EAN-13 fails
      barcodeImage = bwipjs.toBuffer({
        bcid: 'code128',
        text: product.barcode,
        scale: 3,
        height: 10,
        includetext: true,
        textxalign: 'center'
      });
    }
    
    res.set('Content-Type', 'image/png');
    res.send(barcodeImage);
  })
);

// @route   GET /api/barcode/:barcode
// @desc    Lookup product by barcode
// @access  All authenticated users
router.get('/:barcode',
  authenticate,
  anyRole,
  asyncHandler(async (req, res) => {
    const { barcode } = req.params;
    
    const product = await Product.findOne({ barcode })
      .populate('category', 'name')
      .populate('supplier', 'firstName lastName')
      .populate('warehouse', 'name');
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    res.json({
      success: true,
      data: product
    });
  })
);

// @route   POST /api/barcode/bulk-generate
// @desc    Generate barcodes for multiple products
// @access  Manager/Admin
router.post('/bulk-generate',
  authenticate,
  managerOrAbove,
  [
    body('productIds').isArray({ min: 1 }).withMessage('Product IDs array is required')
  ],
  handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { productIds } = req.body;
    
    const products = await Product.find({ _id: { $in: productIds } });
    
    const results = [];
    
    for (const product of products) {
      if (!product.barcode) {
        const timestamp = Date.now().toString().slice(-8);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        product.barcode = `${timestamp}${random}`;
        await product.save();
      }
      results.push({
        id: product._id,
        name: product.name,
        barcode: product.barcode
      });
    }
    
    res.json({
      success: true,
      data: results
    });
  })
);

module.exports = router;
