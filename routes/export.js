const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const Company = require('../models/Company');
const StockIn = require('../models/StockIn');
const StockOut = require('../models/StockOut');
const Adjustment = require('../models/Adjustment');
const { authenticate, authorize, managerOrAbove, handleValidationErrors, asyncHandler } = require('../middleware/auth');
const { query, validationResult } = require('express-validator');
const XLSX = require('xlsx');

// @route   GET /api/export/products
// @desc    Export products to Excel
// @access  Manager/Admin
router.get('/products',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const products = await Product.find()
      .populate('category', 'name')
      .populate('supplier', 'firstName lastName')
      .populate('warehouse', 'name')
      .sort({ name: 1 });
    
    const data = products.map(p => ({
      Name: p.name,
      SKU: p.sku || 'N/A',
      Barcode: p.barcode || 'N/A',
      Category: p.category?.name || 'N/A',
      Supplier: p.supplier?.fullName || 'N/A',
      Warehouse: p.warehouse?.name || 'N/A',
      Quantity: p.quantity,
      'Min Stock': p.minStockLevel,
      'Cost Price': p.costPrice,
      'Selling Price': p.sellingPrice,
      'Total Value': p.totalValue,
      'Profit Margin': `${p.profitMargin.toFixed(2)}%`,
      'Mfg Date': p.mfgDate ? new Date(p.mfgDate).toLocaleDateString() : 'N/A',
      'Exp Date': p.expDate ? new Date(p.expDate).toLocaleDateString() : 'N/A',
      Status: p.status,
      'Stock Status': p.stockStatus.replace(/_/g, ' '),
      'Expiry Status': p.expiryStatus.replace(/_/g, ' ')
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=products.xlsx');
    res.send(buffer);
  })
);

// @route   GET /api/export/suppliers
// @desc    Export suppliers to Excel
// @access  Manager/Admin
router.get('/suppliers',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const suppliers = await Supplier.find()
      .populate('company', 'name')
      .sort({ firstName: 1 });
    
    const data = suppliers.map(s => ({
      'First Name': s.firstName,
      'Last Name': s.lastName,
      'Full Name': s.fullName,
      Email: s.email || 'N/A',
      Phone: s.phone || 'N/A',
      Address: s.address || 'N/A',
      Company: s.company?.name || 'N/A',
      'Supply Date': s.supplyDate ? new Date(s.supplyDate).toLocaleDateString() : 'N/A',
      'Agreement Date': s.agreementDate ? new Date(s.agreementDate).toLocaleDateString() : 'N/A',
      'Termination Date': s.terminationDate ? new Date(s.terminationDate).toLocaleDateString() : 'N/A',
      Status: s.isActive ? 'Active' : 'Inactive',
      Notes: s.notes || 'N/A'
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Suppliers');
    
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=suppliers.xlsx');
    res.send(buffer);
  })
);

// @route   GET /api/export/categories
// @desc    Export categories to Excel
// @access  Manager/Admin
router.get('/categories',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const categories = await Company.find().sort({ name: 1 });
    
    const data = categories.map(c => ({
      Name: c.name,
      Description: c.description || 'N/A',
      Status: c.isActive ? 'Active' : 'Inactive',
      'Created At': new Date(c.createdAt).toLocaleDateString()
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Categories');
    
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=categories.xlsx');
    res.send(buffer);
  })
);

// @route   GET /api/export/inventory
// @desc    Export inventory history to Excel
// @access  Manager/Admin
router.get('/inventory',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    
    const filter = {};
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }
    
    const stockIns = await StockIn.find(filter)
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .populate('supplier', 'firstName lastName')
      .sort({ date: -1 });
    
    const stockOuts = await StockOut.find(filter)
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .sort({ date: -1 });
    
    const adjustments = await Adjustment.find(filter)
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .sort({ createdAt: -1 });
    
    const ws1 = XLSX.utils.json_to_sheet(stockIns.map(s => ({
      Type: 'Stock In',
      'Reference #': s.referenceNumber,
      Product: s.product?.name || 'N/A',
      SKU: s.product?.sku || 'N/A',
      Warehouse: s.warehouse?.name || 'N/A',
      Supplier: s.supplier?.fullName || 'N/A',
      Quantity: s.quantity,
      'Unit Price': s.unitPrice,
      'Total Price': s.totalPrice,
      Date: new Date(s.date).toLocaleString()
    })));
    
    const ws2 = XLSX.utils.json_to_sheet(stockOuts.map(s => ({
      Type: 'Stock Out',
      'Invoice #': s.invoiceId,
      Product: s.product?.name || 'N/A',
      SKU: s.product?.sku || 'N/A',
      Warehouse: s.warehouse?.name || 'N/A',
      Customer: s.customerName || 'N/A',
      Quantity: s.quantity,
      'Unit Price': s.unitPrice,
      'Selling Price': s.sellingPrice,
      'Total Price': s.totalPrice,
      'Total Profit': s.totalProfit,
      'Payment Method': s.paymentMethod,
      Date: new Date(s.date).toLocaleString()
    })));
    
    const ws3 = XLSX.utils.json_to_sheet(adjustments.map(a => ({
      Type: 'Adjustment',
      Product: a.product?.name || 'N/A',
      SKU: a.product?.sku || 'N/A',
      Warehouse: a.warehouse?.name || 'N/A',
      'Quantity Change': a.quantityChange,
      'Previous Qty': a.previousQuantity,
      'New Qty': a.newQuantity,
      Reason: a.reason,
      Notes: a.notes || 'N/A',
      Date: new Date(a.createdAt).toLocaleString()
    })));
    
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws1, 'Stock In');
    XLSX.utils.book_append_sheet(wb, ws2, 'Stock Out');
    XLSX.utils.book_append_sheet(wb, ws3, 'Adjustments');
    
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=inventory_history.xlsx');
    res.send(buffer);
  })
);

// @route   GET /api/export/sales
// @desc    Export sales history to Excel
// @access  Manager/Admin
router.get('/sales',
  authenticate,
  managerOrAbove,
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    
    const filter = {};
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    
    const sales = await StockOut.find(filter)
      .populate('product', 'name sku')
      .populate('warehouse', 'name')
      .populate('seller', 'username')
      .sort({ date: -1 });
    
    const data = sales.map(s => ({
      'Invoice #': s.invoiceId,
      Product: s.product?.name || 'N/A',
      SKU: s.product?.sku || 'N/A',
      Warehouse: s.warehouse?.name || 'N/A',
      Customer: s.customerName || 'N/A',
      'Customer Phone': s.customerPhone || 'N/A',
      Quantity: s.quantity,
      'Unit Price': s.unitPrice,
      'Selling Price': s.sellingPrice,
      'Total Price': s.totalPrice,
      'Profit Per Unit': s.profitPerUnit,
      'Total Profit': s.totalProfit,
      'Payment Method': s.paymentMethod,
      Seller: s.seller?.username || 'N/A',
      Date: new Date(s.date).toLocaleString(),
      Notes: s.notes || 'N/A'
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sales');
    
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=sales.xlsx');
    res.send(buffer);
  })
);

module.exports = router;
