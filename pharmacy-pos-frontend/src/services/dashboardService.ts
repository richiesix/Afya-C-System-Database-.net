import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('Dashboard API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export interface DashboardOverview {
  date: string;
  period: {
    today: string;
    startOfWeek: string;
    endOfWeek: string;
    startOfMonth: string;
    endOfMonth: string;
  };
  metrics: {
    // Product metrics
    totalProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalInventoryValue: number;

    // Sales metrics
    todaySales: number;
    todayRevenue: number;
    weekSales: number;
    weekRevenue: number;
    monthSales: number;
    monthRevenue: number;

    // Customer metrics
    totalCustomers: number;
    newCustomersThisMonth: number;
    activeCustomersThisMonth: number;

    // Financial metrics
    totalExpenses: number;
    monthExpenses: number;
    totalBalance: number;
    balancesByType: Record<string, number>;
  };
  analytics: {
    comprehensiveAnalytics: any;
    insights: any;
    trends: {
      salesTrend: string;
      revenueTrend: string;
      customerTrend: string;
    };
    topProducts?: Array<{
      name: string;
      quantitySold: number;
      revenue: number;
    }>;
  };
  insights: {
    insights: any[];
    recommendations: string[];
    predictions: any;
  };
  alerts: {
    lowStockAlerts: Array<{
      productId: number;
      productName: string;
      currentStock: number;
      minimumStock: number;
      unitPrice: number;
    }>;
    outOfStockAlerts: Array<{
      productId: number;
      productName: string;
      unitPrice: number;
    }>;
    pendingExpenses: number;
    pendingReturns: number;
    recentActivity: {
      lastSale?: string;
      lastExpense?: string;
      lastPurchase?: string;
    };
  };
}

export interface SalesSummary {
  period: {
    startDate: string;
    endDate: string;
  };
  metrics: {
    totalSales: number;
    totalRevenue: number;
    averageOrderValue: number;
    totalDiscounts: number;
    netRevenue: number;
    uniqueCustomers: number;
    averageItemsPerSale: number;
  };
  dailyBreakdown: Array<{
    date: string;
    sales: number;
    revenue: number;
    customers: number;
    averageOrderValue: number;
  }>;
  topProducts: Array<{
    productId: number;
    productName: string;
    totalQuantity: number;
    totalRevenue: number;
    averagePrice: number;
    salesCount: number;
  }>;
  customerAnalysis: {
    totalCustomers: number;
    averageOrderValue: number;
    topSpenders: Array<{
      customerId: number;
      totalPurchases: number;
      totalSpent: number;
      averageOrderValue: number;
      lastPurchase: string;
    }>;
    customerSegments: {
      highValue: number;
      mediumValue: number;
      lowValue: number;
    };
  };
}

