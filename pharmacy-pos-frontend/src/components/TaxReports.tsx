import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import accountingService, { TaxReport } from '../services/accountingService';
const TaxReports: React.FC = () => {
  const { user } = useAuth();
  const [taxReports, setTaxReports] = useState<TaxReport[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('current');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'calculations' | 'deductions' | 'filing'>('overview');
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    loadTaxReports();
  }, [selectedPeriod, dateRange]);

  const loadTaxReports = async () => {
    try {
      setLoading(true);
      const reports = await accountingService.getTaxReport(selectedPeriod);
      setTaxReports(Array.isArray(reports) ? reports : [reports]);
    } catch (error) {
      console.error('Error loading tax reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    const formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount));
    
    return `Tsh ${formattedNumber}`;
  };

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const exportTaxReport = async (format: 'pdf' | 'excel' | 'csv') => {
    try {
      const blob = await accountingService.exportReport('tax-report', format, {
        period: selectedPeriod,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tax-report-${selectedPeriod}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting tax report:', error);
    }
  };

  const periods = [
    { value: 'current', label: 'Current Year' },
    { value: 'previous', label: 'Previous Year' },
    { value: 'quarterly', label: 'Quarterly' },
    { value: 'monthly', label: 'Monthly' }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
    );
  }

  const currentReport = taxReports[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Tax Reports</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-2">Tax calculations, deductions, and filing information</p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              >
                {periods.map(period => (
                  <option key={period.value} value={period.value}>
                    {period.label}
                  </option>
                ))}
              </select>
              <div className="flex space-x-2">
                <button
                  onClick={() => exportTaxReport('pdf')}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  📄 Export PDF
                </button>
                <button
                  onClick={() => exportTaxReport('excel')}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  📊 Export Excel
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6">
          <nav className="flex space-x-8 border-b border-gray-200 dark:border-gray-700">
            {[
              { id: 'overview', label: 'Overview', icon: '📊' },
              { id: 'calculations', label: 'Tax Calculations', icon: '🧮' },
              { id: 'deductions', label: 'Deductions', icon: '💰' },
              { id: 'filing', label: 'Filing Info', icon: '📋' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && currentReport && (
          <div className="space-y-6">
            {/* Tax Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                      <span className="text-green-600 dark:text-green-400 text-lg">💰</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Revenue</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(currentReport.totalRevenue)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center">
                      <span className="text-red-600 dark:text-red-400 text-lg">💸</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Expenses</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(currentReport.totalExpenses)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                      <span className="text-blue-600 dark:text-blue-400 text-lg">📈</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Taxable Income</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(currentReport.taxableIncome)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                      <span className="text-purple-600 dark:text-purple-400 text-lg">🏛️</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Net Tax Due</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(currentReport.netTax)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tax Rate Information */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Tax Rate Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Tax Rate</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {formatPercentage(currentReport.taxRate)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Gross Tax Amount</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {formatCurrency(currentReport.taxAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Deductions</p>
                  <p className="text-2xl font-semibold text-green-600 dark:text-green-400">
                    {formatCurrency(currentReport.deductions)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'calculations' && currentReport && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Tax Calculation Breakdown</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-gray-600 dark:text-gray-400">Total Revenue</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {formatCurrency(currentReport.totalRevenue)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-gray-600 dark:text-gray-400">Total Expenses</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    -{formatCurrency(currentReport.totalExpenses)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-gray-600 dark:text-gray-400">Taxable Income</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {formatCurrency(currentReport.taxableIncome)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-gray-600 dark:text-gray-400">Tax Rate</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {formatPercentage(currentReport.taxRate)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-gray-600 dark:text-gray-400">Gross Tax</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {formatCurrency(currentReport.taxAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-gray-600 dark:text-gray-400">Deductions</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">
                    -{formatCurrency(currentReport.deductions)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg px-4">
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">Net Tax Due</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 text-lg">
                    {formatCurrency(currentReport.netTax)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'deductions' && currentReport && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Deductions Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-gray-600 dark:text-gray-400">Total Deductions</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">
                    {formatCurrency(currentReport.deductions)}
                  </span>
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  <p>Deductions include business expenses, depreciation, and other allowable deductions.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'filing' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Tax Filing Information</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">Important Dates</h4>
                    <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                      <li>• Quarterly payments due: 15th of April, June, September, January</li>
                      <li>• Annual return due: March 15th</li>
                      <li>• Extension deadline: September 15th</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">Required Documents</h4>
                    <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                      <li>• Income statements</li>
                      <li>• Expense records</li>
                      <li>• Receipts and invoices</li>
                      <li>• Bank statements</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
  );
};

export default TaxReports; 