import React, { useState, useEffect } from 'react';
import accountingService, { TrialBalance as TrialBalanceType } from '../services/accountingService';

interface TrialBalanceAnalysis {
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
  workingCapital: number;
  currentRatio: number;
  debtToEquityRatio: number;
  returnOnAssets: number;
  returnOnEquity: number;
}

interface AccountGroup {
  type: string;
  accounts: TrialBalanceType[];
  totalDebit: number;
  totalCredit: number;
  totalNet: number;
}

const TrialBalance: React.FC = () => {
  const [trialBalance, setTrialBalance] = useState<TrialBalanceType[]>([]);
  const [comparativeTrialBalance, setComparativeTrialBalance] = useState<TrialBalanceType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [comparativeDate, setComparativeDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth() - 1, new Date().getDate()).toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [showComparative, setShowComparative] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(true);
  const [groupedAccounts, setGroupedAccounts] = useState<AccountGroup[]>([]);
  const [analysis, setAnalysis] = useState<TrialBalanceAnalysis | null>(null);
  const [sortBy, setSortBy] = useState<'code' | 'name' | 'type' | 'debit' | 'credit' | 'net'>('code');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [showZeroBalances, setShowZeroBalances] = useState(false);
  const [showInactiveAccounts, setShowInactiveAccounts] = useState(false);

  useEffect(() => {
    loadTrialBalance();
  }, [selectedDate, comparativeDate]);

  useEffect(() => {
    if (trialBalance.length > 0) {
      processTrialBalanceData();
    }
  }, [trialBalance, filterType, searchTerm, showZeroBalances, sortBy, sortOrder]);

  const loadTrialBalance = async () => {
    try {
      setLoading(true);
      const [currentData, comparativeData] = await Promise.all([
        accountingService.getTrialBalance(selectedDate),
        showComparative ? accountingService.getTrialBalance(comparativeDate) : []
      ]);
      setTrialBalance(currentData);
      setComparativeTrialBalance(comparativeData);
    } catch (error) {
      console.error('Error loading trial balance:', error);
    } finally {
      setLoading(false);
    }
  };

  const processTrialBalanceData = () => {
    let filteredData = trialBalance.filter(account => {
      const matchesSearch = account.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           account.accountCode.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'all' || account.accountType === filterType;
      const hasBalance = showZeroBalances || Math.abs(account.netBalance) > 0.01;
      return matchesSearch && matchesType && hasBalance;
    });

    // Sort data
    filteredData.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'code':
          aValue = a.accountCode;
          bValue = b.accountCode;
          break;
        case 'name':
          aValue = a.accountName;
          bValue = b.accountName;
          break;
        case 'type':
          aValue = a.accountType;
          bValue = b.accountType;
          break;
        case 'debit':
          aValue = a.debitBalance;
          bValue = b.debitBalance;
          break;
        case 'credit':
          aValue = a.creditBalance;
          bValue = b.creditBalance;
          break;
        case 'net':
          aValue = Math.abs(a.netBalance);
          bValue = Math.abs(b.netBalance);
          break;
        default:
          aValue = a.accountCode;
          bValue = b.accountCode;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    // Group accounts by type
    const grouped = filteredData.reduce((groups: AccountGroup[], account) => {
      const existingGroup = groups.find(g => g.type === account.accountType);
      if (existingGroup) {
        existingGroup.accounts.push(account);
        existingGroup.totalDebit += account.debitBalance;
        existingGroup.totalCredit += account.creditBalance;
        existingGroup.totalNet += account.netBalance;
      } else {
        groups.push({
          type: account.accountType,
          accounts: [account],
          totalDebit: account.debitBalance,
          totalCredit: account.creditBalance,
          totalNet: account.netBalance
        });
      }
      return groups;
    }, []);

    setGroupedAccounts(grouped);
    calculateAnalysis(filteredData);
  };

  const calculateAnalysis = (data: TrialBalanceType[]) => {
    const totalAssets = data.filter(a => a.accountType === 'Asset').reduce((sum, a) => sum + a.netBalance, 0);
    const totalLiabilities = data.filter(a => a.accountType === 'Liability').reduce((sum, a) => sum + Math.abs(a.netBalance), 0);
    const totalEquity = data.filter(a => a.accountType === 'Equity').reduce((sum, a) => sum + a.netBalance, 0);
    const totalRevenue = data.filter(a => a.accountType === 'Revenue').reduce((sum, a) => sum + Math.abs(a.netBalance), 0);
    const totalExpenses = data.filter(a => a.accountType === 'Expense').reduce((sum, a) => sum + a.netBalance, 0);
    const netIncome = totalRevenue - totalExpenses;

    // Calculate current assets and liabilities for working capital
    const currentAssets = data.filter(a => a.accountType === 'Asset' && a.accountName.toLowerCase().includes('current')).reduce((sum, a) => sum + a.netBalance, 0);
    const currentLiabilities = data.filter(a => a.accountType === 'Liability' && a.accountName.toLowerCase().includes('current')).reduce((sum, a) => sum + Math.abs(a.netBalance), 0);
    const workingCapital = currentAssets - currentLiabilities;

    setAnalysis({
      totalAssets,
      totalLiabilities,
      totalEquity,
      totalRevenue,
      totalExpenses,
      netIncome,
      workingCapital,
      currentRatio: currentLiabilities > 0 ? currentAssets / currentLiabilities : 0,
      debtToEquityRatio: totalEquity > 0 ? totalLiabilities / totalEquity : 0,
      returnOnAssets: totalAssets > 0 ? (netIncome / totalAssets) * 100 : 0,
      returnOnEquity: totalEquity > 0 ? (netIncome / totalEquity) * 100 : 0
    });
  };

  const formatCurrency = (amount: number) => {
    const formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount));
    
    return `Tsh ${formattedNumber}`;
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(2)}%`;
  };

  const getAccountTypeColor = (type: string) => {
    const colors = {
      'Asset': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
      'Liability': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
      'Equity': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
      'Revenue': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
      'Expense': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300'
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getAccountTypeIcon = (type: string) => {
    const icons = {
      'Asset': '💰',
      'Liability': '📋',
      'Equity': '🏦',
      'Revenue': '📈',
      'Expense': '📉'
    };
    return icons[type as keyof typeof icons] || '📊';
  };

  const getChangeIndicator = (current: number, previous: number) => {
    if (Math.abs(current - previous) < 0.01) return 'text-gray-500';
    return current > previous ? 'text-green-600' : 'text-red-600';
  };

  const getChangeIcon = (current: number, previous: number) => {
    if (Math.abs(current - previous) < 0.01) return '→';
    return current > previous ? '↗' : '↘';
  };

  const exportTrialBalance = async (format: 'pdf' | 'excel' | 'csv') => {
    try {
      const blob = await accountingService.exportReport('trial-balance', format, {
        date: selectedDate,
        comparativeDate: showComparative ? comparativeDate : undefined
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trial-balance-${selectedDate}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting trial balance:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Trial Balance</h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Comprehensive financial position as of {new Date(selectedDate).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <select
                  value="pdf"
                  onChange={(e) => exportTrialBalance(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="pdf">Export PDF</option>
                  <option value="excel">Export Excel</option>
                  <option value="csv">Export CSV</option>
                </select>
                <button
                  onClick={loadTrialBalance}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Advanced Filters */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Date Controls */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Current Date
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  {showComparative && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Comparative Date
                      </label>
                      <input
                        type="date"
                        value={comparativeDate}
                        onChange={(e) => setComparativeDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}
                </div>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={showComparative}
                      onChange={(e) => setShowComparative(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Show Comparative</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={showAnalysis}
                      onChange={(e) => setShowAnalysis(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Show Analysis</span>
                  </label>
                </div>
              </div>

              {/* Filters */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Search Accounts
                    </label>
                    <input
                      type="text"
                      placeholder="Search by name or code..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Account Type
                    </label>
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">All Types</option>
                      <option value="Asset">Assets</option>
                      <option value="Liability">Liabilities</option>
                      <option value="Equity">Equity</option>
                      <option value="Revenue">Revenue</option>
                      <option value="Expense">Expenses</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Sort By
                    </label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="code">Account Code</option>
                      <option value="name">Account Name</option>
                      <option value="type">Account Type</option>
                      <option value="debit">Debit Balance</option>
                      <option value="credit">Credit Balance</option>
                      <option value="net">Net Balance</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Sort Order
                    </label>
                    <select
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as any)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="asc">Ascending</option>
                      <option value="desc">Descending</option>
                    </select>
                  </div>
                  <div className="flex items-end space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={showZeroBalances}
                        onChange={(e) => setShowZeroBalances(e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Show Zero Balances</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Financial Analysis */}
          {showAnalysis && analysis && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Financial Analysis</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900 dark:to-green-800 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-600 dark:text-green-400">Total Assets</p>
                      <p className="text-2xl font-bold text-green-700 dark:text-green-300">
                        {formatCurrency(analysis.totalAssets)}
                      </p>
                    </div>
                    <div className="text-3xl">💰</div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-red-50 to-red-100 dark:from-red-900 dark:to-red-800 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-red-600 dark:text-red-400">Total Liabilities</p>
                      <p className="text-2xl font-bold text-red-700 dark:text-red-300">
                        {formatCurrency(analysis.totalLiabilities)}
                      </p>
                    </div>
                    <div className="text-3xl">📋</div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900 dark:to-blue-800 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Equity</p>
                      <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                        {formatCurrency(analysis.totalEquity)}
                      </p>
                    </div>
                    <div className="text-3xl">🏦</div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-900 dark:to-purple-800 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-purple-600 dark:text-purple-400">Net Income</p>
                      <p className={`text-2xl font-bold ${analysis.netIncome >= 0 ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                        {formatCurrency(analysis.netIncome)}
                      </p>
                    </div>
                    <div className="text-3xl">📈</div>
                  </div>
                </div>
              </div>

              {/* Financial Ratios */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Working Capital</p>
                  <p className={`text-lg font-semibold ${analysis.workingCapital >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {formatCurrency(analysis.workingCapital)}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Current Ratio</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {analysis.currentRatio.toFixed(2)}:1
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Debt to Equity</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {analysis.debtToEquityRatio.toFixed(2)}:1
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">ROA</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {formatPercentage(analysis.returnOnAssets)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Trial Balance by Account Groups */}
          <div className="space-y-6">
            {groupedAccounts.map((group) => (
              <div key={group.type} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                {/* Group Header */}
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getAccountTypeIcon(group.type)}</span>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{group.type}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {group.accounts.length} accounts
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-6">
                      <div className="text-right">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Total Debit</p>
                        <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                          {formatCurrency(group.totalDebit)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Total Credit</p>
                        <p className="text-lg font-semibold text-red-600 dark:text-red-400">
                          {formatCurrency(group.totalCredit)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Net Balance</p>
                        <p className={`text-lg font-semibold ${group.totalNet >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {formatCurrency(group.totalNet)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Accounts Table */}
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Account Code
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Account Name
                        </th>
                        {showComparative && (
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Previous Balance
                          </th>
                        )}
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Debit Balance
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Credit Balance
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Net Balance
                        </th>
                        {showComparative && (
                          <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Change
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {group.accounts.map((account) => {
                        const comparativeAccount = comparativeTrialBalance.find(ca => ca.accountId === account.accountId);
                        const previousBalance = comparativeAccount?.netBalance || 0;
                        const change = account.netBalance - previousBalance;
                        
                        return (
                          <tr key={account.accountId} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                              {account.accountCode}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900 dark:text-white">
                                {account.accountName}
                              </div>
                            </td>
                            {showComparative && (
                              <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-500 dark:text-gray-400">
                                {formatCurrency(previousBalance)}
                              </td>
                            )}
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              {account.debitBalance > 0 ? (
                                <span className="text-green-600 dark:text-green-400">
                                  {formatCurrency(account.debitBalance)}
                                </span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              {account.creditBalance > 0 ? (
                                <span className="text-red-600 dark:text-red-400">
                                  {formatCurrency(account.creditBalance)}
                                </span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <span className={account.netBalance >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                                {formatCurrency(account.netBalance)}
                              </span>
                            </td>
                            {showComparative && (
                              <td className="px-6 py-4 whitespace-nowrap text-center">
                                <span className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ${getChangeIndicator(account.netBalance, previousBalance)}`}>
                                  <span className="mr-1">{getChangeIcon(account.netBalance, previousBalance)}</span>
                                  {formatCurrency(Math.abs(change))}
                                </span>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          {groupedAccounts.length > 0 && (
            <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Trial Balance Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Total Debits</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {formatCurrency(groupedAccounts.reduce((sum, group) => sum + group.totalDebit, 0))}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Total Credits</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {formatCurrency(groupedAccounts.reduce((sum, group) => sum + group.totalCredit, 0))}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Difference</p>
                  <p className={`text-2xl font-bold ${Math.abs(groupedAccounts.reduce((sum, group) => sum + group.totalDebit - group.totalCredit, 0)) < 0.01 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {formatCurrency(Math.abs(groupedAccounts.reduce((sum, group) => sum + group.totalDebit - group.totalCredit, 0)))}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Total Accounts</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {groupedAccounts.reduce((sum, group) => sum + group.accounts.length, 0)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {groupedAccounts.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 dark:text-gray-500 text-6xl mb-4">⚖️</div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No trial balance data found</h3>
              <p className="text-gray-500 dark:text-gray-400">
                Try adjusting your filters or date to see more data.
              </p>
            </div>
          )}
        </div>
      </div>
  );
};

export default TrialBalance; 