export interface InventorySummary {
  metrics: {
    totalProducts: number;
    activeProducts: number;
    totalQuantity: number;
    totalValue: number;
    averagePrice: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
  categoryBreakdown: Array<{
    category: string;
    count: number;
    totalQuantity: number;
    totalValue: number;
    averagePrice: number;
    lowStockCount: number;
    outOfStockCount: number;
  }>;
  lowStockProducts: Array<{
    productId: number;
    productName: string;
    currentStock: number;
    minimumStock: number;
    unitPrice: number;
    category: string;
  }>;
  outOfStockProducts: Array<{
    productId: number;
    productName: string;
    unitPrice: number;
    category: string;
  }>;
  turnoverAnalysis: {
    averageTurnover: number;
    fastMovingProducts: number;
    slowMovingProducts: number;
  };
  valueAnalysis: {
    mostExpensiveProducts: Array<{
      productId: number;
      productName: string;
      unitPrice: number;
      quantity: number;
      totalValue: number;
    }>;
    highestValueProducts: Array<{
      productId: number;
      productName: string;
      unitPrice: number;
      quantity: number;
      totalValue: number;
    }>;
  };
}

export interface FinancialSummary {
  period: {
    startDate: string;
    endDate: string;
  };
  metrics: {
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    profitMargin: number;
    grossProfit: number;
    operatingExpenses: number;
  };
  expenseBreakdown: Array<{
    category: string;
    totalAmount: number;
    count: number;
    averageAmount: number;
    percentage: number;
  }>;
  revenueTrends: Array<{
    date: string;
    revenue: number;
    sales: number;
    averageOrderValue: number;
  }>;
  cashFlow: {
    netCashFlow: number;
    revenue: number;
    expenses: number;
    cashFlowRatio: number;
    operatingMargin: number;
  };
  financialRatios: {
    grossMargin: number;
    netMargin: number;
    returnOnInvestment: number;
  };
}

export interface CustomerSummary {
  period: {
    startDate: string;
    endDate: string;
  };
  metrics: {
    totalCustomers: number;
    newCustomers: number;
    activeCustomers: number;
    averageCustomerValue: number;
    customerRetentionRate: number;
  };
  customerSegments: {
    highValue: number;
    mediumValue: number;
    lowValue: number;
    inactive: number;
  };
  topCustomers: Array<{
    customerId: number;
    totalSpent: number;
    totalOrders: number;
    averageOrderValue: number;
    lastPurchase: string;
    totalItems: number;
  }>;
  retentionAnalysis: {
    retentionRate: number;
    churnRate: number;
    averageLifetime: number;
  };
  behaviorAnalysis: {
    averageOrderFrequency: number;
    preferredCategories: string[];
    peakShoppingHours: number[];
  };
}

export interface RealTimeMetrics {
  timestamp: string;
  today: {
    sales: number;
    revenue: number;
    customers: number;
  };
  lastHour: {
    sales: number;
    revenue: number;
  };
  alerts: {
    lowStockCount: number;
    outOfStockCount: number;
    pendingExpenses: number;
    pendingReturns: number;
  };
}

export interface PredictiveAnalytics {
  salesPrediction: {
    nextMonthRevenue: number;
    confidence: number;
    factors: string[];
  };
  inventoryPrediction: {
    recommendedStock: any[];
    stockoutRisk: string[];
    confidence: number;
  };
  customerPrediction: {
    predictedGrowth: number;
    newCustomers: number;
    confidence: number;
  };
  financialPrediction: {
    predictedRevenue: number;
    predictedProfit: number;
    confidence: number;
  };
  riskAssessment: {
    lowStockRisk: string;
    cashFlowRisk: string;
    customerChurnRisk: string;
    overallRisk: string;
  };
}

export interface DashboardNotifications {
  notifications: Array<{
    notificationID: number;
    title: string;
    message: string;
    type: string;
    category: string;
    createdAt: string;
    isRead: boolean;
  }>;
  alerts: {
    lowStockCount: number;
    expiringCount: number;
    pendingReturns: number;
    pendingExpenses: number;
    unreadNotifications: number;
    totalAlerts: number;
  };
}

class DashboardService {
  // Get comprehensive dashboard overview
  async getOverview(): Promise<DashboardOverview> {
    const response = await apiClient.get('/api/dashboard/overview');
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error('Failed to fetch dashboard overview');
  }

  // Get sales summary
  async getSalesSummary(startDate?: string, endDate?: string): Promise<SalesSummary> {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await apiClient.get(`/api/dashboard/sales-summary?${params.toString()}`);
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error('Failed to fetch sales summary');
  }

  // Get inventory summary
  async getInventorySummary(): Promise<InventorySummary> {
    const response = await apiClient.get('/api/dashboard/inventory-summary');
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error('Failed to fetch inventory summary');
  }

  // Get financial summary
  async getFinancialSummary(startDate?: string, endDate?: string): Promise<FinancialSummary> {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await apiClient.get(`/api/dashboard/financial-summary?${params.toString()}`);
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error('Failed to fetch financial summary');
  }

  // Get customer summary
  async getCustomerSummary(startDate?: string, endDate?: string): Promise<CustomerSummary> {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const response = await apiClient.get(`/api/dashboard/customer-summary?${params.toString()}`);
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error('Failed to fetch customer summary');
  }

  // Get real-time metrics
  async getRealTimeMetrics(): Promise<RealTimeMetrics> {
    const response = await apiClient.get('/api/dashboard/real-time-metrics');
    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    throw new Error('Failed to fetch real-time metrics');
  }

  // Get comprehensive analytics
  async getComprehensiveAnalytics(startDate?: string, endDate?: string): Promise<any> {
    // For now, return empty analytics until backend implements this endpoint
    return {
      insights: [],
      trends: {},
      recommendations: []
    };
  }

  // Get predictive analytics
  async getPredictiveAnalytics(): Promise<PredictiveAnalytics> {
    // For now, return empty analytics until backend implements this endpoint
    return {
      salesPrediction: { nextMonthRevenue: 0, confidence: 0, factors: [] },
      inventoryPrediction: { recommendedStock: [], stockoutRisk: [], confidence: 0 },
      customerPrediction: { predictedGrowth: 0, newCustomers: 0, confidence: 0 },
      financialPrediction: { predictedRevenue: 0, predictedProfit: 0, confidence: 0 },
      riskAssessment: { lowStockRisk: 'low', cashFlowRisk: 'low', customerChurnRisk: 'low', overallRisk: 'low' }
    };
  }

  // Get cross-entity insights
  async getCrossEntityInsights(): Promise<any[]> {
    // For now, return empty insights until backend implements this endpoint
    return [];
  }

  // Get trend analysis
  async getTrendAnalysis(metric: string, startDate?: string, endDate?: string): Promise<any> {
    // For now, return empty trends until backend implements this endpoint
    return { trends: [], analysis: {} };
  }

