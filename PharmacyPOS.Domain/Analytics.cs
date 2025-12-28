using System;
using System.Collections.Generic;

namespace PharmacyPOS.Domain
{
    public class Analytics
    {
        public int AnalyticsID { get; set; }
        public DateTime Date { get; set; }
        public string MetricType { get; set; } = string.Empty; // sales, inventory, customer, financial
        public string MetricName { get; set; } = string.Empty;
        public decimal Value { get; set; }
        public string Unit { get; set; } = string.Empty; // currency, count, percentage
        public string Category { get; set; } = string.Empty; // daily, weekly, monthly, yearly
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Additional context
        public int? ProductID { get; set; }
        public int? CustomerID { get; set; }
        public int? UserID { get; set; }
        public string? Notes { get; set; }

        // Navigation properties
        public Product? Product { get; set; }
        public Customer? Customer { get; set; }
        public User? User { get; set; }
    }

    public class SalesAnalytics
    {
        public int SalesAnalyticsID { get; set; }
        public DateTime Date { get; set; }
        public int TotalSales { get; set; }
        public decimal TotalRevenue { get; set; }
        public decimal AverageOrderValue { get; set; }
        public int TotalCustomers { get; set; }
        public int NewCustomers { get; set; }
        public decimal ProfitMargin { get; set; }
        public int? TopSellingProductID { get; set; }
        public string TopSellingProductName { get; set; } = string.Empty;
        public int TopSellingQuantity { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public Product? TopSellingProduct { get; set; }
    }

    public class InventoryAnalytics
    {
        public int InventoryAnalyticsID { get; set; }
        public DateTime Date { get; set; }
        public int TotalProducts { get; set; }
        public int LowStockProducts { get; set; }
        public int OutOfStockProducts { get; set; }
        public int ExpiringProducts { get; set; }
        public decimal TotalInventoryValue { get; set; }
        public decimal TurnoverRate { get; set; }
        public int? MostExpensiveProductID { get; set; }
        public string MostExpensiveProductName { get; set; } = string.Empty;
        public decimal MostExpensiveProductValue { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation properties
        public Product? MostExpensiveProduct { get; set; }
    }

    public class CustomerAnalytics
    {
        public int CustomerAnalyticsID { get; set; }
        public DateTime Date { get; set; }
        public int TotalCustomers { get; set; }
        public int NewCustomers { get; set; }
        public int ActiveCustomers { get; set; }
        public decimal AverageCustomerValue { get; set; }
        public int? TopCustomerID { get; set; }
        public string TopCustomerName { get; set; } = string.Empty;
        public decimal TopCustomerValue { get; set; }
        public decimal CustomerRetentionRate { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation properties
        public Customer? TopCustomer { get; set; }
    }

    public class FinancialAnalytics
    {
        public int FinancialAnalyticsID { get; set; }
        public DateTime Date { get; set; }
        public decimal TotalRevenue { get; set; }
        public decimal TotalExpenses { get; set; }
        public decimal NetProfit { get; set; }
        public decimal GrossProfit { get; set; }
        public decimal ProfitMargin { get; set; }
        public decimal OperatingExpenses { get; set; }
        public decimal CostOfGoodsSold { get; set; }
        public decimal CashFlow { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}