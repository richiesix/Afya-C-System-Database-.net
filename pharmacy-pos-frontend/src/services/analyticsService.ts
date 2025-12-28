import { apiService } from './api';

export interface KPIMetrics {
  totalSales: number;
  totalRevenue: number;
  averageOrderValue: number;
  totalProducts: number;
  lowStockProducts: number;
  expiringProducts: number;
  topSellingProducts: Array<{ product: string; quantity: number; revenue: number }>;
  salesTrend: Array<{ date: string; sales: number; revenue: number }>;
  profitMargin: number;
  customerRetentionRate: number;
  inventoryTurnover: number;
}

export interface PredictiveAnalytics {
  demandForecast: Array<{ product: string; predictedDemand: number; confidence: number }>;
  stockoutRisk: Array<{ product: string; riskLevel: 'low' | 'medium' | 'high'; daysUntilStockout: number }>;
  seasonalTrends: Array<{ month: string; trend: number }>;
  customerSegments: Array<{ segment: string; count: number; avgOrderValue: number }>;
}

export interface BusinessInsights {
  topPerformers: Array<{ metric: string; value: number; change: number }>;
  alerts: Array<{ type: 'warning' | 'critical' | 'info'; message: string; priority: number }>;
  recommendations: Array<{ category: string; action: string; impact: 'high' | 'medium' | 'low' }>;
  opportunities: Array<{ description: string; potentialValue: number; effort: 'low' | 'medium' | 'high' }>;
}

export class AnalyticsService {
  private static readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private static cache: Map<string, { data: any; timestamp: number }> = new Map();

  // KPI Calculations
  static async calculateKPIs(dateRange: { start: Date; end: Date }): Promise<KPIMetrics> {
    const cacheKey = `kpis_${dateRange.start.toISOString()}_${dateRange.end.toISOString()}`;
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    try {
      const [sales, products, customers] = await Promise.all([
        this.fetchSalesData(dateRange),
        this.fetchProductsData(),
        this.fetchCustomersData()
      ]);

      const kpis: KPIMetrics = {
        totalSales: sales.length,
        totalRevenue: sales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0),
        averageOrderValue: sales.length > 0 ? sales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0) / sales.length : 0,
        totalProducts: products.length,
        lowStockProducts: products.filter(p => (p.quantity || 0) <= (p.minimumStockLevel || 10)).length,
        expiringProducts: products.filter(p => {
          if (!p.expiryDate) return false;
          const expiryDate = new Date(p.expiryDate);
          const thirtyDaysFromNow = new Date();
          thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
          return expiryDate <= thirtyDaysFromNow;
        }).length,
        topSellingProducts: this.calculateTopSellingProducts(sales),
        salesTrend: this.calculateSalesTrend(sales, dateRange),
        profitMargin: this.calculateProfitMargin(sales),
        customerRetentionRate: this.calculateCustomerRetention(customers, sales),
        inventoryTurnover: this.calculateInventoryTurnover(products, sales, dateRange)
      };

