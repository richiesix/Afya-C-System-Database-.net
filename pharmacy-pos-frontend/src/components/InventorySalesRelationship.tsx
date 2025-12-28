import React, { useState, useEffect } from 'react';
import { InventorySalesRelationshipService, InventorySalesRelationship, SalesImpact, InventoryOptimization, RealTimeMetrics, StockPrediction, AIPredictionMetrics } from '../services/inventorySalesRelationshipService';
import { AdvancedAnalyticsService } from '../services/advancedAnalyticsService';
import { apiService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import AccessibleButton from './AccessibleButton';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, AreaChart, Area, Legend } from 'recharts';

const InventorySalesRelationshipComponent: React.FC = () => {
  const { user } = useAuth();
  const [relationships, setRelationships] = useState<InventorySalesRelationship[]>([]);
  const [realTimeMetrics, setRealTimeMetrics] = useState<RealTimeMetrics | null>(null);
  const [optimization, setOptimization] = useState<InventoryOptimization[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'relationships' | 'optimization' | 'alerts' | 'trends' | 'predictions'>('overview');
  const [selectedProduct, setSelectedProduct] = useState<InventorySalesRelationship | null>(null);
  const [showImpactModal, setShowImpactModal] = useState(false);
  const [impactData, setImpactData] = useState<SalesImpact | null>(null);
  const [stockChange, setStockChange] = useState(0);
  const [changeType, setChangeType] = useState<'add' | 'remove' | 'adjust'>('add');
  const [salesAnalytics, setSalesAnalytics] = useState<any>(null);
  const [stockPredictions, setStockPredictions] = useState<StockPrediction[]>([]);
  const [aiPredictionMetrics, setAiPredictionMetrics] = useState<AIPredictionMetrics | null>(null);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  // Add real-time data refresh indicator
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Clear cache to force fresh data
    InventorySalesRelationshipService.clearCache();
    await loadData();
    setLastRefresh(new Date());
    setIsRefreshing(false);
  };

  // Add real-time sales data listener
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'pharmacy_sales' || e.key === 'pharmacy_products') {
        console.log('Sales or products data changed, refreshing analytics...');
        loadData();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Also listen for custom events from sales components
    const handleSalesUpdate = () => {
      console.log('Sales update detected, refreshing analytics...');
      loadData();
    };

    window.addEventListener('salesUpdated', handleSalesUpdate);
    window.addEventListener('inventoryUpdated', handleSalesUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('salesUpdated', handleSalesUpdate);
      window.removeEventListener('inventoryUpdated', handleSalesUpdate);
    };
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      // First, let's check if we have any products in the system
      const products = await apiService.getProducts();
      console.log('Total products in system:', products.length);

      const [relationshipsData, metricsData, optimizationData, salesAnalyticsData, predictionsData, aiMetricsData] = await Promise.all([
        InventorySalesRelationshipService.getInventorySalesRelationships(),
        InventorySalesRelationshipService.getRealTimeMetrics(),
        InventorySalesRelationshipService.getInventoryOptimization(),
        AdvancedAnalyticsService.getSalesAnalytics(),
        InventorySalesRelationshipService.getStockPredictions(),
        InventorySalesRelationshipService.getAIPredictionMetrics()
      ]);

      setRelationships(relationshipsData);
      setRealTimeMetrics(metricsData);
      setOptimization(optimizationData);
      setSalesAnalytics(salesAnalyticsData);
      setStockPredictions(predictionsData);
      setAiPredictionMetrics(aiMetricsData);
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error loading relationship data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStockChange = async (productId: string, quantity: number, type: 'add' | 'remove' | 'adjust') => {
    try {
      const impact = await InventorySalesRelationshipService.calculateSalesImpact(productId, quantity, type);
      setImpactData(impact);
      setShowImpactModal(true);

      // Update analytics
      if (user) {
        await InventorySalesRelationshipService.updateAnalyticsOnInventoryChange(
          productId,
          type,
          quantity,
          user.userID.toString()
        );
      }

      // Reload data
      await loadData();
    } catch (error) {
      console.error('Error calculating sales impact:', error);
    }
  };

  const getStockoutRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical': return 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900';
      case 'high': return 'text-orange-600 bg-orange-100 dark:text-orange-400 dark:bg-orange-900';
      case 'medium': return 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900';
      case 'low': return 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900';
      default: return 'text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-900';
    }
  };

  const getDemandTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing': return '📈';
      case 'decreasing': return '📉';
      case 'stable': return '➡️';
      default: return '➡️';
    }
  };

  const formatCurrency = (amount: number) => {
    const formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.round(amount));

    return `Tsh ${formattedNumber}`;
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Real-time Status Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-green-600 dark:text-green-400">Live Data</span>
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Last updated: {lastRefresh.toLocaleTimeString()}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <AccessibleButton
              onClick={handleRefresh}
              variant="secondary"
              size="sm"
              disabled={isRefreshing}
              className="text-xs"
            >
              {isRefreshing ? (
                <>
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600 mr-2"></div>
                  Refreshing...
                </>
              ) : (
                <>
                  🔄 Refresh
                </>
              )}
            </AccessibleButton>
          </div>
        </div>
      </div>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Inventory-Sales Relationship</h1>
        <p className="text-gray-600 dark:text-gray-400">Real-time analysis of inventory and sales relationships</p>
      </div>

      {/* Real-time Metrics Overview */}
      {realTimeMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Products Card */}
          <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-indigo-50/50 dark:from-blue-900/10 dark:to-indigo-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <span className="text-2xl">📦</span>
                </div>
                <div className="flex items-center space-x-1 text-sm text-green-600 dark:text-green-400">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span>Live</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Total Products</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{formatNumber(realTimeMetrics.totalProducts)}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Value:</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">{formatCurrency(realTimeMetrics.totalInventoryValue)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stock Alerts Card */}
          <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-red-50/50 to-pink-50/50 dark:from-red-900/10 dark:to-pink-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <span className="text-2xl">⚠️</span>
                </div>
                <div className="flex items-center space-x-1 text-sm text-red-600 dark:text-red-400">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span>Alert</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Stock Alerts</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{formatNumber(realTimeMetrics.lowStockProducts + realTimeMetrics.outOfStockProducts)}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Out of stock:</span>
                  <span className="font-semibold text-red-600 dark:text-red-400">{realTimeMetrics.outOfStockProducts}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Revenue Card */}
          <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-green-50/50 to-emerald-50/50 dark:from-green-900/10 dark:to-emerald-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <span className="text-2xl">💰</span>
                </div>
                <div className="flex items-center space-x-1 text-sm text-green-600 dark:text-green-400">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span>Today</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Today's Revenue</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{formatCurrency(realTimeMetrics.todayRevenue)}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Sales:</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">{realTimeMetrics.todaySales}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Average Order Value Card */}
          <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-50/50 to-violet-50/50 dark:from-purple-900/10 dark:to-violet-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-purple-500 to-violet-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <span className="text-2xl">📊</span>
                </div>
                <div className="flex items-center space-x-1 text-sm text-purple-600 dark:text-purple-400">
                  <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                  <span>Avg</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Avg Order Value</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{formatCurrency(realTimeMetrics.averageOrderValue)}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Per transaction</span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400">↗️</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="mb-6">
        <nav className="flex space-x-8">
          {[
            { id: 'overview', label: 'Overview', icon: '📊' },
            { id: 'relationships', label: 'Relationships', icon: '🔗' },
            { id: 'optimization', label: 'Optimization', icon: '⚡' },
            { id: 'alerts', label: 'Alerts', icon: '🚨' },
            { id: 'trends', label: 'Trends', icon: '📈' },
            { id: 'predictions', label: 'AI Predictions', icon: '🤖' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === tab.id
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
        {activeTab === 'overview' && (
          <div className="p-6">
            <h2 className="text-xl font-semibold mb-6 text-gray-900 dark:text-white">System Overview</h2>

            {/* Top Selling Products */}
            {realTimeMetrics?.topSellingProducts && realTimeMetrics.topSellingProducts.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">Top Selling Products</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {realTimeMetrics.topSellingProducts.map((product, index) => (
                    <div key={product.productId} className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden">
                      {/* Product Header */}
                      <div className="relative p-4">
                        {/* Rank Badge */}
                        <div className="absolute top-3 right-3">
                          <div className="relative">
                            <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                              <span className="text-white text-sm font-bold">#{index + 1}</span>
                            </div>
                            <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                              <span className="text-white text-xs">📈</span>
                            </div>
                          </div>
                        </div>

                        {/* Product Icon */}
                        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-blue-600 rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300">
                          <span className="text-white text-lg font-bold">
                            {product.productName.charAt(0).toUpperCase()}
                          </span>
                        </div>

                        {/* Product Name */}
                        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors line-clamp-2">
                          {product.productName}
                        </h3>
                      </div>

                      {/* Product Stats */}
                      <div className="px-4 pb-4 space-y-3">
                        {/* Quantity Sold */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600 dark:text-gray-400">Units Sold:</span>
                          <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                            {formatNumber(product.quantitySold)}
                          </span>
                        </div>

                        {/* Revenue */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600 dark:text-gray-400">Revenue:</span>
                          <span className="text-lg font-bold text-green-600 dark:text-green-400">
                            {formatCurrency(product.revenue)}
                          </span>
                        </div>

                        {/* Average Price */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600 dark:text-gray-400">Avg Price:</span>
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {formatCurrency(product.quantitySold > 0 ? product.revenue / product.quantitySold : 0)}
                          </span>
                        </div>

                        {/* Performance Bar */}
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className="h-2 bg-gradient-to-r from-green-500 to-blue-500 rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(100, (product.quantitySold / Math.max(realTimeMetrics.topSellingProducts[0]?.quantitySold || 1, 1)) * 100)}%`
                            }}
                          ></div>
                        </div>
                      </div>

                      {/* Hover Effect Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-green-500/0 to-green-500/0 group-hover:from-green-500/5 group-hover:to-green-500/10 transition-all duration-300 pointer-events-none rounded-xl"></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stock Alerts */}
            {realTimeMetrics?.stockAlerts && realTimeMetrics.stockAlerts.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">Stock Alerts</h3>
                <div className="space-y-3">
                  {realTimeMetrics.stockAlerts.slice(0, 5).map((alert) => (
                    <div key={alert.productId} className={`flex items-center justify-between p-3 rounded-lg border ${alert.alertType === 'out_of_stock'
                      ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                      : alert.alertType === 'low_stock'
                        ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
                        : 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800'
                      }`}>
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <p className="font-medium text-gray-900 dark:text-white">{alert.productName}</p>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${alert.alertType === 'out_of_stock'
                            ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                            : alert.alertType === 'low_stock'
                              ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                              : 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                            }`}>
                            {alert.alertType.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Current: {alert.currentStock} | Min: {alert.minimumStock}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${alert.alertType === 'out_of_stock'
                          ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          : alert.alertType === 'low_stock'
                            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                            : 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                          }`}>
                          {alert.alertType === 'out_of_stock' ? '🚫' : alert.alertType === 'low_stock' ? '⚠️' : '⏰'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'relationships' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Inventory-Sales Relationships</h2>
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1 text-sm text-gray-600 dark:text-gray-400">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span>Live Data</span>
                </div>
                <AccessibleButton
                  onClick={handleRefresh}
                  variant="secondary"
                  size="sm"
                  disabled={isRefreshing}
                  className="text-xs"
                >
                  {isRefreshing ? (
                    <>
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600 mr-1"></div>
                      Refreshing...
                    </>
                  ) : (
                    <>
                      🔄 Refresh
                    </>
                  )}
                </AccessibleButton>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {relationships.map((relationship) => (
                <div key={relationship.productId} className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
                  {/* Gradient Background Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-900/10 dark:to-purple-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                  {/* Product Header */}
                  <div className="relative p-6 pb-4">
                    {/* Risk Badge */}
                    <div className="absolute top-4 right-4">
                      <div className="relative">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getStockoutRiskColor(relationship.stockoutRisk)}`}>
                          {relationship.stockoutRisk === 'critical' && '🚨'}
                          {relationship.stockoutRisk === 'high' && '⚠️'}
                          {relationship.stockoutRisk === 'medium' && '⚡'}
                          {relationship.stockoutRisk === 'low' && '✅'}
                          {relationship.stockoutRisk}
                        </span>
                      </div>
                    </div>

                    {/* Product Icon */}
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                      <span className="text-white text-2xl font-bold">
                        {relationship.productName.charAt(0).toUpperCase()}
                      </span>
                    </div>

                    {/* Product Name */}
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                      {relationship.productName}
                    </h3>

                    {/* Product ID */}
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                      ID: {relationship.productId}
                    </p>
                  </div>

                  {/* Product Stats */}
                  <div className="px-6 pb-6 space-y-4">
                    {/* Stock Information */}
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Current Stock</span>
                        <span className="text-lg font-bold text-gray-900 dark:text-white">
                          {formatNumber(relationship.currentStock)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                        <span>Min: {relationship.minimumStockLevel}</span>
                        <span>Days Left: {Math.floor(relationship.currentStock / Math.max(relationship.averageDailySales, 1))}</span>
                      </div>
                      {/* Stock Level Progress Bar */}
                      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2 mt-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-300 ${relationship.currentStock <= relationship.minimumStockLevel
                            ? 'bg-red-500'
                            : relationship.currentStock <= relationship.minimumStockLevel * 2
                              ? 'bg-yellow-500'
                              : 'bg-green-500'
                            }`}
                          style={{
                            width: `${Math.min(100, (relationship.currentStock / Math.max(relationship.minimumStockLevel * 3, 1)) * 100)}%`
                          }}
                        ></div>
                      </div>
                    </div>

                    {/* Sales Information */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                          {formatNumber(relationship.totalSold)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Total Sold</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                          {formatCurrency(relationship.totalRevenue)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Revenue</div>
                      </div>
                    </div>

                    {/* Daily Sales & Margin */}
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div>
                        <div className="text-lg font-semibold text-purple-600 dark:text-purple-400">
                          {relationship.averageDailySales.toFixed(1)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Avg/Day</div>
                      </div>
                      <div>
                        <div className="text-lg font-semibold text-orange-600 dark:text-orange-400">
                          {relationship.profitMargin.toFixed(1)}%
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Margin</div>
                      </div>
                    </div>

                    {/* Demand Trend */}
                    <div className="flex items-center justify-center space-x-2 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-3">
                      <span className="text-xl">{getDemandTrendIcon(relationship.demandTrend)}</span>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">
                        {relationship.demandTrend} Demand
                      </span>
                    </div>

                    {/* Action Button */}
                    <div className="pt-2">
                      <AccessibleButton
                        onClick={() => {
                          setSelectedProduct(relationship);
                          setStockChange(0);
                          setChangeType('add');
                        }}
                        variant="primary"
                        className="w-full group-hover:bg-blue-700 transition-colors duration-200"
                      >
                        <span className="mr-2">📊</span>
                        Adjust Stock
                      </AccessibleButton>
                    </div>
                  </div>

                  {/* Hover Effect Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-blue-500/0 to-blue-500/0 group-hover:from-blue-500/5 group-hover:to-blue-500/10 transition-all duration-300 pointer-events-none rounded-xl"></div>
                </div>
              ))}
            </div>

            {/* Empty State */}
            {relationships.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">📦</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Relationships Found</h3>
                <p className="text-gray-500 dark:text-gray-400">Start adding products and making sales to see inventory-sales relationships.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'optimization' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Inventory Optimization</h2>
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1 text-sm text-gray-600 dark:text-gray-400">
                  <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                  <span>AI Recommendations</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {optimization.map((opt, index) => (
                <div key={opt.productId} className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
                  {/* Priority Badge */}
                  <div className="absolute top-4 right-4">
                    <div className="relative">
                      <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center shadow-lg">
                        <span className="text-white text-sm font-bold">#{index + 1}</span>
                      </div>
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs">⚡</span>
                      </div>
                    </div>
                  </div>

                  {/* Header */}
                  <div className="p-6 pb-4">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <span className="text-white text-lg font-bold">
                          {opt.productName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                          {opt.productName}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">ID: {opt.productId}</p>
                      </div>
                    </div>
                  </div>

                  {/* Optimization Stats */}
                  <div className="px-6 pb-6 space-y-4">
                    {/* Stock Comparison */}
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-gray-900 dark:text-white">
                            {formatNumber(opt.currentStock)}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">Current</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                            {formatNumber(opt.recommendedStock)}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">Recommended</div>
                        </div>
                      </div>

                      {/* Stock Level Indicator */}
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                          <span>Current</span>
                          <span>Recommended</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3">
                          <div
                            className="h-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(100, (opt.currentStock / Math.max(opt.recommendedStock, 1)) * 100)}%`
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    {/* Reorder Information */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 text-center">
                        <div className="text-lg font-semibold text-green-600 dark:text-green-400">
                          {formatNumber(opt.reorderPoint)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Reorder Point</div>
                      </div>
                      <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-3 text-center">
                        <div className="text-lg font-semibold text-purple-600 dark:text-purple-400">
                          {formatNumber(opt.reorderQuantity)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Reorder Qty</div>
                      </div>
                    </div>

                    {/* Benefits */}
                    <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg p-4">
                      <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Optimization Benefits</h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600 dark:text-gray-400">💰 Potential Savings</span>
                          <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                            {formatCurrency(opt.costSavings)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600 dark:text-gray-400">🛡️ Risk Reduction</span>
                          <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                            {(opt.stockoutRiskReduction * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="pt-2">
                      <AccessibleButton
                        onClick={() => {
                          setSelectedProduct(relationships.find(r => r.productId === opt.productId) || null);
                          setStockChange(opt.recommendedStock - opt.currentStock);
                          setChangeType('add');
                        }}
                        variant="primary"
                        className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 transition-all duration-200"
                      >
                        <span className="mr-2">🚀</span>
                        Apply Optimization
                      </AccessibleButton>
                    </div>
                  </div>

                  {/* Hover Effect Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-orange-500/0 to-orange-500/0 group-hover:from-orange-500/5 group-hover:to-orange-500/10 transition-all duration-300 pointer-events-none rounded-xl"></div>
                </div>
              ))}
            </div>

            {/* Empty State */}
            {optimization.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">⚡</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Optimization Needed</h3>
                <p className="text-gray-500 dark:text-gray-400">Your inventory is well-optimized! Check back later for new recommendations.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Stock Alerts</h2>
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1 text-sm text-gray-600 dark:text-gray-400">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span>Live Monitoring</span>
                </div>
                {realTimeMetrics?.stockAlerts && realTimeMetrics.stockAlerts.length > 0 && (
                  <span className="px-3 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded-full text-xs font-semibold">
                    {realTimeMetrics.stockAlerts.length} Active Alerts
                  </span>
                )}
              </div>
            </div>

            {realTimeMetrics?.stockAlerts && realTimeMetrics.stockAlerts.length > 0 ? (
              <div className="space-y-4">
                {realTimeMetrics.stockAlerts.map((alert, index) => (
                  <div key={alert.productId} className={`group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border-2 overflow-hidden relative ${alert.alertType === 'out_of_stock'
                    ? 'border-red-200 dark:border-red-800 bg-gradient-to-r from-red-50 to-pink-50 dark:from-red-900/10 dark:to-pink-900/10'
                    : alert.alertType === 'low_stock'
                      ? 'border-yellow-200 dark:border-yellow-800 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/10 dark:to-orange-900/10'
                      : 'border-orange-200 dark:border-orange-800 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/10 dark:to-red-900/10'
                    }`}>
                    {/* Priority Badge */}
                    <div className="absolute top-4 right-4">
                      <div className="relative">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg ${alert.alertType === 'out_of_stock'
                          ? 'bg-red-500'
                          : alert.alertType === 'low_stock'
                            ? 'bg-yellow-500'
                            : 'bg-orange-500'
                          }`}>
                          <span className="text-white text-sm font-bold">#{index + 1}</span>
                        </div>
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center">
                          <span className="text-xs">
                            {alert.alertType === 'out_of_stock' ? '🚫' : alert.alertType === 'low_stock' ? '⚠️' : '⏰'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="flex items-start space-x-4">
                        {/* Alert Icon */}
                        <div className={`p-3 rounded-xl ${alert.alertType === 'out_of_stock'
                          ? 'bg-red-100 dark:bg-red-900'
                          : alert.alertType === 'low_stock'
                            ? 'bg-yellow-100 dark:bg-yellow-900'
                            : 'bg-orange-100 dark:bg-orange-900'
                          }`}>
                          <span className="text-2xl">
                            {alert.alertType === 'out_of_stock' ? '🚫' : alert.alertType === 'low_stock' ? '⚠️' : '⏰'}
                          </span>
                        </div>

                        {/* Alert Content */}
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                              {alert.productName}
                            </h3>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${alert.alertType === 'out_of_stock'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : alert.alertType === 'low_stock'
                                ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                : 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                              }`}>
                              {alert.alertType.replace('_', ' ').toUpperCase()}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                              <div className="text-lg font-bold text-red-600 dark:text-red-400">
                                {alert.currentStock}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">Current Stock</div>
                            </div>
                            <div className="bg-white dark:bg-gray-700 rounded-lg p-3 text-center">
                              <div className="text-lg font-bold text-green-600 dark:text-green-400">
                                {alert.minimumStock}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">Required</div>
                            </div>
                          </div>

                          {/* Stock Level Progress */}
                          <div className="mb-4">
                            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                              <span>Current: {alert.currentStock}</span>
                              <span>Required: {alert.minimumStock}</span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full transition-all duration-300 ${alert.alertType === 'out_of_stock'
                                  ? 'bg-red-500'
                                  : alert.alertType === 'low_stock'
                                    ? 'bg-yellow-500'
                                    : 'bg-orange-500'
                                  }`}
                                style={{
                                  width: `${Math.min(100, (alert.currentStock / Math.max(alert.minimumStock, 1)) * 100)}%`
                                }}
                              ></div>
                            </div>
                          </div>

                          {/* Action Button */}
                          <div className="flex items-center justify-between">
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              <span className="font-medium">Shortage:</span> {alert.minimumStock - alert.currentStock} units
                            </div>
                            <AccessibleButton
                              onClick={() => {
                                setSelectedProduct(relationships.find(r => r.productId === alert.productId) || null);
                                setStockChange(alert.minimumStock - alert.currentStock);
                                setChangeType('add');
                              }}
                              variant="primary"
                              className={`${alert.alertType === 'out_of_stock'
                                ? 'bg-red-600 hover:bg-red-700'
                                : alert.alertType === 'low_stock'
                                  ? 'bg-yellow-600 hover:bg-yellow-700'
                                  : 'bg-orange-600 hover:bg-orange-700'
                                } transition-all duration-200`}
                            >
                              <span className="mr-2">📦</span>
                              Restock Now
                            </AccessibleButton>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Hover Effect Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-red-500/0 to-red-500/0 group-hover:from-red-500/5 group-hover:to-red-500/10 transition-all duration-300 pointer-events-none rounded-xl"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">✅</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">All Systems Green!</h3>
                <p className="text-gray-500 dark:text-gray-400">No stock alerts at the moment. Your inventory is well-managed!</p>
                <div className="mt-4 flex items-center justify-center space-x-1 text-sm text-green-600 dark:text-green-400">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span>Live monitoring active</span>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'trends' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Trends & Predictions</h2>
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1 text-sm text-gray-600 dark:text-gray-400">
                  <div className="w-3 h-3 bg-purple-500 rounded-full animate-pulse"></div>
                  <span>AI Predictions</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Sales Trend Line Chart */}
              <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Sales Trend (Last 7 Days)</h3>
                    <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                      <span className="text-lg">📈</span>
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={salesAnalytics?.salesByDay || []} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#6b7280' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="sales" stroke="#2563eb" name="Sales" strokeWidth={3} dot={{ r: 4, fill: '#2563eb' }} />
                      <Line type="monotone" dataKey="revenue" stroke="#16a34a" name="Revenue" strokeWidth={3} dot={{ r: 4, fill: '#16a34a' }} yAxisId={1} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Top Products Bar Chart */}
              <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Top Products</h3>
                    <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                      <span className="text-lg">🏆</span>
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={realTimeMetrics?.topSellingProducts || []} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="productName" tick={{ fontSize: 12, fill: '#6b7280' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }}
                      />
                      <Legend />
                      <Bar dataKey="quantitySold" fill="#2563eb" name="Sold" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="revenue" fill="#16a34a" name="Revenue" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Stock Prediction for Selected Product */}
              <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden col-span-1 lg:col-span-2">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Stock Prediction</h3>
                    <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                      <span className="text-lg">🔮</span>
                    </div>
                  </div>
                  {selectedProduct ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <AreaChart data={getStockPredictionData(selectedProduct)} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#6b7280' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                          }}
                        />
                        <Legend />
                        <Area type="monotone" dataKey="stock" stroke="#2563eb" fill="url(#stockGradient)" name="Stock Level" />
                        <Line type="monotone" dataKey="predicted" stroke="#f59e42" name="Predicted Stock" strokeDasharray="5 5" strokeWidth={2} />
                        <defs>
                          <linearGradient id="stockGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0.1} />
                          </linearGradient>
                        </defs>
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                        <span className="text-3xl">🔮</span>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Select a Product</h3>
                      <p className="text-gray-500 dark:text-gray-400">Choose a product in the Relationships tab to see AI-powered stock predictions.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'predictions' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">AI-Powered Stock Predictions</h2>
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1 text-sm text-gray-600 dark:text-gray-400">
                  <div className="w-3 h-3 bg-purple-500 rounded-full animate-pulse"></div>
                  <span>Machine Learning Active</span>
                </div>
              </div>
            </div>

            {/* AI Prediction Metrics Overview */}
            {aiPredictionMetrics && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {/* Total Predictions */}
                <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-50/50 to-indigo-50/50 dark:from-purple-900/10 dark:to-indigo-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <span className="text-2xl">🤖</span>
                      </div>
                      <div className="flex items-center space-x-1 text-sm text-purple-600 dark:text-purple-400">
                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                        <span>AI</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Total Predictions</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{formatNumber(aiPredictionMetrics.totalPredictions)}</p>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400">Accuracy:</span>
                        <span className="font-semibold text-purple-600 dark:text-purple-400">{(aiPredictionMetrics.averagePredictionAccuracy * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* High Confidence Predictions */}
                <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-green-50/50 to-emerald-50/50 dark:from-green-900/10 dark:to-emerald-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <span className="text-2xl">🎯</span>
                      </div>
                      <div className="flex items-center space-x-1 text-sm text-green-600 dark:text-green-400">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span>High</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">High Confidence</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{formatNumber(aiPredictionMetrics.highConfidencePredictions)}</p>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400">Predictions</span>
                        <span className="font-semibold text-green-600 dark:text-green-400">{'>'}80%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Critical Stockout Risk */}
                <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-red-50/50 to-pink-50/50 dark:from-red-900/10 dark:to-pink-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-3 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <span className="text-2xl">🚨</span>
                      </div>
                      <div className="flex items-center space-x-1 text-sm text-red-600 dark:text-red-400">
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                        <span>Critical</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Critical Risk</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{formatNumber(aiPredictionMetrics.criticalStockoutRisk)}</p>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400">Products</span>
                        <span className="font-semibold text-red-600 dark:text-red-400">Immediate</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Seasonal Products */}
                <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-orange-50/50 to-yellow-50/50 dark:from-orange-900/10 dark:to-yellow-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-3 bg-gradient-to-br from-orange-500 to-yellow-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <span className="text-2xl">🌤️</span>
                      </div>
                      <div className="flex items-center space-x-1 text-sm text-orange-600 dark:text-orange-400">
                        <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                        <span>Seasonal</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Seasonal Products</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{formatNumber(aiPredictionMetrics.seasonalProducts)}</p>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 dark:text-gray-400">Patterns</span>
                        <span className="font-semibold text-orange-600 dark:text-orange-400">Detected</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* AI Prediction Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Top Predicted Stockouts */}
              <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">🚨 Critical Stockout Predictions</h3>
                    <div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg">
                      <span className="text-lg">⚠️</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {aiPredictionMetrics?.topPredictedStockouts.map((prediction, index) => (
                      <div key={prediction.productId} className="group/item bg-gradient-to-r from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 hover:shadow-md transition-all duration-300">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center">
                              <span className="text-white text-sm font-bold">#{index + 1}</span>
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900 dark:text-white">{prediction.productName}</h4>
                              <p className="text-sm text-gray-600 dark:text-gray-400">Current: {prediction.currentStock} units</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`px-2 py-1 rounded-full text-xs font-medium ${prediction.stockoutPrediction.riskLevel === 'critical'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                              }`}>
                              {prediction.stockoutPrediction.riskLevel.toUpperCase()}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              {(prediction.stockoutPrediction.confidence * 100).toFixed(0)}% confidence
                            </p>
                          </div>
                        </div>

                        {prediction.stockoutPrediction.predictedDate && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600 dark:text-gray-400">Predicted stockout:</span>
                            <span className="font-semibold text-red-600 dark:text-red-400">
                              {prediction.stockoutPrediction.predictedDate.toLocaleDateString()}
                            </span>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between text-sm">
                          <span className="text-gray-600 dark:text-gray-400">Recommended reorder:</span>
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            {prediction.reorderPrediction.recommendedQuantity} units
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* AI Insights and Recommendations */}
              <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">🤖 AI Insights</h3>
                    <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                      <span className="text-lg">💡</span>
                    </div>
                  </div>

                  {stockPredictions.length > 0 && (
                    <div className="space-y-4">
                      {/* Key Insights */}
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                        <h4 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                          <span className="mr-2">🔍</span>
                          Key Factors
                        </h4>
                        <ul className="space-y-1 text-sm text-gray-700 dark:text-gray-300">
                          {stockPredictions[0]?.aiInsights.keyFactors.slice(0, 3).map((factor, index) => (
                            <li key={index} className="flex items-center">
                              <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                              {factor}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Recommendations */}
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
                        <h4 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                          <span className="mr-2">📋</span>
                          Recommendations
                        </h4>
                        <ul className="space-y-1 text-sm text-gray-700 dark:text-gray-300">
                          {stockPredictions[0]?.aiInsights.recommendations.slice(0, 3).map((rec, index) => (
                            <li key={index} className="flex items-center">
                              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                              {rec}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Risk Factors */}
                      <div className="bg-gradient-to-r from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
                        <h4 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                          <span className="mr-2">⚠️</span>
                          Risk Factors
                        </h4>
                        <ul className="space-y-1 text-sm text-gray-700 dark:text-gray-300">
                          {stockPredictions[0]?.aiInsights.riskFactors.slice(0, 3).map((risk, index) => (
                            <li key={index} className="flex items-center">
                              <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                              {risk}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Detailed Predictions Table */}
            <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">📊 Detailed AI Predictions</h3>
                  <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                    <span className="text-lg">🔮</span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Product</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Current Stock</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Predicted Demand (7d)</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Stockout Risk</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Reorder Urgency</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">AI Confidence</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {stockPredictions.map((prediction) => (
                        <tr key={prediction.productId} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-3">
                                <span className="text-white text-sm font-bold">
                                  {prediction.productName.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div>
                                <div className="text-sm font-medium text-gray-900 dark:text-white">{prediction.productName}</div>
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                  {prediction.seasonalFactors.isSeasonal ? `🌤️ ${prediction.seasonalFactors.peakSeason}` : '📅 Regular'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900 dark:text-white font-medium">{prediction.currentStock}</div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">units</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900 dark:text-white font-medium">{prediction.predictedDemand.next7Days}</div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">units</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStockoutRiskColor(prediction.stockoutPrediction.riskLevel)}`}>
                              {prediction.stockoutPrediction.riskLevel.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${prediction.reorderPrediction.urgency === 'critical' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                              prediction.reorderPrediction.urgency === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200' :
                                prediction.reorderPrediction.urgency === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                                  'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              }`}>
                              {prediction.reorderPrediction.urgency.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2 mr-2">
                                <div
                                  className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                                  style={{ width: `${prediction.stockoutPrediction.confidence * 100}%` }}
                                ></div>
                              </div>
                              <span className="text-sm text-gray-900 dark:text-white font-medium">
                                {(prediction.stockoutPrediction.confidence * 100).toFixed(0)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Stock Adjustment Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                Adjust Stock: {selectedProduct.productName}
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Change Type
                  </label>
                  <select
                    value={changeType}
                    onChange={(e) => setChangeType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="add">Add Stock</option>
                    <option value="remove">Remove Stock</option>
                    <option value="adjust">Adjust Stock</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    value={stockChange}
                    onChange={(e) => setStockChange(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Enter quantity"
                  />
                </div>

                <div className="flex space-x-3">
                  <AccessibleButton
                    onClick={() => handleStockChange(selectedProduct.productId, stockChange, changeType)}
                    variant="primary"
                    className="flex-1"
                  >
                    Calculate Impact
                  </AccessibleButton>
                  <AccessibleButton
                    onClick={() => setSelectedProduct(null)}
                    variant="secondary"
                    className="flex-1"
                  >
                    Cancel
                  </AccessibleButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Impact Modal */}
      {showImpactModal && impactData && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white dark:bg-gray-800">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                Sales Impact Analysis
              </h3>

              <div className="space-y-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 dark:text-white mb-2">{impactData.productName}</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Sales Before:</span>
                      <span className="font-medium text-gray-900 dark:text-white">{formatNumber(impactData.salesBefore)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Sales After:</span>
                      <span className="font-medium text-gray-900 dark:text-white">{formatNumber(impactData.salesAfter)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Revenue Impact:</span>
                      <span className="font-medium text-green-600 dark:text-green-400">{formatCurrency(impactData.revenueImpact)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Customer Satisfaction:</span>
                      <span className="font-medium text-gray-900 dark:text-white">{impactData.customerSatisfaction.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <AccessibleButton
                    onClick={() => setShowImpactModal(false)}
                    variant="primary"
                    className="flex-1"
                  >
                    Close
                  </AccessibleButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper function for stock prediction data
function getStockPredictionData(product: InventorySalesRelationship) {
  // Use averageDailySales to project stock for next 14 days
  const data = [];
  const today = new Date();
  let stock = product.currentStock;
  for (let i = 0; i < 14; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const predicted = Math.max(0, stock - product.averageDailySales * i);
    data.push({
      date: date.toISOString().split('T')[0],
      stock: i === 0 ? stock : null,
      predicted
    });
  }
  return data;
}

export default InventorySalesRelationshipComponent; 