  // Get performance metrics
  async getPerformanceMetrics(startDate?: string, endDate?: string): Promise<any> {
    // For now, return empty metrics until backend implements this endpoint
    return { metrics: {}, performance: {} };
  }

  // Get dashboard notifications
  async getDashboardNotifications(): Promise<DashboardNotifications> {
    // For now, return empty notifications until backend implements this endpoint
    return {
      notifications: [],
      alerts: {
        lowStockCount: 0,
        expiringCount: 0,
        pendingReturns: 0,
        pendingExpenses: 0,
        unreadNotifications: 0,
        totalAlerts: 0
      }
    };
  }

  // Get real-time metrics for quick display
  async getQuickMetrics(): Promise<{
    todaySales: number;
    todayRevenue: number;
    totalExpenses: number;
    netProfit: number;
    lowStockCount: number;
    expiringCount: number;
    pendingExpenses: number;
  }> {
    const overview = await this.getOverview();
    const financial = await this.getFinancialSummary();

    return {
      todaySales: overview.metrics.todaySales,
      todayRevenue: overview.metrics.todayRevenue,
      totalExpenses: overview.metrics.totalExpenses,
      netProfit: financial.metrics.netProfit,
      lowStockCount: overview.metrics.lowStockProducts,
      expiringCount: 0, // This would need to be calculated from products with expiry dates
      pendingExpenses: overview.alerts.pendingExpenses
    };
  }

  // Get all dashboard data in one call
  async getAllDashboardData(startDate?: string, endDate?: string): Promise<{
    overview: DashboardOverview;
    sales: SalesSummary;
    inventory: InventorySummary;
    financial: FinancialSummary;
    customer: CustomerSummary;
    realTime: RealTimeMetrics;
    analytics: any;
    predictive: PredictiveAnalytics;
  }> {
    const [
      overview,
      sales,
      inventory,
      financial,
      customer,
      realTime,
      analytics,
      predictive
    ] = await Promise.all([
      this.getOverview(),
      this.getSalesSummary(startDate, endDate),
      this.getInventorySummary(),
      this.getFinancialSummary(startDate, endDate),
      this.getCustomerSummary(startDate, endDate),
      this.getRealTimeMetrics(),
      this.getComprehensiveAnalytics(startDate, endDate),
      this.getPredictiveAnalytics()
    ]);

    return {
      overview,
      sales,
      inventory,
      financial,
      customer,
      realTime,
      analytics,
      predictive
    };
  }

  // Subscribe to real-time dashboard updates
  subscribeToDashboardUpdates(callback: (data: DashboardOverview) => void, interval: number = 30000): () => void {
    let intervalId: NodeJS.Timeout;

    const fetchData = async () => {
      try {
        const data = await this.getOverview();
        callback(data);
      } catch (error) {
        console.error('Error fetching dashboard updates:', error);
      }
    };

    // Initial fetch
    fetchData();

    // Set up polling
    intervalId = setInterval(fetchData, interval);

    // Return cleanup function
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }

  // Subscribe to real-time metrics updates
  subscribeToRealTimeMetrics(callback: (data: RealTimeMetrics) => void, interval: number = 10000): () => void {
    let intervalId: NodeJS.Timeout;

    const fetchData = async () => {
      try {
        const data = await this.getRealTimeMetrics();
        callback(data);
      } catch (error) {
        console.error('Error fetching real-time metrics:', error);
      }
    };

    // Initial fetch
    fetchData();

    // Set up polling
    intervalId = setInterval(fetchData, interval);

    // Return cleanup function
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }

  // Generate analytics report
  async generateAnalyticsReport(startDate: string, endDate: string, format: 'pdf' | 'excel' = 'pdf'): Promise<Blob> {
    // For now, return empty blob until backend implements this endpoint
    return new Blob();
  }

  // Export dashboard data
  async exportDashboardData(startDate?: string, endDate?: string): Promise<Blob> {
    // For now, return empty blob until backend implements this endpoint
    return new Blob();
  }

  // Get dashboard configuration
  async getDashboardConfig(): Promise<any> {
    // For now, return default config until backend implements this endpoint
    return {
      refreshInterval: 30000,
      defaultPeriod: 'month',
      widgets: []
    };
  }

  // Update dashboard configuration
  async updateDashboardConfig(config: any): Promise<any> {
    // For now, return success until backend implements this endpoint
    return { success: true, message: 'Configuration updated' };
  }

  // Get dashboard widgets
  async getDashboardWidgets(): Promise<any[]> {
    // For now, return default widgets until backend implements this endpoint
    return [];
  }

  // Update dashboard widgets
  async updateDashboardWidgets(widgets: any[]): Promise<any> {
    // For now, return success until backend implements this endpoint
    return { success: true, message: 'Widgets updated' };
  }
}

export const dashboardService = new DashboardService(); 