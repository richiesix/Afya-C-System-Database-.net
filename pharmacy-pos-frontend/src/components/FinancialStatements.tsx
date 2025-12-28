import React, { useState, useEffect } from 'react';
import accountingService, { FinancialStatement } from '../services/accountingService';

const FinancialStatements: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'income' | 'balance' | 'cashflow'>('income');
  const [incomeStatement, setIncomeStatement] = useState<FinancialStatement | null>(null);
  const [balanceSheet, setBalanceSheet] = useState<FinancialStatement | null>(null);
  const [cashFlowStatement, setCashFlowStatement] = useState<FinancialStatement | null>(null);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [balanceSheetDate, setBalanceSheetDate] = useState(new Date().toISOString().split('T')[0]);

  const loadIncomeStatement = async () => {
    try {
      setLoading(true);
      const data = await accountingService.getIncomeStatement(startDate, endDate);
      setIncomeStatement(data);
    } catch (error) {
      console.error('Error loading income statement:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBalanceSheet = async () => {
    try {
      setLoading(true);
      const data = await accountingService.getBalanceSheet(balanceSheetDate);
      setBalanceSheet(data);
    } catch (error) {
      console.error('Error loading balance sheet:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCashFlowStatement = async () => {
    try {
      setLoading(true);
      const data = await accountingService.getCashFlowStatement(startDate, endDate);
      setCashFlowStatement(data);
    } catch (error) {
      console.error('Error loading cash flow statement:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: 'income' | 'balance' | 'cashflow') => {
    setActiveTab(tab);
    if (tab === 'income' && !incomeStatement) {
      loadIncomeStatement();
    } else if (tab === 'balance' && !balanceSheet) {
      loadBalanceSheet();
    } else if (tab === 'cashflow' && !cashFlowStatement) {
      loadCashFlowStatement();
    }
  };

  const formatCurrency = (amount: number) => {
    const formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount));
    
    return `Tsh ${formattedNumber}`;
  };

  const formatPercentage = (value: number, total: number) => {
    if (total === 0) return '0%';
    return `${((value / total) * 100).toFixed(1)}%`;
  };

  const exportStatement = async (type: string, format: 'pdf' | 'excel' | 'csv') => {
    try {
      const filters = activeTab === 'balance' 
        ? { date: balanceSheetDate }
        : { startDate, endDate };
      
      const blob = await accountingService.exportReport(type, format, filters);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-statement.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting statement:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Financial Statements</h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Generate and view financial reports
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <select
                  value="pdf"
                  onChange={(e) => exportStatement(activeTab, e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="pdf">Export PDF</option>
                  <option value="excel">Export Excel</option>
                  <option value="csv">Export CSV</option>
                </select>
                <button
                  onClick={() => {
                    if (activeTab === 'income') loadIncomeStatement();
                    else if (activeTab === 'balance') loadBalanceSheet();
                    else if (activeTab === 'cashflow') loadCashFlowStatement();
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Date Filters */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeTab !== 'balance' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </>
              )}
              {activeTab === 'balance' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    As of Date
                  </label>
                  <input
                    type="date"
                    value={balanceSheetDate}
                    onChange={(e) => setBalanceSheetDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 mb-6">
            <div className="border-b border-gray-200 dark:border-gray-700">
              <nav className="-mb-px flex space-x-8 px-6">
                <button
                  onClick={() => handleTabChange('income')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'income'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  Income Statement
                </button>
                <button
                  onClick={() => handleTabChange('balance')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'balance'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  Balance Sheet
                </button>
                <button
                  onClick={() => handleTabChange('cashflow')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'cashflow'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  Cash Flow Statement
                </button>
              </nav>
            </div>
          </div>

          {/* Content */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="p-6">
                {activeTab === 'income' && incomeStatement && (
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
                      Income Statement
                    </h2>
                    <p className="text-center text-gray-500 dark:text-gray-400 mb-8">
                      For the period {new Date(startDate).toLocaleDateString()} to {new Date(endDate).toLocaleDateString()}
                    </p>
                    
                    <div className="max-w-2xl mx-auto space-y-6">
                      {/* Revenue */}
                      <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-medium text-gray-900 dark:text-white">Revenue</span>
                          <span className="text-lg font-bold text-green-600 dark:text-green-400">
                            {formatCurrency(incomeStatement.revenue)}
                          </span>
                        </div>
                      </div>

                      {/* Expenses */}
                      <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-medium text-gray-900 dark:text-white">Expenses</span>
                          <span className="text-lg font-bold text-red-600 dark:text-red-400">
                            ({formatCurrency(incomeStatement.expenses)})
                          </span>
                        </div>
                      </div>

                      {/* Gross Profit */}
                      <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-semibold text-gray-900 dark:text-white">Gross Profit</span>
                          <span className={`text-lg font-bold ${incomeStatement.grossProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {formatCurrency(incomeStatement.grossProfit)}
                          </span>
                        </div>
                      </div>

                      {/* Net Income */}
                      <div className="pt-4">
                        <div className="flex justify-between items-center">
                          <span className="text-xl font-bold text-gray-900 dark:text-white">Net Income</span>
                          <span className={`text-xl font-bold ${incomeStatement.netIncome >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {formatCurrency(incomeStatement.netIncome)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'balance' && balanceSheet && (
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
                      Balance Sheet
                    </h2>
                    <p className="text-center text-gray-500 dark:text-gray-400 mb-8">
                      As of {new Date(balanceSheetDate).toLocaleDateString()}
                    </p>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Assets */}
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Assets</h3>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-700 dark:text-gray-300">Total Assets</span>
                            <span className="font-semibold text-green-600 dark:text-green-400">
                              {formatCurrency(balanceSheet.totalAssets)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Liabilities & Equity */}
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Liabilities & Equity</h3>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-700 dark:text-gray-300">Total Liabilities</span>
                            <span className="font-semibold text-red-600 dark:text-red-400">
                              {formatCurrency(balanceSheet.totalLiabilities)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-700 dark:text-gray-300">Total Equity</span>
                            <span className="font-semibold text-blue-600 dark:text-blue-400">
                              {formatCurrency(balanceSheet.totalEquity)}
                            </span>
                          </div>
                          <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-gray-900 dark:text-white">Total Liabilities & Equity</span>
                              <span className="font-bold text-gray-900 dark:text-white">
                                {formatCurrency(balanceSheet.totalLiabilities + balanceSheet.totalEquity)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'cashflow' && cashFlowStatement && (
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
                      Cash Flow Statement
                    </h2>
                    <p className="text-center text-gray-500 dark:text-gray-400 mb-8">
                      For the period {new Date(startDate).toLocaleDateString()} to {new Date(endDate).toLocaleDateString()}
                    </p>
                    
                    <div className="max-w-2xl mx-auto space-y-6">
                      {/* Operating Activities */}
                      <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Operating Activities</h3>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-700 dark:text-gray-300">Net Cash from Operations</span>
                          <span className={`font-semibold ${cashFlowStatement.cashFlow.operating >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {formatCurrency(cashFlowStatement.cashFlow.operating)}
                          </span>
                        </div>
                      </div>

                      {/* Investing Activities */}
                      <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Investing Activities</h3>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-700 dark:text-gray-300">Net Cash from Investing</span>
                          <span className={`font-semibold ${cashFlowStatement.cashFlow.investing >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {formatCurrency(cashFlowStatement.cashFlow.investing)}
                          </span>
                        </div>
                      </div>

                      {/* Financing Activities */}
                      <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Financing Activities</h3>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-700 dark:text-gray-300">Net Cash from Financing</span>
                          <span className={`font-semibold ${cashFlowStatement.cashFlow.financing >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {formatCurrency(cashFlowStatement.cashFlow.financing)}
                          </span>
                        </div>
                      </div>

                      {/* Net Change */}
                      <div className="pt-4">
                        <div className="flex justify-between items-center">
                          <span className="text-xl font-bold text-gray-900 dark:text-white">Net Change in Cash</span>
                          <span className={`text-xl font-bold ${cashFlowStatement.cashFlow.netChange >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {formatCurrency(cashFlowStatement.cashFlow.netChange)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {!incomeStatement && !balanceSheet && !cashFlowStatement && (
                  <div className="text-center py-12">
                    <div className="text-gray-400 dark:text-gray-500 text-6xl mb-4">📊</div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No financial data available</h3>
                    <p className="text-gray-500 dark:text-gray-400">
                      Click "Refresh" to load the financial statement data.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
  );
};

export default FinancialStatements; 