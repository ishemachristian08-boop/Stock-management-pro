const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class PDFGenerator {
  constructor() {
    this.margin = 50;
    this.pageWidth = 595.28; // A4 width in points
    this.pageHeight = 841.89; // A4 height in points
  }

  // Generate inventory report
  async generateInventoryReport(products, companyInfo = {}) {
    const doc = new PDFDocument({ margin: this.margin });
    const chunks = [];
    
    doc.on('data', chunk => chunks.push(chunk));
    
    return new Promise((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
      // Header
      this.addHeader(doc, 'Inventory Report', companyInfo);
      
      // Summary
      const totalValue = products.reduce((acc, p) => acc + (p.quantity * p.costPrice), 0);
      const totalItems = products.reduce((acc, p) => acc + p.quantity, 0);
      
      doc.text(`Total Products: ${products.length}`, { continued: false });
      doc.text(`Total Items: ${totalItems}`, { continued: false });
      doc.text(`Total Value: $${totalValue.toFixed(2)}`, { continued: false });
      doc.moveDown();
      
      // Table header
      const tableTop = doc.y;
      const colWidths = [200, 80, 80, 80, 100];
      const headers = ['Product', 'Category', 'Quantity', 'Unit Price', 'Total Value'];
      
      this.drawTableRow(doc, headers, colWidths, tableTop, true);
      
      // Table rows
      let yPos = tableTop + 25;
      products.forEach((product, index) => {
        if (yPos > this.pageHeight - 100) {
          doc.addPage();
          yPos = this.margin;
          this.drawTableRow(doc, headers, colWidths, yPos, true);
          yPos += 25;
        }
        
        const row = [
          product.name,
          product.category?.name || 'N/A',
          product.quantity.toString(),
          `$${product.costPrice.toFixed(2)}`,
          `$${(product.quantity * product.costPrice).toFixed(2)}`
        ];
        
        this.drawTableRow(doc, row, colWidths, yPos, false, index % 2 === 0);
        yPos += 25;
      });
      
      // Footer
      this.addFooter(doc);
      doc.end();
    });
  }

  // Generate sales report
  async generateSalesReport(sales, companyInfo = {}) {
    const doc = new PDFDocument({ margin: this.margin });
    const chunks = [];
    
    doc.on('data', chunk => chunks.push(chunk));
    
    return new Promise((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
      this.addHeader(doc, 'Sales Report', companyInfo);
      
      const totalSales = sales.reduce((acc, s) => acc + s.totalPrice, 0);
      const totalProfit = sales.reduce((acc, s) => acc + s.totalProfit, 0);
      
      doc.text(`Total Orders: ${sales.length}`, { continued: false });
      doc.text(`Total Sales: $${totalSales.toFixed(2)}`, { continued: false });
      doc.text(`Total Profit: $${totalProfit.toFixed(2)}`, { continued: false });
      doc.moveDown();
      
      const tableTop = doc.y;
      const colWidths = [150, 100, 70, 80, 80, 80];
      const headers = ['Invoice', 'Product', 'Qty', 'Unit Price', 'Total', 'Profit'];
      
      this.drawTableRow(doc, headers, colWidths, tableTop, true);
      
      let yPos = tableTop + 25;
      sales.forEach((sale, index) => {
        if (yPos > this.pageHeight - 100) {
          doc.addPage();
          yPos = this.margin;
          this.drawTableRow(doc, headers, colWidths, yPos, true);
          yPos += 25;
        }
        
        const row = [
          sale.invoiceId,
          sale.product?.name || 'N/A',
          sale.quantity.toString(),
          `$${sale.unitPrice.toFixed(2)}`,
          `$${sale.totalPrice.toFixed(2)}`,
          `$${sale.totalProfit.toFixed(2)}`
        ];
        
        this.drawTableRow(doc, row, colWidths, yPos, false, index % 2 === 0);
        yPos += 25;
      });
      
      this.addFooter(doc);
      doc.end();
    });
  }

  // Generate supplier report
  async generateSupplierReport(suppliers, companyInfo = {}) {
    const doc = new PDFDocument({ margin: this.margin });
    const chunks = [];
    
    doc.on('data', chunk => chunks.push(chunk));
    
    return new Promise((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
      this.addHeader(doc, 'Supplier Report', companyInfo);
      
      doc.text(`Total Suppliers: ${suppliers.length}`, { continued: false });
      doc.moveDown();
      
      const tableTop = doc.y;
      const colWidths = [150, 150, 120, 100];
      const headers = ['Name', 'Email', 'Phone', 'Company'];
      
      this.drawTableRow(doc, headers, colWidths, tableTop, true);
      
      let yPos = tableTop + 25;
      suppliers.forEach((supplier, index) => {
        if (yPos > this.pageHeight - 100) {
          doc.addPage();
          yPos = this.margin;
          this.drawTableRow(doc, headers, colWidths, yPos, true);
          yPos += 25;
        }
        
        const row = [
          supplier.fullName,
          supplier.email || 'N/A',
          supplier.phone || 'N/A',
          supplier.company?.name || 'N/A'
        ];
        
        this.drawTableRow(doc, row, colWidths, yPos, false, index % 2 === 0);
        yPos += 25;
      });
      
      this.addFooter(doc);
      doc.end();
    });
  }

  // Generate low stock report
  async generateLowStockReport(products, companyInfo = {}) {
    const doc = new PDFDocument({ margin: this.margin });
    const chunks = [];
    
    doc.on('data', chunk => chunks.push(chunk));
    
    return new Promise((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
      this.addHeader(doc, 'Low Stock Report', companyInfo);
      
      doc.text(`Products Requiring Attention: ${products.length}`, { continued: false });
      doc.moveDown();
      
      const tableTop = doc.y;
      const colWidths = [180, 100, 80, 80, 100];
      const headers = ['Product', 'Category', 'Current', 'Min Level', 'Status'];
      
      this.drawTableRow(doc, headers, colWidths, tableTop, true);
      
      let yPos = tableTop + 25;
      products.forEach((product, index) => {
        if (yPos > this.pageHeight - 100) {
          doc.addPage();
          yPos = this.margin;
          this.drawTableRow(doc, headers, colWidths, yPos, true);
          yPos += 25;
        }
        
        const status = product.quantity === 0 ? 'OUT OF STOCK' : 'LOW STOCK';
        const row = [
          product.name,
          product.category?.name || 'N/A',
          product.quantity.toString(),
          product.minStockLevel.toString(),
          status
        ];
        
        this.drawTableRow(doc, row, colWidths, yPos, false, index % 2 === 0);
        yPos += 25;
      });
      
      this.addFooter(doc);
      doc.end();
    });
  }

  addHeader(doc, title, companyInfo) {
    // Company name
    doc.fontSize(20).font('Helvetica-Bold').text(companyInfo.name || 'Stock Management Pro', { align: 'center' });
    doc.moveDown(0.5);
    
    // Report title
    doc.fontSize(16).text(title, { align: 'center' });
    doc.moveDown(0.5);
    
    // Date
    doc.fontSize(10).font('Helvetica').text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(1);
    
    // Line separator
    doc.moveTo(this.margin, doc.y).lineTo(this.pageWidth - this.margin, doc.y).stroke();
    doc.moveDown(1);
  }

  addFooter(doc) {
    const footerY = this.pageHeight - 30;
    doc.fontSize(8).font('Helvetica').text(
      `Page ${doc.bufferedPageRange().start + 1}`,
      this.margin,
      footerY,
      { align: 'center' }
    );
    doc.text('Stock Management Pro', this.pageWidth - this.margin - 100, footerY, { align: 'right' });
  }

  drawTableRow(doc, cells, widths, y, isHeader = false, alternate = false) {
    let x = this.margin;
    
    // Background
    if (alternate) {
      doc.rect(this.margin, y, widths.reduce((a, b) => a + b, 0), 20).fill('#f5f5f5');
    }
    
    if (isHeader) {
      doc.rect(this.margin, y, widths.reduce((a, b) => a + b, 0), 20).fill('#3b82f6');
      doc.fillColor('#ffffff');
    } else {
      doc.fillColor('#000000');
    }
    
    cells.forEach((cell, i) => {
      doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica')
         .fontSize(9)
         .text(cell, x + 5, y + 5, { width: widths[i] - 10, height: 15 });
      x += widths[i];
    });
    
    // Border
    doc.rect(this.margin, y, widths.reduce((a, b) => a + b, 0), 20).lineWidth(0.5).stroke('#e5e7eb');
  }
}

module.exports = new PDFGenerator();
