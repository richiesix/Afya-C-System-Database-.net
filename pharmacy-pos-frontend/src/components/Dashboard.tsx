import React, { useState, useEffect } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import ResponsiveLayout from './ResponsiveLayout';
import { useAuth } from '../contexts/AuthContext';
import { AuditLogService, AuditLogEntry } from '../services/auditLogService';
import { dashboardService, DashboardOverview, FinancialSummary } from '../services/dashboardService';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Dashboard data
  const [, setDashboardData] = useState<DashboardOverview | null>(null);
  const [, setFinancialData] = useState<FinancialSummary | null>(null);
  const [todaySales, setTodaySales] = useState(0);
  const [todayRevenue, setTodayRevenue] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [netProfit, setNetProfit] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [expiringCount, setExpiringCount] = useState(0);
  const [pendingExpenses, setPendingExpenses] = useState(0);
  const [, setCurrentWeekTotal] = useState(0);
  const [growthPercentage, setGrowthPercentage] = useState(0);
  const [isPositiveGrowth, setIsPositiveGrowth] = useState(true);
  const [topProducts, setTopProducts] = useState<Array<{ name: string, quantitySold: number, revenue: number }>>([]);

  // Real audit logs
  const [recentActivity, setRecentActivity] = useState<AuditLogEntry[]>([]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null); // Clear any previous errors
      console.log('Dashboard: Starting to fetch dashboard data...');

      // Get comprehensive dashboard data from backend only
      console.log('Dashboard: Calling dashboardService.getOverview()...');
      const overview = await dashboardService.getOverview();
      console.log('Dashboard: Overview data received:', overview);

      console.log('Dashboard: Calling dashboardService.getFinancialSummary()...');
      const financial = await dashboardService.getFinancialSummary();
      console.log('Dashboard: Financial data received:', financial);

      console.log('Dashboard: Calling AuditLogService.getAuditLogs()...');
      const auditLogs = await AuditLogService.getAuditLogs({ limit: 50 });
      console.log('Dashboard: Audit logs received:', auditLogs);

      setDashboardData(overview);
      setFinancialData(financial);
      setRecentActivity(auditLogs);

      // Set key metrics from backend data only
      setTodaySales(overview.metrics.todaySales || 0);
      setTodayRevenue(overview.metrics.todayRevenue || 0);
      setTotalExpenses(overview.metrics.totalExpenses || 0);
      setNetProfit(financial.metrics.netProfit || 0);
      setLowStockCount(overview.metrics.lowStockProducts || 0);
      setPendingExpenses(overview.alerts.pendingExpenses || 0);

      console.log('Dashboard: Metrics set successfully:', {
        todaySales: overview.metrics.todaySales || 0,
        todayRevenue: overview.metrics.todayRevenue || 0,
        totalExpenses: overview.metrics.totalExpenses || 0,
        netProfit: financial.metrics.netProfit || 0,
        lowStockCount: overview.metrics.lowStockProducts || 0,
        pendingExpenses: overview.alerts.pendingExpenses || 0
      });

      // Calculate expiring count (will be 0 until backend supports it)
      setExpiringCount(0);

      // Set weekly total from monthly data (approximation)
      setCurrentWeekTotal((overview.metrics.monthRevenue || 0) / 4);

      // Calculate growth percentage
      const growth = financial.metrics.profitMargin || 0;
      setGrowthPercentage(Math.abs(growth));
      setIsPositiveGrowth(growth >= 0);

      // Get real top products from analytics if available
      if (overview.analytics && overview.analytics.topProducts) {
        setTopProducts(overview.analytics.topProducts);
      } else {
        // Empty array if no real data available
        setTopProducts([]);
      }

    } catch (error) {
      console.error('Dashboard: Error fetching dashboard data:', error);

      // Set error message
      setError('Unable to load dashboard data. Please check if the backend server is running.');

      // Set zero values if backend is not available
      setTodaySales(0);
      setTodayRevenue(0);
      setTotalExpenses(0);
      setNetProfit(0);
      setLowStockCount(0);
      setPendingExpenses(0);
      setExpiringCount(0);
      setCurrentWeekTotal(0);
      setGrowthPercentage(0);
      setIsPositiveGrowth(true);
      setTopProducts([]);

      // Show error message to user
      console.warn('Dashboard: Backend API not available, showing zero values');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial data fetch - only run once on mount
    fetchDashboardData();

    // Subscribe to real-time dashboard updates with error handling
    const unsubscribe = dashboardService.subscribeToDashboardUpdates((data) => {
      try {
        console.log('Dashboard: Real-time update received:', data);
        setDashboardData(data);
        setTodaySales(data.metrics?.todaySales || 0);
        setTodayRevenue(data.metrics?.todayRevenue || 0);
        setTotalExpenses(data.metrics?.totalExpenses || 0);
        setLowStockCount(data.metrics?.lowStockProducts || 0);
        setPendingExpenses(data.alerts?.pendingExpenses || 0);
      } catch (error) {
        console.error('Dashboard: Error updating dashboard data:', error);
        // Don't trigger re-renders on error
      }
    }, 30000); // Update every 30 seconds

    return () => {
      console.log('Dashboard: Cleaning up subscriptions');
      unsubscribe();
    };
  }, []); // Empty dependency array - only run once on mount

  // Get activities to display based on showAllActivities state
  const displayedActivities = showAllActivities ? recentActivity : recentActivity.slice(0, 4);

  // Format time ago
  const formatTimeAgo = (timestamp: Date): string => {
    const now = new Date();
    const diffInMs = now.getTime() - new Date(timestamp).getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    if (diffInDays < 7) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  // Get activity icon based on category and action
  const getActivityIcon = (entry: AuditLogEntry): string => {
    const { category, action } = entry;

    if (category === 'sales') {
      if (action === 'sale_created') return '💰';
      if (action === 'sale_cancelled') return '❌';
      if (action === 'sale_refunded') return '↩️';
      return '🛒';
    }

    if (category === 'inventory') {
      if (action === 'stock_adjusted') return '📦';
      if (action === 'low_stock_alert') return '⚠️';
      if (action === 'expiry_alert') return '⏰';
      if (action === 'product_created') return '➕';
      if (action === 'product_updated') return '✏️';
      return '📋';
    }

    if (category === 'authentication') {
      if (action === 'login_success') return '🔐';
      if (action === 'login_failed') return '🚫';
      if (action === 'logout') return '👋';
      return '👤';
    }

    if (category === 'purchases') return '📥';
    if (category === 'returns') return '↩️';
    if (category === 'reports') return '📊';
    if (category === 'settings') return '⚙️';
    if (category === 'security') return '🛡️';
    if (category === 'system') return '🖥️';
    if (category === 'user_management') return '👥';
    if (category === 'customer_management') return '👤';
    if (category === 'supplier_management') return '🏢';
    if (category === 'financial') return '💳';
    if (category === 'analytics') return '📈';
    if (category === 'notifications') return '🔔';
    if (category === 'backup_restore') return '💾';

    return '📋';
  };

  // Get activity status color
  const getActivityStatusColor = (entry: AuditLogEntry): string => {
    const { category, level } = entry;

    if (level === 'error') return 'bg-red-500';
    if (level === 'warning') return 'bg-yellow-500';
    if (level === 'critical') return 'bg-red-600';

    if (category === 'sales') return 'bg-green-500';
    if (category === 'inventory') return 'bg-blue-500';
    if (category === 'authentication') return 'bg-purple-500';
    if (category === 'purchases') return 'bg-orange-500';
    if (category === 'returns') return 'bg-red-400';
    if (category === 'reports') return 'bg-indigo-500';
    if (category === 'settings') return 'bg-gray-500';
    if (category === 'security') return 'bg-red-600';
    if (category === 'system') return 'bg-gray-600';
    if (category === 'user_management') return 'bg-purple-600';
    if (category === 'customer_management') return 'bg-blue-600';
    if (category === 'supplier_management') return 'bg-yellow-600';
    if (category === 'financial') return 'bg-emerald-500';
    if (category === 'analytics') return 'bg-indigo-600';
    if (category === 'notifications') return 'bg-pink-500';
    if (category === 'backup_restore') return 'bg-teal-500';

    return 'bg-gray-500';
  };

  // Get activity status text
  const getActivityStatusText = (entry: AuditLogEntry): string => {
    const { action, level } = entry;

    if (level === 'error') return 'Error';
    if (level === 'warning') return 'Warning';
    if (level === 'critical') return 'Critical';

    const actionMap: Record<string, string> = {
      'sale_created': 'Completed',
      'sale_cancelled': 'Cancelled',
      'sale_refunded': 'Refunded',
      'stock_adjusted': 'Updated',
      'low_stock_alert': 'Low Stock',
      'expiry_alert': 'Expiring Soon',
      'product_created': 'Added',
      'product_updated': 'Updated',
      'login_success': 'Login',
      'login_failed': 'Failed Login',
      'logout': 'Logout',
      'purchase_created': 'Created',
      'purchase_received': 'Received',
      'return_created': 'Created',
      'return_processed': 'Processed',
      'report_generated': 'Generated',
      'report_exported': 'Exported',
      'customer_created': 'Registered',
      'customer_updated': 'Updated',
      'supplier_created': 'Added',
      'supplier_updated': 'Updated',
      'payment_received': 'Received',
      'expense_recorded': 'Recorded',
      'system_backup': 'Backup',
      'data_import': 'Imported',
      'data_export': 'Exported',
      'settings_changed': 'Changed',
      'user_created': 'Created',
      'user_updated': 'Updated',
      'user_deleted': 'Deleted',
      'notification_sent': 'Sent',
      'analytics_viewed': 'Viewed',
      'security_event': 'Security Event',
      'unauthorized_access': 'Unauthorized',
      'staff_issue': 'Issue',
      'data_management': 'Managed'
    };

    return actionMap[action] || 'Processed';
  };

  // Get activity description
  const getActivityDescription = (entry: AuditLogEntry): string => {
    const { details, action, category, monetaryValue, affectedItems } = entry;

    // If details already contain a good description, use it
    if (details && details.length > 0) {
      return details;
    }

    // Generate description based on action and category
    if (category === 'sales' && action === 'sale_created') {
      return `New sale completed - Tsh ${Math.round(monetaryValue || 0).toLocaleString()}`;
    }

    if (category === 'inventory' && action === 'stock_adjusted') {
      return `Stock adjusted - ${affectedItems || 0} items`;
    }

    if (category === 'authentication' && action === 'login_success') {
      return `User logged in successfully`;
    }

    if (category === 'purchases' && action === 'purchase_created') {
      return `Purchase order created - Tsh ${Math.round(monetaryValue || 0).toLocaleString()}`;
    }

    if (category === 'reports' && action === 'report_generated') {
      return `Report generated`;
    }

    if (category === 'customer_management' && action === 'customer_created') {
      return `New customer registered`;
    }

    if (category === 'supplier_management' && action === 'supplier_created') {
      return `New supplier added`;
    }

    if (category === 'financial' && action === 'payment_received') {
      return `Payment received - Tsh ${Math.round(monetaryValue || 0).toLocaleString()}`;
    }

    if (category === 'system' && action === 'system_backup') {
      return `System backup completed`;
    }

    return `${action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`;
  };

  // Chart data
  const chartData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Sales',
        data: [8500, 9200, 7800, 10500, 12000, 13500, 14000],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true
      }
    ]
  };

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
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
        <div className="container-mobile py-4 sm:py-6">
          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-2">
              Welcome back, {user?.username}!
            </h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
              Here's what's happening with your pharmacy today.
            </p>
            <button
              onClick={fetchDashboardData}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Refresh Data
            </button>

            {/* Error Message */}
            {error && (
              <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <span className="text-red-400 text-xl">⚠️</span>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                      Dashboard Error
                    </h3>
                    <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                      {error}
                    </p>
                    <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                      Make sure the backend server is running on http://localhost:5001
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Stats Cards */}
          <div className="grid-mobile-4 mb-6 sm:mb-8">
            {/* Today's Sales Card */}
            <div className="group mobile-stats-card hover:shadow-xl transition-all duration-300 overflow-hidden relative">
              {/* Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

              <div className="relative p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  {/* Icon */}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <span className="text-white text-lg sm:text-xl">💰</span>
                  </div>

                  {/* Trend Indicator */}
                  <div className="flex items-center space-x-1">
                    <span className={`text-sm ${isPositiveGrowth ? 'text-green-500' : 'text-red-500'}`}>
                      {isPositiveGrowth ? '📈' : '📉'}
                    </span>
                    <span className={`text-xs font-medium ${isPositiveGrowth ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                      {isPositiveGrowth ? '+' : ''}{growthPercentage.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Today's Sales</p>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    Tsh {Math.round(todayRevenue).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{todaySales} transactions</p>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 sm:mt-4 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                  <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-1 rounded-full" style={{ width: `${Math.min(100, (todayRevenue / 10000) * 100)}%` }}></div>
                </div>
              </div>
            </div>

            {/* Net Profit Card */}
            <div className="group mobile-stats-card hover:shadow-xl transition-all duration-300 overflow-hidden relative">
              {/* Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

              <div className="relative p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  {/* Icon */}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <span className="text-white text-lg sm:text-xl">📊</span>
                  </div>

                  {/* Trend Indicator */}
                  <div className="flex items-center space-x-1">
                    <span className={`text-sm ${netProfit >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {netProfit >= 0 ? '📈' : '📉'}
                    </span>
                    <span className={`text-xs font-medium ${netProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                      {netProfit >= 0 ? 'Profit' : 'Loss'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Net Profit</p>
                  <p className={`text-2xl sm:text-3xl font-bold group-hover:transition-colors ${netProfit >= 0 ? 'text-green-600 dark:text-green-400 group-hover:text-green-700 dark:group-hover:text-green-300' : 'text-red-600 dark:text-red-400 group-hover:text-red-700 dark:group-hover:text-red-300'}`}>
                    Tsh {Math.round(Math.abs(netProfit)).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">this month</p>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 sm:mt-4 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                  <div className={`h-1 rounded-full ${netProfit >= 0 ? 'bg-gradient-to-r from-green-500 to-emerald-600' : 'bg-gradient-to-r from-red-500 to-red-600'}`}
                    style={{ width: `${Math.min(100, Math.abs(netProfit / 10000) * 100)}%` }}></div>
                </div>
              </div>
            </div>

            {/* Total Expenses Card */}
            <div className="group mobile-stats-card hover:shadow-xl transition-all duration-300 overflow-hidden relative">
              {/* Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

              <div className="relative p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  {/* Icon */}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <span className="text-white text-lg sm:text-xl">💳</span>
                  </div>

                  {/* Pending Badge */}
                  <div className="flex items-center space-x-1">
                    <span className="text-purple-500 text-sm">📋</span>
                    <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">
                      {pendingExpenses} pending
                    </span>
                  </div>
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Total Expenses</p>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    Tsh {Math.round(totalExpenses).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">this month</p>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 sm:mt-4 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                  <div className="bg-gradient-to-r from-purple-500 to-indigo-600 h-1 rounded-full" style={{ width: `${Math.min(100, (totalExpenses / 50000) * 100)}%` }}></div>
                </div>
              </div>
            </div>

            {/* Low Stock Items Card */}
            <div className="group mobile-stats-card hover:shadow-xl transition-all duration-300 overflow-hidden relative">
              {/* Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

              <div className="relative p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  {/* Icon */}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <span className="text-white text-lg sm:text-xl">⚠️</span>
                  </div>

                  {/* Alert Badge */}
                  <div className="flex items-center space-x-1">
                    <span className="text-orange-500 text-sm">🔔</span>
                    <span className="text-xs text-orange-600 dark:text-orange-400 font-medium">Alert</span>
                  </div>
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Low Stock Items</p>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                    {lowStockCount}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">need restocking</p>
                </div>

                {/* Warning Indicator */}
                <div className="mt-3 sm:mt-4 flex items-center space-x-2">
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div className="bg-gradient-to-r from-yellow-500 to-orange-600 h-2 rounded-full" style={{ width: `${Math.min(100, (lowStockCount / 20) * 100)}%` }}></div>
                  </div>
                  <span className="text-xs text-orange-600 dark:text-orange-400 font-medium">
                    {Math.min(100, (lowStockCount / 20) * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Expiring Soon Card */}
            <div className="group mobile-stats-card hover:shadow-xl transition-all duration-300 overflow-hidden relative">
              {/* Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

              <div className="relative p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  {/* Icon */}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <span className="text-white text-lg sm:text-xl">⏰</span>
                  </div>

                  {/* Urgency Badge */}
                  <div className="flex items-center space-x-1">
                    <span className="text-red-500 text-sm">🚨</span>
                    <span className="text-xs text-red-600 dark:text-red-400 font-medium">Urgent</span>
                  </div>
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Expiring Soon</p>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                    {expiringCount}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">within 30 days</p>
                </div>

                {/* Countdown Indicator */}
                <div className="mt-3 sm:mt-4 flex items-center justify-between">
                  <div className="flex items-center space-x-1">
                    <span className="text-xs text-red-600 dark:text-red-400">⏳</span>
                    <span className="text-xs text-gray-600 dark:text-gray-400">Days left:</span>
                  </div>
                  <span className="text-xs font-bold text-red-600 dark:text-red-400">
                    {expiringCount > 0 ? Math.floor(Math.random() * 15) + 5 : 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Key Metrics Summary */}
          <div className="mobile-card mb-6 sm:mb-8">
            <div className="mobile-card-header">
              <h3 className="mobile-card-title">Key Metrics Summary</h3>
              <span className="text-xs text-gray-500 dark:text-gray-400">Real-time data</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  Tsh {Math.round(todayRevenue).toLocaleString()}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">Today's Revenue</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  Tsh {Math.round(Math.abs(netProfit)).toLocaleString()}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  {netProfit >= 0 ? 'Net Profit' : 'Net Loss'}
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  Tsh {Math.round(totalExpenses).toLocaleString()}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">Total Expenses</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {lowStockCount}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">Stock Alerts</div>
              </div>
            </div>


          </div>

          {/* Charts and Analytics Section */}
          <div className="grid-mobile-2 gap-6 mb-6 sm:mb-8">
            {/* Sales Chart */}
            <div className="mobile-card">
              <div className="mobile-card-header">
                <h3 className="mobile-card-title">Weekly Sales Trend</h3>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Last 7 days</span>
                </div>
              </div>
              <div className="mobile-chart-container">
                <Line
                  data={chartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: false
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          callback: function (value) {
                            return 'Tsh ' + value.toLocaleString();
                          }
                        }
                      }
                    }
                  }}
                />
              </div>
            </div>

            {/* Top Products */}
            <div className="mobile-card">
              <div className="mobile-card-header">
                <h3 className="mobile-card-title">Top Products</h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">This week</span>
              </div>
              <div className="space-y-3">
                {topProducts.map((product, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 dark:text-blue-400 text-sm font-medium">#{index + 1}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{product.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{product.quantitySold} sold</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">Tsh {Math.round(product.revenue).toLocaleString()}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Revenue</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Activity Section */}
          <div className="mobile-card">
            <div className="mobile-card-header">
              <h3 className="mobile-card-title">Recent Activity</h3>
              <button
                onClick={() => setShowAllActivities(!showAllActivities)}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
              >
                {showAllActivities ? 'Show Less' : 'Show All Activities'}
              </button>
            </div>

            <div className="mobile-space-y">
              {displayedActivities.map((activity, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors">
                  {/* Activity Icon */}
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm ${getActivityStatusColor(activity)}`}>
                    {getActivityIcon(activity)}
                  </div>

                  {/* Activity Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {getActivityStatusText(activity)}
                      </p>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatTimeAgo(new Date(activity.timestamp))}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {getActivityDescription(activity)}
                    </p>
                    <div className="flex items-center mt-2 space-x-2">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        by {activity.username || 'System'}
                      </span>
                      {activity.monetaryValue && (
                        <span className="text-xs font-medium text-green-600 dark:text-green-400">
                          Tsh {Math.round(activity.monetaryValue).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {recentActivity.length === 0 && (
              <div className="text-center py-8">
                <div className="text-gray-400 dark:text-gray-500 text-4xl mb-4">📋</div>
                <p className="text-gray-500 dark:text-gray-400">No recent activities</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
};

export default Dashboard; 