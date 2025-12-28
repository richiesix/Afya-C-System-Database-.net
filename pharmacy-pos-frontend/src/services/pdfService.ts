import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SalesReport, InventoryReport } from '../types';

export class PDFService {
  static generateSalesReport(report: SalesReport, startDate: string, endDate: string) {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('Afya Club POS - Sales Report', 20, 20);
    
    doc.setFontSize(12);
    doc.text(`Period: ${startDate} to ${endDate}`, 20, 35);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 45);
    
    // Summary
    doc.setFontSize(14);
    doc.text('Summary', 20, 65);
    
    doc.setFontSize(10);
    doc.text(`Total Sales: $${report.totalSales.toFixed(2)}`, 20, 80);
    doc.text(`Total Transactions: ${report.totalTransactions}`, 20, 90);
    doc.text(`Average Transaction: $${report.averageTransactionValue.toFixed(2)}`, 20, 100);
    
    // Top Products Table
    if (report.topProducts.length > 0) {
      doc.setFontSize(14);
      doc.text('Top Products', 20, 120);
      
      const topProductsData = report.topProducts.map(product => [
        product.productName,
        product.quantitySold.toString(),
        `$${product.totalRevenue.toFixed(2)}`
      ]);
      
      autoTable(doc, {
        startY: 130,
        head: [['Product', 'Quantity Sold', 'Revenue']],
        body: topProductsData,
        theme: 'grid',
        headStyles: { fillColor: [66, 139, 202] }
      });
    }
    
    // Daily Sales Table
    if (report.dailySales.length > 0) {
      const dailySalesData = report.dailySales.map(day => [
        new Date(day.date).toLocaleDateString(),
        `$${day.totalSales.toFixed(2)}`,
        day.transactionCount.toString()
      ]);
      
      autoTable(doc, {
        startY: 200,
        head: [['Date', 'Sales', 'Transactions']],
        body: dailySalesData,
        theme: 'grid',
        headStyles: { fillColor: [66, 139, 202] }
      });
    }
    
    return doc;
  }
  
  static generateInventoryReport(report: InventoryReport) {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('Afya Club POS - Inventory Report', 20, 20);
    
    doc.setFontSize(12);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 35);
    
    // Summary
    doc.setFontSize(14);
    doc.text('Summary', 20, 55);
    
    doc.setFontSize(10);
    doc.text(`Total Products: ${report.totalProducts}`, 20, 70);
    doc.text(`Total Value: $${report.totalInventoryValue.toFixed(2)}`, 20, 80);
    doc.text(`Low Stock Items: ${report.lowStockCount}`, 20, 90);
    doc.text(`Expiring Soon: ${report.expiringCount}`, 20, 100);
    
    // Low Stock Products
    if (report.lowStockProducts.length > 0) {
      doc.setFontSize(14);
      doc.text('Low Stock Alert', 20, 120);
      
      const lowStockData = report.lowStockProducts.map(product => [
        product.productName,
        product.batchNo,
        product.currentStock.toString(),
        product.minimumStock.toString(),
        `$${product.totalValue.toFixed(2)}`
      ]);
      
      autoTable(doc, {
        startY: 130,
        head: [['Product', 'Batch', 'Current', 'Minimum', 'Value']],
        body: lowStockData,
        theme: 'grid',
        headStyles: { fillColor: [220, 53, 69] }
      });
    }
    
    // Expiring Products
    if (report.expiringProducts.length > 0) {
      const expiringData = report.expiringProducts.map(product => [
        product.productName,
        product.batchNo,
        new Date(product.expiryDate).toLocaleDateString(),
        `${product.daysUntilExpiry} days`,
        `$${product.totalValue.toFixed(2)}`
      ]);
      
      autoTable(doc, {
        startY: 130,
        head: [['Product', 'Batch', 'Expiry Date', 'Days Left', 'Value']],
        body: expiringData,
        theme: 'grid',
        headStyles: { fillColor: [255, 193, 7] }
      });
    }
    
    return doc;
  }
  
  static downloadPDF(doc: jsPDF, filename: string) {
    doc.save(filename);
  }
  
  static printPDF(doc: jsPDF) {
    const pdfBlob = doc.output('blob');
    const pdfUrl = URL.createObjectURL(pdfBlob);
    
    const printWindow = window.open(pdfUrl);
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.print();
      };
    }
  }
} 