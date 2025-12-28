import React, { useState, useEffect, useCallback } from 'react';
import { useAccessibility } from '../hooks/useAccessibility';
import AccessibleButton from './AccessibleButton';
import { AdvancedAnalyticsService, AnalyticsKPI, SalesAnalytics, InventoryAnalytics, FinancialAnalytics, CustomerAnalytics, PredictiveAnalytics, BusinessInsights, PurchaseAnalytics, CustomerExpectations } from '../services/advancedAnalyticsService';
import { warehouseService } from '../services/warehouseService';
import { AuditLogService } from '../services/auditLogService';
import { useAuth } from '../contexts/AuthContext';
import { Warehouse, WarehouseReport } from '../types';

const AdvancedAnalytics: React.FC = () => {
  const { announceSuccess, announceError } = useAccessibility();
  const { user } = useAuth();
  const [kpis, setKpis] = useState<AnalyticsKPI[]>([]);
  const [salesAnalytics, setSalesAnalytics] = useState<SalesAnalytics | null>(null);
  const [inventoryAnalytics, setInventoryAnalytics] = useState<InventoryAnalytics | null>(null);
  const [financialAnalytics, setFinancialAnalytics] = useState<FinancialAnalytics | null>(null);
  const [customerAnalytics, setCustomerAnalytics] = useState<CustomerAnalytics | null>(null);
  const [predictiveAnalytics, setPredictiveAnalytics] = useState<PredictiveAnalytics | null>(null);
  const [businessInsights, setBusinessInsights] = useState<BusinessInsights | null>(null);
  const [purchaseAnalytics, setPurchaseAnalytics] = useState<PurchaseAnalytics | null>(null);
  const [customerExpectations, setCustomerExpectations] = useState<CustomerExpectations | null>(null);
  const [warehouseReport, setWarehouseReport] = useState<WarehouseReport | null>(null);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouseFilter, setSelectedWarehouseFilter] = useState<number | null>(null);
  const [realTimeMetrics, setRealTimeMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadTimeout, setLoadTimeout] = useState<NodeJS.Timeout | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'sales' | 'purchases' | 'inventory' | 'warehouses' | 'financial' | 'customers' | 'expectations' | 'predictive' | 'insights' | 'realtime'>('overview');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportType, setReportType] = useState<'sales' | 'inventory' | 'financial' | 'customer' | 'comprehensive'>('comprehensive');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      // Add overall timeout to prevent infinite loading
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Analytics loading timeout')), 10000)
      );

      const analyticsPromise = Promise.all([
        AdvancedAnalyticsService.getKPIs(),
        AdvancedAnalyticsService.getSalesAnalytics(),
        AdvancedAnalyticsService.getInventoryAnalytics(),
        AdvancedAnalyticsService.getFinancialAnalytics(),
        AdvancedAnalyticsService.getCustomerAnalytics(),
        AdvancedAnalyticsService.getPredictiveAnalytics(),
        AdvancedAnalyticsService.getBusinessInsights(),
        AdvancedAnalyticsService.getPurchaseAnalytics(),
        AdvancedAnalyticsService.getCustomerExpectations(),
        warehouseService.getWarehouses(),
        warehouseService.generateWarehouseReport()
      ]);

      const [kpisData, salesData, inventoryData, financialData, customerData, predictiveData, insightsData, purchaseData, expectationsData, warehousesData, warehouseReportData] = 
        await Promise.race([analyticsPromise, timeoutPromise]) as any[];

      setKpis(kpisData);
      setSalesAnalytics(salesData);
      setInventoryAnalytics(inventoryData);
      setFinancialAnalytics(financialData);
      setCustomerAnalytics(customerData);
      setPredictiveAnalytics(predictiveData);
      setBusinessInsights(insightsData);
      setPurchaseAnalytics(purchaseData);
      setCustomerExpectations(expectationsData);
      setWarehouses(warehousesData);
      setWarehouseReport(warehouseReportData);

      // Load real-time metrics
      try {
        const realTimeData = await AdvancedAnalyticsService.getRealTimeMetrics();
        setRealTimeMetrics(realTimeData);
      } catch (error) {
        console.error('Error loading real-time metrics:', error);
        setRealTimeMetrics(null);
      }

      // Log analytics access
      if (user) {
        try {
          await AuditLogService.logDataExport(
            user.userID.toString(),
            user.username,
            'analytics_dashboard',
            kpisData.length
          );
        } catch (logError) {
          console.error('Error logging analytics access:', logError);
        }
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
      announceError('Failed to load analytics data');
      
      // Set default data to prevent empty state
      setKpis([]);
      setSalesAnalytics(null);
      setInventoryAnalytics(null);
      setFinancialAnalytics(null);
      setCustomerAnalytics(null);
      setPredictiveAnalytics(null);
      setBusinessInsights(null);
      setPurchaseAnalytics(null);
      setCustomerExpectations(null);
    } finally {
      setLoading(false);
      // Clear the fallback timeout
      if (loadTimeout) {
        clearTimeout(loadTimeout);
        setLoadTimeout(null);
      }
    }
  }, [user, announceError]);

  useEffect(() => {
    loadAnalytics();
    
    // Set a fallback timeout to stop loading after 15 seconds
    const timeout = setTimeout(() => {
      if (loading) {
        console.warn('Analytics loading timeout - forcing stop');
        setLoading(false);
        setKpis([]);
        setSalesAnalytics(null);
        setInventoryAnalytics(null);
        setFinancialAnalytics(null);
        setCustomerAnalytics(null);
        setPredictiveAnalytics(null);
        setBusinessInsights(null);
        setPurchaseAnalytics(null);
        setCustomerExpectations(null);
      }
    }, 15000);
    
    setLoadTimeout(timeout);
    
    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [dateRange]);

  const handleGenerateReport = async () => {
    if (!user) return;

    try {
      const report = AdvancedAnalyticsService.generateReport(reportType);
      
      // Log report generation
      await AuditLogService.logDataExport(
        user.userID.toString(),
        user.username,
        `analytics_report_${reportType}`,
        1
      );

      announceSuccess('Report generated successfully');
      setShowReportModal(false);
      
      // Export report
      const reportData = AdvancedAnalyticsService.exportReport(await report, 'json');
      const blob = new Blob([reportData as string], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-report-${reportType}-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error generating report:', error);
      announceError('Failed to generate report');
    }
  };

  const getKPIStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'warning': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  const getChangeIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '↗️';
      case 'down': return '↘️';
      case 'stable': return '→';
      default: return '→';
    }
  };

  const getChangeColor = (changeType: string) => {
    switch (changeType) {
      case 'increase': return 'text-green-600 dark:text-green-400';
      case 'decrease': return 'text-red-600 dark:text-red-400';
      case 'neutral': return 'text-gray-600 dark:text-gray-400';
      default: return 'text-gray-600 dark:text-gray-400';
    }
  };

  const formatCurrency = (amount: number) => {
    const formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount || 0));
    
    return `Tsh ${formattedNumber}`;
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num || 0);
  };

  const formatPercentage = (num: number) => {
    return `${(num || 0).toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-4 sm:py-8 bg-gray-50 dark:bg-gray-900 min-h-screen">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Advanced Analytics</h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1 sm:mt-2">Comprehensive business intelligence and insights</p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="1y">Last year</option>
              </select>
              <AccessibleButton
                onClick={() => setShowReportModal(true)}
                variant="primary"
                aria-label="Generate analytics report"
                className="text-sm"
              >
                Generate Report
              </AccessibleButton>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6">
          <nav className="flex overflow-x-auto border-b border-gray-200 dark:border-gray-700" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <div className="flex space-x-1 md:space-x-8 min-w-max px-4 md:px-0">
            {[
              { id: 'overview', label: 'Overview', icon: '📊' },
              { id: 'sales', label: 'Sales', icon: '💰' },
                { id: 'purchases', label: 'Purchases', icon: '🛍️' },
              { id: 'inventory', label: 'Inventory', icon: '📦' },
              { id: 'warehouses', label: 'Warehouses', icon: '🏭' },
              { id: 'financial', label: 'Financial', icon: '💳' },
              { id: 'customers', label: 'Customers', icon: '👥' },
                { id: 'expectations', label: 'Customer Expectations', icon: '⭐' },
              { id: 'predictive', label: 'Predictive', icon: '🔮' },
                { id: 'insights', label: 'Insights', icon: '💡' },
                { id: 'realtime', label: 'Real-time', icon: '⚡' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                  className={`py-3 md:py-4 px-2 md:px-1 border-b-2 font-medium text-xs md:text-sm whitespace-nowrap transition-all duration-200 flex-shrink-0 ${
                  activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <span className="flex items-center">
                    <span className="mr-1 md:mr-2 text-sm md:text-base">{tab.icon}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                </span>
              </button>
            ))}
            </div>
          </nav>
        </div>

        {/* Content */}
        <div className="space-y-4 sm:space-y-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-4 sm:space-y-6">
              {/* KPIs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                {kpis && kpis.length > 0 ? kpis.map((kpi) => (
                  <div key={kpi.name} className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="p-3 sm:p-4 lg:p-5">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-blue-500 rounded-md flex items-center justify-center">
                            <span className="text-white text-xs sm:text-sm font-medium">
                              {getChangeIcon(kpi.trend)}
                            </span>
                          </div>
                        </div>
                        <div className="ml-3 sm:ml-5 w-0 flex-1">
                          <dl>
                            <dt className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">{kpi.name}</dt>
                            <dd className="text-base sm:text-lg font-medium text-gray-900 dark:text-white">
                              {kpi.unit === 'USD' || kpi.unit === 'Tsh' ? formatCurrency(kpi.value) : formatNumber(kpi.value)} {kpi.unit !== 'USD' && kpi.unit !== 'Tsh' && kpi.unit}
                            </dd>
                            <dd className={`text-xs sm:text-sm ${getChangeColor(kpi.changeType)}`}>
                              {kpi.change > 0 ? '+' : ''}{formatPercentage(kpi.change)} from last period
                            </dd>
                          </dl>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-700 px-3 sm:px-4 lg:px-5 py-2 sm:py-3">
                      <div className="text-xs sm:text-sm">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getKPIStatusColor(kpi.status)}`}>
                          {kpi.status}
                        </span>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="col-span-full text-center py-8 text-gray-500 dark:text-gray-400">
                    <p>No KPI data available</p>
                  </div>
                )}
              </div>

              {/* Quick Insights */}
              {businessInsights && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                  {/* Recommendations */}
                  <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                    <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Top Recommendations</h3>
                    <div className="space-y-2 sm:space-y-3">
                      {businessInsights.recommendations && businessInsights.recommendations.length > 0 ? businessInsights.recommendations.slice(0, 3).map((rec, index) => (
                        <div key={index} className="flex items-start space-x-2 sm:space-x-3 p-2 sm:p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                          <div className="flex-shrink-0">
                            <span className="text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400">#{index + 1}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{rec.title}</h4>
                            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">{rec.description}</p>
                            <div className="mt-2 flex items-center space-x-2">
                              <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                                rec.impact === 'high' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                                rec.impact === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                                'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              }`}>
                                {rec.impact} impact
                              </span>
                            </div>
                          </div>
                        </div>
                      )) : (
                        <p className="text-gray-500 dark:text-gray-400 text-center py-4 text-sm">No recommendations available</p>
                      )}
                    </div>
                  </div>

                  {/* Alerts */}
                  <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                    <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Recent Alerts</h3>
                    <div className="space-y-2 sm:space-y-3">
                      {businessInsights.alerts && businessInsights.alerts.length > 0 ? businessInsights.alerts.slice(0, 3).map((alert, index) => (
                        <div key={index} className={`flex items-start space-x-2 sm:space-x-3 p-2 sm:p-3 rounded-lg ${
                          alert.type === 'critical' ? 'bg-red-50 dark:bg-red-900/20' :
                          alert.type === 'warning' ? 'bg-yellow-50 dark:bg-yellow-900/20' :
                          'bg-blue-50 dark:bg-blue-900/20'
                        }`}>
                          <div className="flex-shrink-0">
                            <span className={`text-xs sm:text-sm font-medium ${
                              alert.type === 'critical' ? 'text-red-600 dark:text-red-400' :
                              alert.type === 'warning' ? 'text-yellow-600 dark:text-yellow-400' :
                              'text-blue-600 dark:text-blue-400'
                            }`}>
                              {alert.type === 'critical' ? '🚨' : alert.type === 'warning' ? '⚠️' : 'ℹ️'}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{alert.title}</h4>
                            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">{alert.message}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                              {alert.timestamp.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      )) : (
                        <p className="text-gray-500 dark:text-gray-400 text-center py-4 text-sm">No alerts at this time</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sales Tab */}
          {activeTab === 'sales' && salesAnalytics && (
            <div className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Total Sales</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-blue-600 dark:text-blue-400">{formatNumber(salesAnalytics.totalSales)}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">orders</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Total Revenue</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-green-600 dark:text-green-400">{formatCurrency(salesAnalytics.totalRevenue)}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">total revenue</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700 sm:col-span-2 lg:col-span-1">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Average Order Value</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-purple-600 dark:text-purple-400">{formatCurrency(salesAnalytics.averageOrderValue)}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">per order</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Top Products */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Top Products</h3>
                  <div className="space-y-2 sm:space-y-3">
                    {salesAnalytics.topProducts.slice(0, 5).map((product, index) => (
                      <div key={product.id} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                          <span className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 flex-shrink-0">#{index + 1}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{product.name}</p>
                            <p className="text-xs text-gray-600 dark:text-gray-400">{product.quantity} units sold</p>
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-green-600 dark:text-green-400 flex-shrink-0">{formatCurrency(product.revenue)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sales by Category */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Sales by Category</h3>
                  <div className="space-y-2 sm:space-y-3">
                    {salesAnalytics.salesByCategory.slice(0, 5).map((category, index) => (
                      <div key={category.category} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{category.category}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{formatPercentage(category.percentage)} of total</p>
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400 flex-shrink-0">{formatCurrency(category.sales)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Purchase Analytics Tab */}
          {activeTab === 'purchases' && purchaseAnalytics && (
            <div className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Total Purchases</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-blue-600 dark:text-blue-400">{formatNumber(purchaseAnalytics.totalPurchases)}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">orders</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Total Purchase Value</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-green-600 dark:text-green-400">{formatCurrency(purchaseAnalytics.totalPurchaseValue)}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">total spent</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700 sm:col-span-2 lg:col-span-1">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Average Purchase Value</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-purple-600 dark:text-purple-400">{formatCurrency(purchaseAnalytics.averagePurchaseValue)}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">per order</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Top Suppliers */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Top Suppliers</h3>
                  <div className="space-y-2 sm:space-y-3">
                    {purchaseAnalytics.topSuppliers.slice(0, 5).map((supplier, index) => (
                      <div key={supplier.id} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                          <span className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 flex-shrink-0">#{index + 1}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{supplier.name}</p>
                            <p className="text-xs text-gray-600 dark:text-gray-400">{supplier.totalPurchases} orders</p>
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-green-600 dark:text-green-400 flex-shrink-0">{formatCurrency(supplier.value)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Purchases by Category */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Purchases by Category</h3>
                  <div className="space-y-2 sm:space-y-3">
                    {purchaseAnalytics.purchaseByCategory.slice(0, 5).map((category, index) => (
                      <div key={category.category} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{category.category}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{formatPercentage(category.percentage)} of total</p>
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400 flex-shrink-0">{formatCurrency(category.value)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Reorder Frequency */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Reorder Frequency</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                  {purchaseAnalytics.reorderFrequency.slice(0, 8).map((item, index) => (
                    <div key={index} className="flex flex-col p-2 sm:p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{item.product}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">Last: {new Date(item.lastOrder).toLocaleDateString()}</p>
                      </div>
                      <div className="mt-2">
                        <p className="text-xs sm:text-sm font-medium text-purple-600 dark:text-purple-400">{item.frequency} orders</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Inventory Tab */}
          {activeTab === 'inventory' && inventoryAnalytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Total Products</h3>
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{formatNumber(inventoryAnalytics.totalProducts)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Low Stock Items</h3>
                  <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">{formatNumber(inventoryAnalytics.lowStockItems)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Out of Stock</h3>
                  <p className="text-3xl font-bold text-red-600 dark:text-red-400">{formatNumber(inventoryAnalytics.outOfStockItems)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Inventory Value</h3>
                  <p className="text-3xl font-bold text-green-600 dark:text-green-400">{formatCurrency(inventoryAnalytics.inventoryValue)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Stock Levels */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Stock Levels</h3>
                  <div className="space-y-3">
                    {inventoryAnalytics.stockLevels.slice(0, 5).map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{item.product}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{item.current}/{item.max} units</p>
                        </div>
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                          item.status === 'low' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                          item.status === 'high' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                          'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Categories */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Top Categories</h3>
                  <div className="space-y-3">
                    {inventoryAnalytics.topCategories.slice(0, 5).map((category, index) => (
                      <div key={category.category} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{category.category}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{category.products} products</p>
                        </div>
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">{formatCurrency(category.value)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Warehouses Tab */}
          {activeTab === 'warehouses' && warehouseReport && (
            <div className="space-y-6">
              {/* Warehouse Filter */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">Warehouse Analytics</h3>
                  <select
                    value={selectedWarehouseFilter || ''}
                    onChange={(e) => setSelectedWarehouseFilter(e.target.value ? parseInt(e.target.value) : null)}
                    className="mt-2 sm:mt-0 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">All Warehouses</option>
                    {warehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Total Warehouses</h3>
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{warehouseReport.totalWarehouses}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Active Warehouses</h3>
                  <p className="text-3xl font-bold text-green-600 dark:text-green-400">{warehouseReport.activeWarehouses}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Total Inventory Value</h3>
                  <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">{formatCurrency(warehouseReport.totalInventoryValue)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Low Stock Items</h3>
                  <p className="text-3xl font-bold text-red-600 dark:text-red-400">{warehouseReport.lowStockItems}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Warehouse Utilization */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Warehouse Utilization</h3>
                  <div className="space-y-4">
                    {warehouseReport.warehouseUtilization.map((warehouse, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-900 dark:text-white">
                            {warehouse.warehouseName}
                          </span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {warehouse.utilizationPercentage}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${warehouse.utilizationPercentage}%` }}
                          ></div>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {warehouse.usedCapacity.toLocaleString()} / {warehouse.totalCapacity.toLocaleString()} units
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Products by Warehouse */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Top Products by Warehouse</h3>
                  <div className="space-y-3">
                    {warehouseReport.topProductsByWarehouse.map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{item.productName}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{item.warehouseName}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{item.quantity}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">units</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Warehouse Status Distribution */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Warehouse Status Distribution</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {Object.entries(warehouseReport.warehousesByStatus).map(([status, count]) => (
                    <div key={status} className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">{count}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400 capitalize">{status}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Warehouse Performance Insights */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Performance Insights</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Most Efficient Warehouse</h4>
                    {warehouseReport.warehouseUtilization.length > 0 && (
                      <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                        <p className="text-sm font-medium text-green-800 dark:text-green-300">
                          {warehouseReport.warehouseUtilization.reduce((prev, current) => 
                            prev.utilizationPercentage > current.utilizationPercentage ? prev : current
                          ).warehouseName}
                        </p>
                        <p className="text-xs text-green-600 dark:text-green-400">
                          {warehouseReport.warehouseUtilization.reduce((prev, current) => 
                            prev.utilizationPercentage > current.utilizationPercentage ? prev : current
                          ).utilizationPercentage}% utilization
                        </p>
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Total Storage Capacity</h4>
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                        {warehouseReport.warehouseUtilization.reduce((sum, w) => sum + w.totalCapacity, 0).toLocaleString()} units
                      </p>
                      <p className="text-xs text-blue-600 dark:text-blue-400">
                        {warehouseReport.warehouseUtilization.reduce((sum, w) => sum + w.usedCapacity, 0).toLocaleString()} units used
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Financial Tab */}
          {activeTab === 'financial' && financialAnalytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Gross Profit</h3>
                  <p className="text-3xl font-bold text-green-600 dark:text-green-400">{formatCurrency(financialAnalytics.grossProfit)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Net Profit</h3>
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{formatCurrency(financialAnalytics.netProfit)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Profit Margin</h3>
                  <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">{formatPercentage(financialAnalytics.profitMargin)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Revenue Growth</h3>
                  <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">{formatPercentage(financialAnalytics.revenueGrowth)}</p>
                </div>
              </div>

              {/* Expense Breakdown */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Expense Breakdown</h3>
                <div className="space-y-3">
                  {financialAnalytics.expenseBreakdown.map((expense, index) => (
                    <div key={expense.category} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{expense.category}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">{formatPercentage(expense.percentage)} of total</p>
                      </div>
                      <p className="text-sm font-medium text-red-600 dark:text-red-400">{formatCurrency(expense.amount)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Customers Tab */}
          {activeTab === 'customers' && customerAnalytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Total Customers</h3>
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{formatNumber(customerAnalytics.totalCustomers)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">New Customers</h3>
                  <p className="text-3xl font-bold text-green-600 dark:text-green-400">{formatNumber(customerAnalytics.newCustomers)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Repeat Customers</h3>
                  <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">{formatNumber(customerAnalytics.repeatCustomers)}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Avg Customer Value</h3>
                  <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">{formatCurrency(customerAnalytics.averageCustomerValue)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Customer Segments */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Customer Segments</h3>
                  <div className="space-y-3">
                    {customerAnalytics.customerSegments.map((segment, index) => (
                      <div key={segment.segment} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{segment.segment}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{segment.count} customers</p>
                        </div>
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">{formatCurrency(segment.value)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Customers */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Top Customers</h3>
                  <div className="space-y-3">
                    {customerAnalytics.topCustomers.slice(0, 5).map((customer, index) => (
                      <div key={customer.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">#{index + 1}</span>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{customer.name}</p>
                            <p className="text-xs text-gray-600 dark:text-gray-400">{customer.visits} visits</p>
                          </div>
                        </div>
                        <p className="text-sm font-medium text-green-600 dark:text-green-400">{formatCurrency(customer.totalSpent)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Customer Expectations Tab */}
          {activeTab === 'expectations' && customerExpectations && (
            <div className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Satisfaction Score</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-blue-600 dark:text-blue-400">{customerExpectations.averageSatisfactionScore.toFixed(1)}/5.0</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">average rating</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Order Fulfillment</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-green-600 dark:text-green-400">{formatPercentage(customerExpectations.orderFulfillmentRate)}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">fulfillment rate</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700 sm:col-span-2 lg:col-span-1">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Response Time</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-purple-600 dark:text-purple-400">{customerExpectations.responseTime}h</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">average response</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Customer Complaints</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-red-600 dark:text-red-400">{customerExpectations.customerComplaints}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">total complaints</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Positive Reviews</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-green-600 dark:text-green-400">{customerExpectations.positiveReviews}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">positive feedback</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700 sm:col-span-2 lg:col-span-1">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-2">Negative Reviews</h3>
                  <p className="text-2xl sm:text-3xl font-bold text-red-600 dark:text-red-400">{customerExpectations.negativeReviews}</p>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">negative feedback</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* Service Quality Metrics */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Service Quality Metrics</h3>
                  <div className="space-y-2 sm:space-y-3">
                    {customerExpectations.serviceQuality.map((metric, index) => (
                      <div key={index} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{metric.metric}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">Target: {metric.target}/5.0</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400">{metric.score}/5.0</p>
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                            metric.status === 'excellent' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                            metric.status === 'good' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                            metric.status === 'needs_improvement' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                            'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}>
                            {metric.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Customer Feedback */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Customer Feedback by Category</h3>
                  <div className="space-y-2 sm:space-y-3">
                    {customerExpectations.customerFeedback.map((feedback, index) => (
                      <div key={index} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white truncate">{feedback.category}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{feedback.count} responses</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-xs sm:text-sm font-medium text-purple-600 dark:text-purple-400">{feedback.score}/5.0</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Improvement Areas */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-base sm:text-lg font-medium text-gray-900 dark:text-white mb-3 sm:mb-4">Areas for Improvement</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {customerExpectations.improvementAreas.map((area, index) => (
                    <div key={index} className="flex flex-col p-3 sm:p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="flex-1">
                        <h4 className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white mb-1">{area.area}</h4>
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-2 line-clamp-2">{area.description}</p>
                        <div className="flex items-center justify-between">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                            area.priority === 'high' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                            area.priority === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                            'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          }`}>
                            {area.priority} priority
                          </span>
                          <span className="text-xs sm:text-sm font-medium text-orange-600 dark:text-orange-400">
                            {formatPercentage(area.impact)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Predictive Tab */}
          {activeTab === 'predictive' && predictiveAnalytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Sales Forecast */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Sales Forecast (Next 30 Days)</h3>
                  <div className="space-y-3">
                    {predictiveAnalytics.salesForecast.slice(0, 7).map((forecast, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{forecast.period}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{formatPercentage(forecast.confidence * 100)} confidence</p>
                        </div>
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">{formatNumber(forecast.predicted)} orders</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Demand Prediction */}
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Demand Prediction</h3>
                  <div className="space-y-3">
                    {predictiveAnalytics.demandPrediction.slice(0, 5).map((prediction, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{prediction.product}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{formatPercentage(prediction.confidence * 100)} confidence</p>
                        </div>
                        <p className="text-sm font-medium text-green-600 dark:text-green-400">{formatNumber(prediction.predictedDemand)} units</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stockout Risk */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Stockout Risk</h3>
                <div className="space-y-3">
                  {predictiveAnalytics.stockoutRisk.slice(0, 5).map((risk, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{risk.product}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">{risk.daysUntilStockout} days until stockout</p>
                      </div>
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                        risk.risk > 0.8 ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                        risk.risk > 0.5 ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                        'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      }`}>
                        {formatPercentage(risk.risk * 100)} risk
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Real-time Tab */}
          {activeTab === 'realtime' && realTimeMetrics && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Today's Sales</h3>
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{formatNumber(realTimeMetrics.todaySales)}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">orders</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Today's Revenue</h3>
                  <p className="text-3xl font-bold text-green-600 dark:text-green-400">{formatCurrency(realTimeMetrics.todayRevenue)}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">total revenue</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Active Users</h3>
                  <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">{formatNumber(realTimeMetrics.activeUsers)}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">currently online</p>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Stock Value</h3>
                  <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">{formatCurrency(realTimeMetrics.currentStockValue)}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">current inventory</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Pending Orders</h3>
                  <div className="text-center">
                    <p className="text-4xl font-bold text-yellow-600 dark:text-yellow-400">{formatNumber(realTimeMetrics.pendingOrders)}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">orders waiting to be processed</p>
                  </div>
                </div>
                <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">System Status</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Database</span>
                      <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Online</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">API Services</span>
                      <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Online</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Backup System</span>
                      <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Active</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Insights Tab */}
          {activeTab === 'insights' && businessInsights && (
            <div className="space-y-6">
              {/* Recommendations */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Business Recommendations</h3>
                <div className="space-y-4">
                  {businessInsights.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start space-x-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="flex-shrink-0">
                        <span className="text-sm font-medium text-blue-600 dark:text-blue-400">#{index + 1}</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">{rec.title}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{rec.description}</p>
                        <div className="mt-2 flex items-center space-x-2">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                            rec.impact === 'high' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                            rec.impact === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                            'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          }`}>
                            {rec.impact} impact
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">Priority: {rec.priority}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Opportunities */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Business Opportunities</h3>
                <div className="space-y-4">
                  {businessInsights.opportunities.map((opp, index) => (
                    <div key={index} className="flex items-start justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">{opp.category}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{opp.description}</p>
                        <div className="mt-2 flex items-center space-x-2">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                            opp.effort === 'low' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                            opp.effort === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                            'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}>
                            {opp.effort} effort
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-green-600 dark:text-green-400">{formatCurrency(opp.potentialValue)}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">potential value</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Report Generation Modal */}
        {showReportModal && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 dark:bg-gray-900 dark:bg-opacity-75 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="mt-3">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Generate Analytics Report</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Report Type</label>
                    <select
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value as any)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="comprehensive">Comprehensive Report</option>
                      <option value="sales">Sales Report</option>
                      <option value="inventory">Inventory Report</option>
                      <option value="financial">Financial Report</option>
                      <option value="customer">Customer Report</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6">
                  <AccessibleButton
                    onClick={() => setShowReportModal(false)}
                    variant="secondary"
                  >
                    Cancel
                  </AccessibleButton>
                  <AccessibleButton
                    onClick={handleGenerateReport}
                    variant="primary"
                  >
                    Generate Report
                  </AccessibleButton>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
  );
};

export default AdvancedAnalytics; 