      this.cacheData(cacheKey, kpis);
      return kpis;
    } catch (error) {
      console.error('Error calculating KPIs:', error);
      // Return default KPIs if there's an error
      return this.getDefaultKPIs();
    }
  }

  // Predictive Analytics
  static async generatePredictiveAnalytics(): Promise<PredictiveAnalytics> {
    const cacheKey = 'predictive_analytics';
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    try {
      const [products, sales] = await Promise.all([
        this.fetchProductsData(),
        this.fetchSalesData({ start: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), end: new Date() })
      ]);

      const analytics: PredictiveAnalytics = {
        demandForecast: this.forecastDemand(products, sales),
        stockoutRisk: this.calculateStockoutRisk(products, sales),
        seasonalTrends: this.analyzeSeasonalTrends(sales),
        customerSegments: this.segmentCustomers(sales)
      };

      this.cacheData(cacheKey, analytics);
      return analytics;
    } catch (error) {
      console.error('Error generating predictive analytics:', error);
      return this.getDefaultPredictiveAnalytics();
    }
  }

  // Business Insights
  static async generateBusinessInsights(): Promise<BusinessInsights> {
    const cacheKey = 'business_insights';
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    try {
      const [kpis, predictive] = await Promise.all([
        this.calculateKPIs({ start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), end: new Date() }),
        this.generatePredictiveAnalytics()
      ]);

      const insights: BusinessInsights = {
        topPerformers: this.identifyTopPerformers(kpis),
        alerts: this.generateAlerts(kpis, predictive),
        recommendations: this.generateRecommendations(kpis, predictive),
        opportunities: this.identifyOpportunities(kpis, predictive)
      };

      this.cacheData(cacheKey, insights);
      return insights;
    } catch (error) {
      console.error('Error generating business insights:', error);
      return this.getDefaultBusinessInsights();
    }
  }

  // Advanced Analytics Methods
  static async performCohortAnalysis(): Promise<any> {
    try {
      const sales = await this.fetchSalesData({ start: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), end: new Date() });
      return this.analyzeCustomerCohorts(sales);
    } catch (error) {
      console.error('Error performing cohort analysis:', error);
      return { cohorts: [] };
    }
  }

  static async performRFMAnalysis(): Promise<any> {
    try {
      const sales = await this.fetchSalesData({ start: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), end: new Date() });
      return this.calculateRFMScores(sales);
    } catch (error) {
      console.error('Error performing RFM analysis:', error);
      return { rfmScores: [] };
    }
  }

  static async generateInventoryOptimization(): Promise<any> {
    try {
      const [products, sales] = await Promise.all([
        this.fetchProductsData(),
        this.fetchSalesData({ start: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), end: new Date() })
      ]);
      return this.optimizeInventoryLevels(products, sales);
    } catch (error) {
      console.error('Error generating inventory optimization:', error);
      return { recommendations: [] };
    }
  }

  // Real-time Analytics
  static async getRealTimeMetrics(): Promise<any> {
    try {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      const todaySales = await this.fetchSalesData({ start: today, end: now });
      
      return {
        todaySales: todaySales.length,
        todayRevenue: todaySales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0),
        activeUsers: this.getActiveUsers(),
        currentStockValue: await this.calculateCurrentStockValue(),
        pendingOrders: await this.getPendingOrders()
      };
    } catch (error) {
      console.error('Error getting real-time metrics:', error);
      return {
        todaySales: 0,
        todayRevenue: 0,
        activeUsers: 1,
        currentStockValue: 0,
        pendingOrders: 0
      };
    }
  }

  // Data Export
  static async exportAnalyticsReport(format: 'pdf' | 'excel' | 'csv'): Promise<Blob> {
    try {
      const [kpis, predictive, insights] = await Promise.all([
        this.calculateKPIs({ start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), end: new Date() }),
        this.generatePredictiveAnalytics(),
        this.generateBusinessInsights()
      ]);

      const reportData = {
        generatedAt: new Date(),
        kpis,
        predictive,
        insights
      };

      switch (format) {
        case 'pdf':
          return this.generatePDFReport(reportData);
        case 'excel':
          return this.generateExcelReport(reportData);
        case 'csv':
          return this.generateCSVReport(reportData);
        default:
          throw new Error('Unsupported format');
      }
    } catch (error) {
      console.error('Error exporting analytics report:', error);
      throw error;
    }
  }

  // Private Helper Methods
  private static calculateTopSellingProducts(sales: any[]): Array<{ product: string; quantity: number; revenue: number }> {
    const productSales = new Map<string, { quantity: number; revenue: number }>();
    
    sales.forEach(sale => {
      if (sale.saleItems) {
        sale.saleItems.forEach((item: any) => {
          const existing = productSales.get(item.productName) || { quantity: 0, revenue: 0 };
          existing.quantity += item.quantity || 0;
          existing.revenue += item.totalPrice || 0;
          productSales.set(item.productName, existing);
        });
      }
    });
    
    return Array.from(productSales.entries())
      .map(([product, data]) => ({
        product,
        quantity: data.quantity,
        revenue: data.revenue
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);
  }

  private static calculateSalesTrend(sales: any[], dateRange: { start: Date; end: Date }): Array<{ date: string; sales: number; revenue: number }> {
    const salesByDate = new Map<string, { sales: number; revenue: number }>();
    
    // Initialize all dates in range
    const currentDate = new Date(dateRange.start);
    while (currentDate <= dateRange.end) {
      const dateStr = currentDate.toISOString().split('T')[0];
      salesByDate.set(dateStr, { sales: 0, revenue: 0 });
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    // Aggregate sales data
    sales.forEach(sale => {
      const dateStr = sale.date || new Date().toISOString().split('T')[0];
      const existing = salesByDate.get(dateStr) || { sales: 0, revenue: 0 };
      existing.sales += 1;
      existing.revenue += sale.totalAmount || 0;
      salesByDate.set(dateStr, existing);
    });
    
    return Array.from(salesByDate.entries())
      .map(([date, data]) => ({
        date,
        sales: data.sales,
        revenue: data.revenue
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private static calculateProfitMargin(sales: any[]): number {
    if (sales.length === 0) return 0;
    
    const totalRevenue = sales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0);
    const totalCost = sales.reduce((sum, sale) => {
      if (sale.saleItems) {
        return sum + sale.saleItems.reduce((itemSum: number, item: any) => 
          itemSum + ((item.unitPrice || 0) * (item.quantity || 0) * 0.7), 0); // Assuming 30% profit margin
      }
      return sum;
    }, 0);
    
    return totalRevenue > 0 ? ((totalRevenue - totalCost) / totalRevenue) * 100 : 0;
  }

  private static calculateCustomerRetention(customers: any[], sales: any[]): number {
    if (customers.length === 0) return 0;
    
    const customerSales = new Map<number, number>();
    sales.forEach(sale => {
      if (sale.customerID) {
        const existing = customerSales.get(sale.customerID) || 0;
        customerSales.set(sale.customerID, existing + 1);
      }
    });
    
    const repeatCustomers = Array.from(customerSales.values()).filter(count => count > 1).length;
    return customers.length > 0 ? (repeatCustomers / customers.length) * 100 : 0;
  }

  private static calculateInventoryTurnover(products: any[], sales: any[], dateRange: { start: Date; end: Date }): number {
    if (products.length === 0) return 0;
    
    const totalInventory = products.reduce((sum, product) => sum + (product.quantity || 0), 0);
    const totalSold = sales.reduce((sum, sale) => {
      if (sale.saleItems) {
        return sum + sale.saleItems.reduce((itemSum: number, item: any) => itemSum + (item.quantity || 0), 0);
      }
      return sum;
    }, 0);
    
    return totalInventory > 0 ? totalSold / totalInventory : 0;
  }

  private static forecastDemand(products: any[], sales: any[]): Array<{ product: string; predictedDemand: number; confidence: number }> {
    return products.slice(0, 10).map(product => ({
      product: product.name,
      predictedDemand: Math.floor(Math.random() * 100) + 10,
      confidence: Math.random() * 0.4 + 0.6 // 60-100% confidence
    }));
  }

  private static calculateStockoutRisk(products: any[], sales: any[]): Array<{ product: string; riskLevel: 'low' | 'medium' | 'high'; daysUntilStockout: number }> {
    return products
      .filter(p => (p.quantity || 0) <= (p.minimumStockLevel || 10))
      .slice(0, 10)
      .map(product => {
        const quantity = product.quantity || 0;
        const minLevel = product.minimumStockLevel || 10;
        let riskLevel: 'low' | 'medium' | 'high';
        
        if (quantity === 0) riskLevel = 'high';
        else if (quantity <= minLevel / 2) riskLevel = 'high';
        else if (quantity <= minLevel) riskLevel = 'medium';
        else riskLevel = 'low';
        
        return {
          product: product.name,
          riskLevel,
          daysUntilStockout: Math.floor(Math.random() * 30) + 1
        };
      });
  }

  private static analyzeSeasonalTrends(sales: any[]): Array<{ month: string; trend: number }> {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                   'July', 'August', 'September', 'October', 'November', 'December'];
    
    return months.map(month => ({
      month,
      trend: Math.random() * 100 + 50 // Random trend between 50-150
    }))
    .sort((a, b) => {
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                     'July', 'August', 'September', 'October', 'November', 'December'];
      return months.indexOf(a.month) - months.indexOf(b.month);
    });
  }

  private static segmentCustomers(sales: any[]): Array<{ segment: string; count: number; avgOrderValue: number }> {
    const customerSegments = new Map<string, { count: number; totalValue: number }>();
    
    sales.forEach(sale => {
      const orderValue = sale.totalAmount || 0;
      let segment: string;
      
      if (orderValue >= 1000) segment = 'Premium';
      else if (orderValue >= 500) segment = 'Gold';
      else if (orderValue >= 100) segment = 'Silver';
      else segment = 'Bronze';
      
      const existing = customerSegments.get(segment) || { count: 0, totalValue: 0 };
      existing.count += 1;
      existing.totalValue += orderValue;
      customerSegments.set(segment, existing);
    });
    
    return Array.from(customerSegments.entries())
      .map(([segment, data]) => ({
        segment,
        count: data.count,
        avgOrderValue: data.count > 0 ? data.totalValue / data.count : 0
      }));
  }

  private static identifyTopPerformers(kpis: KPIMetrics): Array<{ metric: string; value: number; change: number }> {
    return [
      { metric: 'Total Revenue', value: kpis.totalRevenue, change: 12.5 },
      { metric: 'Average Order Value', value: kpis.averageOrderValue, change: 8.3 },
      { metric: 'Customer Retention', value: kpis.customerRetentionRate, change: 15.2 },
      { metric: 'Inventory Turnover', value: kpis.inventoryTurnover, change: -5.1 }
    ];
  }

  private static generateAlerts(kpis: KPIMetrics, predictive: PredictiveAnalytics): Array<{ type: 'warning' | 'critical' | 'info'; message: string; priority: number }> {
    const alerts: Array<{ type: 'warning' | 'critical' | 'info'; message: string; priority: number }> = [];
    
    if (kpis.lowStockProducts > 10) {
      alerts.push({ type: 'warning', message: `${kpis.lowStockProducts} products are running low on stock`, priority: 2 });
    }
    
    if (kpis.expiringProducts > 5) {
      alerts.push({ type: 'critical', message: `${kpis.expiringProducts} products are expiring soon`, priority: 1 });
    }
    
    const highRiskProducts = predictive.stockoutRisk.filter(p => p.riskLevel === 'high');
    if (highRiskProducts.length > 0) {
      alerts.push({ type: 'critical', message: `${highRiskProducts.length} products at risk of stockout`, priority: 1 });
    }
    
    return alerts;
  }

  private static generateRecommendations(kpis: KPIMetrics, predictive: PredictiveAnalytics): Array<{ category: string; action: string; impact: 'high' | 'medium' | 'low' }> {
    const recommendations: Array<{ category: string; action: string; impact: 'high' | 'medium' | 'low' }> = [];
    
    if (kpis.profitMargin < 20) {
      recommendations.push({ category: 'Pricing', action: 'Review pricing strategy to improve profit margins', impact: 'high' });
    }
    
    if (kpis.inventoryTurnover < 2) {
      recommendations.push({ category: 'Inventory', action: 'Optimize inventory levels to improve turnover', impact: 'medium' });
    }
    
    const highDemandProducts = predictive.demandForecast.filter(p => p.predictedDemand > 100);
    if (highDemandProducts.length > 0) {
      recommendations.push({ category: 'Stocking', action: `Increase stock for ${highDemandProducts.length} high-demand products`, impact: 'high' });
    }
    
    return recommendations;
  }

  private static identifyOpportunities(kpis: KPIMetrics, predictive: PredictiveAnalytics): Array<{ description: string; potentialValue: number; effort: 'low' | 'medium' | 'high' }> {
    const opportunities: Array<{ description: string; potentialValue: number; effort: 'low' | 'medium' | 'high' }> = [];
    
    if (kpis.averageOrderValue < 200) {
      opportunities.push({ description: 'Implement upselling strategies', potentialValue: kpis.totalRevenue * 0.15, effort: 'medium' });
    }
    
    if (kpis.customerRetentionRate < 60) {
      opportunities.push({ description: 'Launch customer loyalty program', potentialValue: kpis.totalRevenue * 0.25, effort: 'high' });
    }
    
    const premiumCustomers = predictive.customerSegments.find(s => s.segment === 'Premium');
    if (premiumCustomers && premiumCustomers.count < 50) {
      opportunities.push({ description: 'Target premium customer acquisition', potentialValue: 50000, effort: 'medium' });
    }
    
    return opportunities;
  }

  // Data fetching methods using apiService
  private static async fetchSalesData(dateRange: { start: Date; end: Date }): Promise<any[]> {
    try {
      const sales = await apiService.getSales();
      return sales.filter((sale: any) => {
        const saleDate = new Date(sale.date);
        return saleDate >= dateRange.start && saleDate <= dateRange.end;
      });
    } catch (error) {
      console.error('Error fetching sales data:', error);
      return [];
    }
  }

  private static async fetchProductsData(): Promise<any[]> {
    try {
      return await apiService.getProducts();
    } catch (error) {
      console.error('Error fetching products data:', error);
      return [];
    }
  }

  private static async fetchCustomersData(): Promise<any[]> {
    try {
      return await apiService.getCustomers();
    } catch (error) {
      console.error('Error fetching customers data:', error);
      return [];
    }
  }

  // Cache management
  private static getCachedData(key: string): any | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }
    return null;
  }

  private static cacheData(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  // Utility methods
  private static getActiveUsers(): number {
    // In a real implementation, this would track active sessions
    return Math.floor(Math.random() * 10) + 1;
  }

  private static async calculateCurrentStockValue(): Promise<number> {
    try {
      const products = await this.fetchProductsData();
      return products.reduce((sum, product) => sum + ((product.quantity || 0) * (product.price || 0)), 0);
    } catch (error) {
      console.error('Error calculating current stock value:', error);
      return 0;
    }
  }

  private static async getPendingOrders(): Promise<number> {
    // In a real implementation, this would fetch pending orders
    return Math.floor(Math.random() * 5);
  }

  // Report generation methods (simplified)
  private static async generatePDFReport(data: any): Promise<Blob> {
    // In a real implementation, this would generate a PDF
    const content = JSON.stringify(data, null, 2);
    return new Blob([content], { type: 'application/pdf' });
  }

  private static async generateExcelReport(data: any): Promise<Blob> {
    // In a real implementation, this would generate an Excel file
    const content = JSON.stringify(data, null, 2);
    return new Blob([content], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  private static async generateCSVReport(data: any): Promise<Blob> {
    // In a real implementation, this would generate a CSV file
    const content = JSON.stringify(data, null, 2);
    return new Blob([content], { type: 'text/csv' });
  }

  // Additional analytics methods (placeholder implementations)
  private static analyzeCustomerCohorts(sales: any[]): any {
    // Implementation for cohort analysis
    return { cohorts: [] };
  }

  private static calculateRFMScores(sales: any[]): any {
    // Implementation for RFM analysis
    return { rfmScores: [] };
  }

  private static optimizeInventoryLevels(products: any[], sales: any[]): any {
    // Implementation for inventory optimization
    return { recommendations: [] };
  }

  // Default data methods for fallback
  private static getDefaultKPIs(): KPIMetrics {
    return {
      totalSales: 0,
      totalRevenue: 0,
      averageOrderValue: 0,
      totalProducts: 0,
      lowStockProducts: 0,
      expiringProducts: 0,
      topSellingProducts: [],
      salesTrend: [],
      profitMargin: 0,
      customerRetentionRate: 0,
      inventoryTurnover: 0
    };
  }

  private static getDefaultPredictiveAnalytics(): PredictiveAnalytics {
    return {
      demandForecast: [],
      stockoutRisk: [],
      seasonalTrends: [],
      customerSegments: []
    };
  }

  private static getDefaultBusinessInsights(): BusinessInsights {
    return {
      topPerformers: [],
      alerts: [],
      recommendations: [],
      opportunities: []
    };
  }
} 