import React, { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';
import { SalesReport, InventoryReport } from '../types';
import { PDFService } from '../services/pdfService';
import AnalyticsCharts from './AnalyticsCharts';

const Reports: React.FC = () => {

  const [salesReport, setSalesReport] = useState<SalesReport | null>(null);
  const [inventoryReport, setInventoryReport] = useState<InventoryReport | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Set default date range (last 30 days)
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    setEndDate(today.toISOString().split('T')[0]);
    setStartDate(thirtyDaysAgo.toISOString().split('T')[0]);
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const [salesRes, inventoryRes] = await Promise.all([
        apiService.getSalesReport(startDate, endDate),
        apiService.getInventoryReport()
      ]);
      setSalesReport(salesRes);
      setInventoryReport(inventoryRes);
    } catch (error) {
      console.error('Error loading reports:', error);
      setMessage('Error loading reports');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    if (startDate && endDate) {
      loadReports();
    }
  }, [startDate, endDate, loadReports]);

  // Auto-dismiss message after 3 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const exportToPDF = (reportType: 'sales' | 'inventory') => {
    try {
      if (reportType === 'sales' && salesReport) {
        const doc = PDFService.generateSalesReport(salesReport, startDate, endDate);
        PDFService.downloadPDF(doc, `sales-report-${startDate}-to-${endDate}.pdf`);
        setMessage('Sales report exported successfully!');
      } else if (reportType === 'inventory' && inventoryReport) {
        const doc = PDFService.generateInventoryReport(inventoryReport);
        PDFService.downloadPDF(doc, `inventory-report-${new Date().toISOString().split('T')[0]}.pdf`);
        setMessage('Inventory report exported successfully!');
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      setMessage('Error generating PDF report');
    }
  };

  const printReport = (reportType: 'sales' | 'inventory') => {
    try {
      if (reportType === 'sales' && salesReport) {
        const doc = PDFService.generateSalesReport(salesReport, startDate, endDate);
        PDFService.printPDF(doc);
        setMessage('Sales report sent to printer!');
      } else if (reportType === 'inventory' && inventoryReport) {
        const doc = PDFService.generateInventoryReport(inventoryReport);
        PDFService.printPDF(doc);
        setMessage('Inventory report sent to printer!');
      }
    } catch (error) {
      console.error('Error printing report:', error);
      setMessage('Error printing report');
    }
  };

  const formatCurrency = (amount: number) => {
    const formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount));
    
    return `Tsh ${formattedNumber}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h1>
          <p className="text-gray-600 dark:text-gray-400">Generate comprehensive reports and analytics</p>
        </div>

        {message && (
          <div
            className={`mb-4 p-4 rounded-md flex items-center justify-between shadow transition-all duration-300 z-50
              ${message.includes('Error')
                ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200 border border-red-300 dark:border-red-700'
                : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200 border border-blue-300 dark:border-blue-700'}
              fixed top-0 left-0 w-full sm:static sm:w-auto sm:rounded-md sm:mt-0`
            } style={{maxWidth: '100vw'}}>
            <span className="truncate pr-4">{message}</span>
            <button
              onClick={() => setMessage('')}
              className="ml-4 text-lg font-bold focus:outline-none hover:opacity-70"
              aria-label="Close notification"
            >
              ×
            </button>
          </div>
        )}

        {/* Date Range Selector */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8 border border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Report Period</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={loadReports}
                disabled={loading}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Loading...' : 'Generate Reports'}
              </button>
            </div>
          </div>
        </div>

        {/* Analytics Charts */}
        <div className="mb-8">
          <AnalyticsCharts 
            salesReport={salesReport} 
            inventoryReport={inventoryReport} 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sales Report */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Sales Report</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => exportToPDF('sales')}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  📥 Export PDF
                </button>
                <button
                  onClick={() => printReport('sales')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  🖨️ Print
                </button>
              </div>
            </div>

            {salesReport ? (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Sales</h3>
                    <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                      {formatCurrency(salesReport.totalSales)}
                    </p>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-green-600 dark:text-green-400">Transactions</h3>
                    <p className="text-2xl font-bold text-green-900 dark:text-green-100">
                      {salesReport.totalTransactions}
                    </p>
                  </div>
                  <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-purple-600 dark:text-purple-400">Avg. Transaction</h3>
                    <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                      {formatCurrency(salesReport.averageTransactionValue)}
                    </p>
                  </div>
                </div>

                {/* Daily Sales Table */}
                <div>
                  <h3 className="text-lg font-medium mb-3 text-gray-900 dark:text-white">Daily Sales</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Sales</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Transactions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {salesReport.dailySales.map((day, index) => (
                          <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{formatDate(day.date)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{formatCurrency(day.totalSales)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{day.transactionCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Top Products */}
                <div>
                  <h3 className="text-lg font-medium mb-3 text-gray-900 dark:text-white">Top Products</h3>
                  <div className="space-y-2">
                    {salesReport.topProducts.map((product, index) => (
                      <div key={index} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{product.productName}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Qty: {product.quantitySold}</p>
                        </div>
                        <p className="font-semibold text-gray-900 dark:text-white">{formatCurrency(product.totalRevenue)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No sales data available for the selected period</p>
            )}
          </div>

          {/* Inventory Report */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Inventory Report</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => exportToPDF('inventory')}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  📥 Export PDF
                </button>
                <button
                  onClick={() => printReport('inventory')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  🖨️ Print
                </button>
              </div>
            </div>

            {inventoryReport ? (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Products</h3>
                    <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                      {inventoryReport.totalProducts}
                    </p>
                  </div>
                  <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-red-600 dark:text-red-400">Low Stock</h3>
                    <p className="text-2xl font-bold text-red-900 dark:text-red-100">
                      {inventoryReport.lowStockCount}
                    </p>
                  </div>
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                    <h3 className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Expiring Soon</h3>
                    <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
                      {inventoryReport.expiringCount}
                    </p>
                  </div>
                </div>

                {/* Low Stock Products */}
                <div>
                  <h3 className="text-lg font-medium mb-3 text-gray-900 dark:text-white">Low Stock Products</h3>
                  <div className="space-y-2">
                    {inventoryReport.lowStockProducts.map((product, index) => (
                      <div key={index} className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{product.productName}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">Batch: {product.batchNo}</p>
                            <p className="text-sm text-red-600 dark:text-red-400">
                              Stock: {product.currentStock} / {product.minimumStock}
                            </p>
                          </div>
                          <p className="font-semibold text-gray-900 dark:text-white">{formatCurrency(product.totalValue)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Expiring Products */}
                <div>
                  <h3 className="text-lg font-medium mb-3 text-gray-900 dark:text-white">Expiring Soon</h3>
                  <div className="space-y-2">
                    {inventoryReport.expiringProducts.map((product, index) => (
                      <div key={index} className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{product.productName}</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">Batch: {product.batchNo}</p>
                            <p className="text-sm text-yellow-600 dark:text-yellow-400">
                              Expires: {formatDate(product.expiryDate)} ({product.daysUntilExpiry} days)
                            </p>
                          </div>
                          <p className="font-semibold text-gray-900 dark:text-white">{formatCurrency(product.totalValue)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">No inventory data available</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports; 