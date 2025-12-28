import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import accountingService, { FinancialStatement, TrialBalance } from '../services/accountingService';
import ResponsiveLayout from './ResponsiveLayout';

const AccountingDashboard: React.FC = () => {
  const { user } = useAuth();
  const [financialData, setFinancialData] = useState<FinancialStatement | null>(null);
  const [trialBalance, setTrialBalance] = useState<TrialBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('current');

  useEffect(() => {
    loadDashboardData();
  }, [selectedPeriod]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const currentDate = new Date();
      const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0];
      const endDate = currentDate.toISOString().split('T')[0];

      const [financial, trial] = await Promise.all([
        accountingService.getIncomeStatement(startDate, endDate),
        accountingService.getTrialBalance(endDate)
      ]);

      setFinancialData(financial);
      setTrialBalance(trial);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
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

  const getAccountTypeColor = (type: string) => {
    const colors = {
      'Asset': 'text-green-600',
      'Liability': 'text-red-600',
      'Equity': 'text-blue-600',
      'Revenue': 'text-purple-600',
      'Expense': 'text-orange-600'
    };
    return colors[type as keyof typeof colors] || 'text-gray-600';
  };

  const accountingModules = [
    {
      title: 'Chart of Accounts',
      description: 'Manage account structure and hierarchy',
      icon: '📊',
      path: '/accounting/chart-of-accounts',
      color: 'bg-blue-500 hover:bg-blue-600'
    },
    {
      title: 'Journal Entries',
      description: 'Create and manage journal entries',
      icon: '📝',
      path: '/accounting/journal-entries',
      color: 'bg-green-500 hover:bg-green-600'
    },
    {
      title: 'General Ledger',
      description: 'View detailed account transactions',
      icon: '📋',
      path: '/accounting/general-ledger',
      color: 'bg-purple-500 hover:bg-purple-600'
    },
    {
      title: 'Trial Balance',
      description: 'Review account balances and totals',
      icon: '⚖️',
      path: '/accounting/trial-balance',
      color: 'bg-orange-500 hover:bg-orange-600'
    },
    {
      title: 'Financial Statements',
      description: 'Generate income statement and balance sheet',
      icon: '📈',
      path: '/accounting/financial-statements',
      color: 'bg-indigo-500 hover:bg-indigo-600'
    },
    {
      title: 'Account Reconciliation',
      description: 'Reconcile bank and credit card accounts',
      icon: '🔄',
      path: '/accounting/reconciliation',
      color: 'bg-teal-500 hover:bg-teal-600'
    },
    {
      title: 'Tax Reports',
      description: 'Generate tax reports and calculations',
      icon: '💰',
      path: '/accounting/tax-reports',
      color: 'bg-red-500 hover:bg-red-600'
    },
    {
      title: 'Audit Trail',
      description: 'Track all accounting activities',
      icon: '🔍',
      path: '/accounting/audit-trail',
      color: 'bg-gray-500 hover:bg-gray-600'
    }
  ];

  if (loading) {
    return (
      <ResponsiveLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Accounting Dashboard</h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Welcome back, {user?.username}. Here's your financial overview.
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="current">Current Month</option>
                  <option value="previous">Previous Month</option>
                  <option value="quarter">Current Quarter</option>
                  <option value="year">Current Year</option>
                </select>
                <button
                  onClick={loadDashboardData}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Financial Overview Cards */}
          {financialData && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                      <span className="text-green-600 dark:text-green-400 text-lg">💰</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Revenue</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {formatCurrency(financialData.revenue)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center">
                      <span className="text-red-600 dark:text-red-400 text-lg">📉</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Expenses</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {formatCurrency(financialData.expenses)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                      <span className="text-blue-600 dark:text-blue-400 text-lg">📊</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Net Income</p>
                    <p className={`text-2xl font-bold ${financialData.netIncome >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                      {formatCurrency(financialData.netIncome)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                      <span className="text-purple-600 dark:text-purple-400 text-lg">🏦</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Assets</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {formatCurrency(financialData.totalAssets)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Accounting Modules Grid */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Accounting Modules</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {accountingModules.map((module) => (
                <Link
                  key={module.path}
                  to={module.path}
                  className="group block bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-all duration-200"
                >
                  <div className="flex items-center mb-4">
                    <div className={`w-12 h-12 ${module.color} rounded-lg flex items-center justify-center text-white text-2xl group-hover:scale-110 transition-transform duration-200`}>
                      {module.icon}
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {module.title}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {module.description}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent Trial Balance */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Account Balances</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Account
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Debit Balance
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Credit Balance
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Net Balance
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {trialBalance.slice(0, 10).map((account) => (
                    <tr key={account.accountId} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {account.accountName}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {account.accountCode}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getAccountTypeColor(account.accountType)}`}>
                          {account.accountType}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900 dark:text-white">
                        {formatCurrency(account.debitBalance)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900 dark:text-white">
                        {formatCurrency(account.creditBalance)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <span className={account.netBalance >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                          {formatCurrency(account.netBalance)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700">
              <Link
                to="/accounting/trial-balance"
                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-medium"
              >
                View Full Trial Balance →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
};

export default AccountingDashboard; 