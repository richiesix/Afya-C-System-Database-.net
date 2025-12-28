using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Domain;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace PharmacyPOS.Infrastructure
{
    public interface IDataRelationshipService
    {
        Task UpdateInventoryOnSaleAsync(int saleId);
        Task UpdateInventoryOnPurchaseAsync(int purchaseId, int? warehouseId = null);
        Task UpdateInventoryOnReturnAsync(int returnId);
        Task UpdateInventoryOnTransferAsync(int transferId);
        Task GenerateSalesAnalyticsAsync(DateTime date);
        Task GenerateInventoryAnalyticsAsync(DateTime date);
        Task GenerateCustomerAnalyticsAsync(DateTime date);
        Task GenerateFinancialAnalyticsAsync(DateTime date);
        Task<Dictionary<string, object>> GetComprehensiveAnalyticsAsync(DateTime startDate, DateTime endDate);
        Task<List<object>> GetCrossEntityInsightsAsync();
        Task UpdateAllAnalyticsAsync();
        Task GenerateNotificationsAsync();
        Task CheckLowStockAlertsAsync();
        Task CheckExpiryAlertsAsync();
        Task ProcessRealTimeUpdatesAsync();
    }

    public class DataRelationshipService : IDataRelationshipService
    {
        private readonly AppDbContext _context;

        public DataRelationshipService(AppDbContext context)
        {
            _context = context;
        }

        // Update inventory when a sale is made - now warehouse-aware
        public async Task UpdateInventoryOnSaleAsync(int saleId)
        {
            var sale = await _context.Sales
                .Include(s => s.SaleItems!)
                .ThenInclude(si => si.Product)
                .Include(s => s.SaleItems!)
                .ThenInclude(si => si.Warehouse)
                .FirstOrDefaultAsync(s => s.SaleID == saleId);

            if (sale == null) return;

            foreach (var item in sale.SaleItems!)
            {
                // Update warehouse-specific inventory
                var warehouseItem = await _context.WarehouseItems
                    .FirstOrDefaultAsync(wi => wi.WarehouseID == item.WarehouseID && wi.ProductID == item.ProductID);

                if (warehouseItem != null)
                {
                    if (warehouseItem.Quantity < item.Quantity)
                    {
                        throw new InvalidOperationException($"Insufficient stock in warehouse. Available: {warehouseItem.Quantity}, Requested: {item.Quantity}");
                    }

                    warehouseItem.Quantity -= item.Quantity;
                    warehouseItem.LastUpdated = DateTime.UtcNow;
                }
                else
                {
                    throw new InvalidOperationException($"Product not found in warehouse {item.WarehouseID}");
                }

                // Also update global product quantity for backward compatibility
                var product = item.Product;
                if (product != null)
                {
                    product.Quantity -= item.Quantity;
                    product.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
        }

        // Update inventory when a purchase is made - now warehouse-aware
        public async Task UpdateInventoryOnPurchaseAsync(int purchaseId, int? warehouseId = null)
        {
            var purchase = await _context.Purchases
                .Include(p => p.PurchaseItems!)
                .ThenInclude(pi => pi.Product)
                .FirstOrDefaultAsync(p => p.PurchaseID == purchaseId);

            if (purchase == null) return;

            // If no warehouse specified, use the first active warehouse
            if (warehouseId == null)
            {
                var defaultWarehouse = await _context.Warehouses
                    .Where(w => w.IsActive)
                    .FirstOrDefaultAsync();

                if (defaultWarehouse == null)
                {
                    throw new InvalidOperationException("No active warehouse found for purchase");
                }

                warehouseId = defaultWarehouse.WarehouseID;
            }

            foreach (var item in purchase.PurchaseItems!)
            {
                // Update warehouse-specific inventory
                var warehouseItem = await _context.WarehouseItems
                    .FirstOrDefaultAsync(wi => wi.WarehouseID == warehouseId && wi.ProductID == item.ProductID);

                if (warehouseItem != null)
                {
                    warehouseItem.Quantity += item.Quantity;
                    warehouseItem.LastUpdated = DateTime.UtcNow;
                }
                else
                {
                    // Create new warehouse item if it doesn't exist
                    warehouseItem = new WarehouseItem
                    {
                        WarehouseID = warehouseId.Value,
                        ProductID = item.ProductID,
                        Quantity = item.Quantity,
                        Location = "Default", // You might want to make this configurable
                        LastUpdated = DateTime.UtcNow
                    };
                    _context.WarehouseItems.Add(warehouseItem);
                }

                // Also update global product quantity for backward compatibility
                var product = item.Product;
                if (product != null)
                {
                    product.Quantity += item.Quantity;
                    product.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
        }

        // Update inventory when a return is processed
        public async Task UpdateInventoryOnReturnAsync(int returnId)
        {
            var returnData = await _context.Returns
                .Include(r => r.ReturnItems!)
                .ThenInclude(ri => ri.Product)
                .FirstOrDefaultAsync(r => r.ReturnID == returnId);

            if (returnData == null || returnData.Status != "approved") return;

            foreach (var item in returnData.ReturnItems!)
            {
                var product = item.Product;
                if (product != null && item.Condition == "good")
                {
                    product.Quantity += item.Quantity;
                    product.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
        }

        // Update inventory when a transfer is completed
        public async Task UpdateInventoryOnTransferAsync(int transferId)
        {
            var transfer = await _context.InventoryTransfers
                .Include(t => t.TransferItems!)
                .ThenInclude(ti => ti.Product)
                .FirstOrDefaultAsync(t => t.TransferID == transferId);

            if (transfer == null || transfer.Status != "completed") return;

            foreach (var item in transfer.TransferItems!)
            {
                var product = item.Product;
                if (product != null)
                {
                    // Update warehouse items
                    var fromWarehouseItem = await _context.WarehouseItems
                        .FirstOrDefaultAsync(wi => wi.WarehouseID == transfer.FromWarehouseID && wi.ProductID == item.ProductID);

                    if (fromWarehouseItem != null)
                    {
                        fromWarehouseItem.Quantity -= item.Quantity;
                        fromWarehouseItem.LastUpdated = DateTime.UtcNow;
                    }

                    var toWarehouseItem = await _context.WarehouseItems
                        .FirstOrDefaultAsync(wi => wi.WarehouseID == transfer.ToWarehouseID && wi.ProductID == item.ProductID);

                    if (toWarehouseItem != null)
                    {
                        toWarehouseItem.Quantity += item.Quantity;
                        toWarehouseItem.LastUpdated = DateTime.UtcNow;
                    }
                    else
                    {
                        // Create new warehouse item if it doesn't exist
                        var newWarehouseItem = new WarehouseItem
                        {
                            WarehouseID = transfer.ToWarehouseID,
                            ProductID = item.ProductID,
                            Quantity = item.Quantity,
                            Location = "Default",
                            LastUpdated = DateTime.UtcNow
                        };
                        await _context.WarehouseItems.AddAsync(newWarehouseItem);
                    }
                }
            }

            await _context.SaveChangesAsync();
        }

        // Generate sales analytics
        public async Task GenerateSalesAnalyticsAsync(DateTime date)
        {
            var sales = await _context.Sales
                .Include(s => s.SaleItems!)
                .ThenInclude(si => si.Product)
                .Include(s => s.Customer)
                .Where(s => s.Date.Date == date.Date)
                .ToListAsync();

            var totalSales = sales.Count;
            var totalRevenue = sales.Sum(s => s.TotalAmount);
            var averageOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0;
            var totalCustomers = sales.Select(s => s.CustomerID).Distinct().Count();
            var newCustomers = await GetNewCustomersCountAsync(date);

            // Get top selling product
            var topSellingProduct = await GetTopSellingProductAsync(date);
            var profitMargin = await CalculateProfitMarginAsync(sales);

            var salesAnalytics = new SalesAnalytics
            {
                Date = date,
                TotalSales = totalSales,
                TotalRevenue = totalRevenue,
                AverageOrderValue = averageOrderValue,
                TotalCustomers = totalCustomers,
                NewCustomers = newCustomers,
                ProfitMargin = profitMargin,
                TopSellingProductID = topSellingProduct?.ProductID ?? 0,
                TopSellingProductName = topSellingProduct?.Name ?? "",
                TopSellingQuantity = await GetTopSellingQuantityAsync(date, topSellingProduct?.ProductID),
                CreatedAt = DateTime.UtcNow
            };

            await _context.SalesAnalytics.AddAsync(salesAnalytics);
            await _context.SaveChangesAsync();
        }

        // Generate inventory analytics
        public async Task GenerateInventoryAnalyticsAsync(DateTime date)
        {
            var products = await _context.Products.ToListAsync();
            var purchases = await _context.Purchases
                .Include(p => p.PurchaseItems!)
                .Where(p => p.Date.Date == date.Date)
                .ToListAsync();

            var totalProducts = products.Count;
            var lowStockProducts = products.Count(p => p.Quantity <= p.MinimumStockLevel);
            var outOfStockProducts = products.Count(p => p.Quantity == 0);
            var expiringProducts = products.Count(p => p.ExpiryDate <= DateTime.UtcNow.AddDays(30));
            var totalInventoryValue = products.Sum(p => p.Quantity * p.UnitPrice);
            var turnoverRate = await CalculateTurnoverRateAsync(products, purchases);

            // Get most expensive product
            var mostExpensiveProduct = products.OrderByDescending(p => p.UnitPrice).FirstOrDefault();

            var inventoryAnalytics = new InventoryAnalytics
            {
                Date = date,
                TotalProducts = totalProducts,
                LowStockProducts = lowStockProducts,
                OutOfStockProducts = outOfStockProducts,
                ExpiringProducts = expiringProducts,
                TotalInventoryValue = totalInventoryValue,
                TurnoverRate = turnoverRate,
                MostExpensiveProductID = mostExpensiveProduct?.ProductID ?? 0,
                MostExpensiveProductName = mostExpensiveProduct?.Name ?? "",
                MostExpensiveProductValue = mostExpensiveProduct?.UnitPrice ?? 0,
                CreatedAt = DateTime.UtcNow
            };

            await _context.InventoryAnalytics.AddAsync(inventoryAnalytics);
            await _context.SaveChangesAsync();
        }

        // Generate customer analytics
        public async Task GenerateCustomerAnalyticsAsync(DateTime date)
        {
            var customers = await _context.Customers.ToListAsync();
            var sales = await _context.Sales
                .Include(s => s.Customer)
                .Where(s => s.Date.Date == date.Date)
                .ToListAsync();

            var totalCustomers = customers.Count;
            var newCustomers = await GetNewCustomersCountAsync(date);
            var activeCustomers = sales.Select(s => s.CustomerID).Distinct().Count();
            var averageCustomerValue = activeCustomers > 0 ? sales.Sum(s => s.TotalAmount) / activeCustomers : 0;

            // Get top customer
            var topCustomer = await GetTopCustomerAsync(date);
            var customerRetentionRate = await CalculateCustomerRetentionRateAsync(date);

            var customerAnalytics = new CustomerAnalytics
            {
                Date = date,
                TotalCustomers = totalCustomers,
                NewCustomers = newCustomers,
                ActiveCustomers = activeCustomers,
                AverageCustomerValue = averageCustomerValue,
                TopCustomerID = topCustomer?.CustomerID ?? 0,
                TopCustomerName = topCustomer?.Name ?? "",
                TopCustomerValue = await GetTopCustomerValueAsync(date, topCustomer?.CustomerID),
                CustomerRetentionRate = customerRetentionRate,
                CreatedAt = DateTime.UtcNow
            };

            await _context.CustomerAnalytics.AddAsync(customerAnalytics);
            await _context.SaveChangesAsync();
        }

        // Generate financial analytics
        public async Task GenerateFinancialAnalyticsAsync(DateTime date)
        {
            var sales = await _context.Sales
                .Where(s => s.Date.Date == date.Date)
                .ToListAsync();

            var purchases = await _context.Purchases
                .Where(p => p.Date.Date == date.Date)
                .ToListAsync();

            var totalRevenue = sales.Sum(s => s.TotalAmount);
            var totalExpenses = purchases.Sum(p => p.TotalAmount);
            var grossProfit = totalRevenue - totalExpenses;
            var operatingExpenses = await CalculateOperatingExpensesAsync(date);
            var netProfit = grossProfit - operatingExpenses;
            var profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
            var costOfGoodsSold = totalExpenses;
            var cashFlow = totalRevenue - totalExpenses - operatingExpenses;

            var financialAnalytics = new FinancialAnalytics
            {
                Date = date,
                TotalRevenue = totalRevenue,
                TotalExpenses = totalExpenses,
                NetProfit = netProfit,
                GrossProfit = grossProfit,
                ProfitMargin = profitMargin,
                OperatingExpenses = operatingExpenses,
                CostOfGoodsSold = costOfGoodsSold,
                CashFlow = cashFlow,
                CreatedAt = DateTime.UtcNow
            };

            await _context.FinancialAnalytics.AddAsync(financialAnalytics);
            await _context.SaveChangesAsync();
        }

        // Get comprehensive analytics across all entities
        public async Task<Dictionary<string, object>> GetComprehensiveAnalyticsAsync(DateTime startDate, DateTime endDate)
        {
            var analytics = new Dictionary<string, object>();

            // Sales analytics
            var salesAnalytics = await _context.SalesAnalytics
                .Where(sa => sa.Date >= startDate && sa.Date <= endDate)
                .ToListAsync();

            analytics["sales"] = new
            {
                totalSales = salesAnalytics.Sum(sa => sa.TotalSales),
                totalRevenue = salesAnalytics.Sum(sa => sa.TotalRevenue),
                averageOrderValue = salesAnalytics.Any() ? salesAnalytics.Average(sa => sa.AverageOrderValue) : 0,
                profitMargin = salesAnalytics.Any() ? salesAnalytics.Average(sa => sa.ProfitMargin) : 0
            };

            // Inventory analytics
            var inventoryAnalytics = await _context.InventoryAnalytics
                .Where(ia => ia.Date >= startDate && ia.Date <= endDate)
                .ToListAsync();

            analytics["inventory"] = new
            {
                totalProducts = inventoryAnalytics.Any() ? inventoryAnalytics.Average(ia => ia.TotalProducts) : 0,
                lowStockProducts = inventoryAnalytics.Any() ? inventoryAnalytics.Average(ia => ia.LowStockProducts) : 0,
                outOfStockProducts = inventoryAnalytics.Any() ? inventoryAnalytics.Average(ia => ia.OutOfStockProducts) : 0,
                totalInventoryValue = inventoryAnalytics.Any() ? inventoryAnalytics.Average(ia => ia.TotalInventoryValue) : 0,
                turnoverRate = inventoryAnalytics.Any() ? inventoryAnalytics.Average(ia => ia.TurnoverRate) : 0
            };

            // Customer analytics
            var customerAnalytics = await _context.CustomerAnalytics
                .Where(ca => ca.Date >= startDate && ca.Date <= endDate)
                .ToListAsync();

            analytics["customers"] = new
            {
                totalCustomers = customerAnalytics.Any() ? customerAnalytics.Average(ca => ca.TotalCustomers) : 0,
                newCustomers = customerAnalytics.Sum(ca => ca.NewCustomers),
                activeCustomers = customerAnalytics.Any() ? customerAnalytics.Average(ca => ca.ActiveCustomers) : 0,
                averageCustomerValue = customerAnalytics.Any() ? customerAnalytics.Average(ca => ca.AverageCustomerValue) : 0,
                customerRetentionRate = customerAnalytics.Any() ? customerAnalytics.Average(ca => ca.CustomerRetentionRate) : 0
            };

            // Financial analytics
            var financialAnalytics = await _context.FinancialAnalytics
                .Where(fa => fa.Date >= startDate && fa.Date <= endDate)
                .ToListAsync();

            analytics["financial"] = new
            {
                totalRevenue = financialAnalytics.Sum(fa => fa.TotalRevenue),
                totalExpenses = financialAnalytics.Sum(fa => fa.TotalExpenses),
                netProfit = financialAnalytics.Sum(fa => fa.NetProfit),
                profitMargin = financialAnalytics.Any() ? financialAnalytics.Average(fa => fa.ProfitMargin) : 0,
                cashFlow = financialAnalytics.Sum(fa => fa.CashFlow)
            };

            // Returns analytics
            var returns = await _context.Returns
                .Where(r => r.ReturnDate >= startDate && r.ReturnDate <= endDate)
                .ToListAsync();

            analytics["returns"] = new
            {
                totalReturns = returns.Count,
                totalRefundAmount = returns.Sum(r => r.RefundAmount),
                returnsByStatus = returns.GroupBy(r => r.Status).ToDictionary(g => g.Key, g => g.Count())
            };

            return analytics;
        }

        // Get cross-entity insights
        public async Task<List<object>> GetCrossEntityInsightsAsync()
        {
            var insights = new List<object>();

            // Low stock impact on sales
            var lowStockProducts = await _context.Products
                .Where(p => p.Quantity <= p.MinimumStockLevel)
                .ToListAsync();

            foreach (var product in lowStockProducts)
            {
                var recentSales = await _context.SaleItems
                    .Include(si => si.Sale)
                    .Where(si => si.ProductID == product.ProductID && si.Sale!.Date >= DateTime.UtcNow.AddDays(-7))
                    .ToListAsync();

                if (recentSales.Any())
                {
                    insights.Add(new
                    {
                        type = "low_stock_alert",
                        productId = product.ProductID,
                        productName = product.Name,
                        currentStock = product.Quantity,
                        minimumStock = product.MinimumStockLevel,
                        recentSales = recentSales.Sum(si => si.Quantity),
                        daysUntilStockout = product.Quantity / (recentSales.Sum(si => si.Quantity) / 7.0)
                    });
                }
            }

            // Customer purchase patterns
            var customers = await _context.Customers
                .Include(c => c.Sales)
                .ThenInclude(s => s.SaleItems)
                .ThenInclude(si => si.Product)
                .ToListAsync();

            foreach (var customer in customers.Where(c => c.Sales != null && c.Sales.Any()))
            {
                var totalSpent = customer.Sales!.Sum(s => s.TotalAmount);
                var purchaseCount = customer.Sales!.Count;
                var averageOrderValue = totalSpent / purchaseCount;

                insights.Add(new
                {
                    type = "customer_insight",
                    customerId = customer.CustomerID,
                    customerName = customer.Name,
                    totalSpent = totalSpent,
                    purchaseCount = purchaseCount,
                    averageOrderValue = averageOrderValue,
                    customerValue = totalSpent > 1000 ? "high" : totalSpent > 500 ? "medium" : "low"
                });
            }

            // Product performance
            var products = await _context.Products
                .Include(p => p.SaleItems)
                .ThenInclude(si => si.Sale)
                .ToListAsync();

            foreach (var product in products.Where(p => p.SaleItems != null && p.SaleItems.Any()))
            {
                var totalSold = product.SaleItems!.Sum(si => si.Quantity);
                var totalRevenue = product.SaleItems!.Sum(si => si.Quantity * si.UnitPrice);
                var profitMargin = ((product.SalePrice - product.UnitPrice) / product.SalePrice) * 100;

                insights.Add(new
                {
                    type = "product_performance",
                    productId = product.ProductID,
                    productName = product.Name,
                    totalSold = totalSold,
                    totalRevenue = totalRevenue,
                    profitMargin = profitMargin,
                    performance = totalSold > 100 ? "excellent" : totalSold > 50 ? "good" : "poor"
                });
            }

            return insights;
        }

        // Update all analytics
        public async Task UpdateAllAnalyticsAsync()
        {
            var today = DateTime.UtcNow.Date;

            await GenerateSalesAnalyticsAsync(today);
            await GenerateInventoryAnalyticsAsync(today);
            await GenerateCustomerAnalyticsAsync(today);
            await GenerateFinancialAnalyticsAsync(today);
        }

        // Helper methods
        private async Task<int> GetNewCustomersCountAsync(DateTime date)
        {
            return await _context.Customers
                .CountAsync(c => c.CreatedAt.Date == date.Date);
        }

        private async Task<Product?> GetTopSellingProductAsync(DateTime date)
        {
            var topProduct = await _context.SaleItems
                .Include(si => si.Product)
                .Include(si => si.Sale)
                .Where(si => si.Sale!.Date.Date == date.Date)
                .GroupBy(si => si.ProductID)
                .Select(g => new { ProductID = g.Key, TotalQuantity = g.Sum(si => si.Quantity) })
                .OrderByDescending(x => x.TotalQuantity)
                .FirstOrDefaultAsync();

            if (topProduct != null)
            {
                return await _context.Products.FindAsync(topProduct.ProductID);
            }

            return null;
        }

        private async Task<int> GetTopSellingQuantityAsync(DateTime date, int? productId)
        {
            if (!productId.HasValue) return 0;

            return await _context.SaleItems
                .Include(si => si.Sale)
                .Where(si => si.ProductID == productId && si.Sale!.Date.Date == date.Date)
                .SumAsync(si => si.Quantity);
        }

        private async Task<decimal> CalculateProfitMarginAsync(List<Sale> sales)
        {
            if (!sales.Any()) return 0;

            var totalRevenue = sales.Sum(s => s.TotalAmount);
            var totalCost = 0m;

            foreach (var sale in sales)
            {
                foreach (var item in sale.SaleItems!)
                {
                    var product = await _context.Products.FindAsync(item.ProductID);
                    if (product != null)
                    {
                        totalCost += item.Quantity * product.UnitPrice;
                    }
                }
            }

            return totalRevenue > 0 ? ((totalRevenue - totalCost) / totalRevenue) * 100 : 0;
        }

        private async Task<decimal> CalculateTurnoverRateAsync(List<Product> products, List<Purchase> purchases)
        {
            if (!products.Any()) return 0;

            var totalInventoryValue = products.Sum(p => p.Quantity * p.UnitPrice);
            var totalPurchases = purchases.Sum(p => p.TotalAmount);

            return totalInventoryValue > 0 ? totalPurchases / totalInventoryValue : 0;
        }

        private async Task<Customer?> GetTopCustomerAsync(DateTime date)
        {
            var topCustomer = await _context.Sales
                .Include(s => s.Customer)
                .Where(s => s.Date.Date == date.Date)
                .GroupBy(s => s.CustomerID)
                .Select(g => new { CustomerID = g.Key, TotalSpent = g.Sum(s => s.TotalAmount) })
                .OrderByDescending(x => x.TotalSpent)
                .FirstOrDefaultAsync();

            if (topCustomer != null)
            {
                return await _context.Customers.FindAsync(topCustomer.CustomerID);
            }

            return null;
        }

        private async Task<decimal> GetTopCustomerValueAsync(DateTime date, int? customerId)
        {
            if (!customerId.HasValue) return 0;

            return await _context.Sales
                .Where(s => s.CustomerID == customerId && s.Date.Date == date.Date)
                .SumAsync(s => s.TotalAmount);
        }

        private async Task<decimal> CalculateCustomerRetentionRateAsync(DateTime date)
        {
            var previousMonth = date.AddMonths(-1);
            var previousMonthCustomers = await _context.Sales
                .Where(s => s.Date >= previousMonth && s.Date < date)
                .Select(s => s.CustomerID)
                .Distinct()
                .ToListAsync();

            var currentMonthCustomers = await _context.Sales
                .Where(s => s.Date.Date == date.Date)
                .Select(s => s.CustomerID)
                .Distinct()
                .ToListAsync();

            var retainedCustomers = currentMonthCustomers.Intersect(previousMonthCustomers).Count();

            return previousMonthCustomers.Count > 0 ? (decimal)retainedCustomers / previousMonthCustomers.Count * 100 : 0;
        }

        private async Task<decimal> CalculateOperatingExpensesAsync(DateTime date)
        {
            return await _context.Expenses
                .Where(e => e.Date.Date == date.Date && e.Status == "approved")
                .SumAsync(e => e.Amount);
        }

        // Generate notifications for various events
        public async Task GenerateNotificationsAsync()
        {
            var notifications = new List<Notification>();

            // Check for low stock products
            var lowStockProducts = await _context.Products
                .Where(p => p.Quantity <= p.MinimumStockLevel && p.IsActive)
                .ToListAsync();

            foreach (var product in lowStockProducts)
            {
                notifications.Add(new Notification
                {
                    Title = "Low Stock Alert",
                    Message = $"Product '{product.Name}' is running low on stock. Current quantity: {product.Quantity}",
                    Type = "warning",
                    Category = "inventory",
                    ProductID = product.ProductID,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }

            // Check for expiring products
            var expiringProducts = await _context.Products
                .Where(p => p.ExpiryDate <= DateTime.UtcNow.AddDays(30) && p.IsActive)
                .ToListAsync();

            foreach (var product in expiringProducts)
            {
                var daysUntilExpiry = (product.ExpiryDate - DateTime.UtcNow).Days;
                notifications.Add(new Notification
                {
                    Title = "Product Expiry Alert",
                    Message = $"Product '{product.Name}' expires in {daysUntilExpiry} days on {product.ExpiryDate:MM/dd/yyyy}",
                    Type = daysUntilExpiry <= 7 ? "error" : "warning",
                    Category = "inventory",
                    ProductID = product.ProductID,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }

            // Check for pending returns
            var pendingReturns = await _context.Returns
                .Where(r => r.Status == "pending")
                .CountAsync();

            if (pendingReturns > 0)
            {
                notifications.Add(new Notification
                {
                    Title = "Pending Returns",
                    Message = $"There are {pendingReturns} pending returns that require attention",
                    Type = "info",
                    Category = "returns",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }

            // Check for pending expenses
            var pendingExpenses = await _context.Expenses
                .Where(e => e.Status == "pending")
                .CountAsync();

            if (pendingExpenses > 0)
            {
                notifications.Add(new Notification
                {
                    Title = "Pending Expenses",
                    Message = $"There are {pendingExpenses} pending expenses that require approval",
                    Type = "info",
                    Category = "financial",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }

            if (notifications.Any())
            {
                await _context.Notifications.AddRangeAsync(notifications);
                await _context.SaveChangesAsync();
            }
        }

        // Check for low stock alerts
        public async Task CheckLowStockAlertsAsync()
        {
            var lowStockProducts = await _context.Products
                .Where(p => p.Quantity <= p.MinimumStockLevel && p.IsActive)
                .ToListAsync();

            foreach (var product in lowStockProducts)
            {
                // Check if notification already exists for this product
                var existingNotification = await _context.Notifications
                    .FirstOrDefaultAsync(n => n.ProductID == product.ProductID &&
                                            n.Title == "Low Stock Alert" &&
                                            n.IsActive &&
                                            n.CreatedAt >= DateTime.UtcNow.AddHours(-24));

                if (existingNotification == null)
                {
                    var notification = new Notification
                    {
                        Title = "Low Stock Alert",
                        Message = $"Product '{product.Name}' is running low on stock. Current quantity: {product.Quantity}",
                        Type = "warning",
                        Category = "inventory",
                        ProductID = product.ProductID,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    };

                    await _context.Notifications.AddAsync(notification);
                }
            }

            await _context.SaveChangesAsync();
        }

        // Check for expiry alerts
        public async Task CheckExpiryAlertsAsync()
        {
            var expiringProducts = await _context.Products
                .Where(p => p.ExpiryDate <= DateTime.UtcNow.AddDays(30) && p.IsActive)
                .ToListAsync();

            foreach (var product in expiringProducts)
            {
                var daysUntilExpiry = (product.ExpiryDate - DateTime.UtcNow).Days;

                // Check if notification already exists for this product
                var existingNotification = await _context.Notifications
                    .FirstOrDefaultAsync(n => n.ProductID == product.ProductID &&
                                            n.Title == "Product Expiry Alert" &&
                                            n.IsActive &&
                                            n.CreatedAt >= DateTime.UtcNow.AddHours(-24));

                if (existingNotification == null)
                {
                    var notification = new Notification
                    {
                        Title = "Product Expiry Alert",
                        Message = $"Product '{product.Name}' expires in {daysUntilExpiry} days on {product.ExpiryDate:MM/dd/yyyy}",
                        Type = daysUntilExpiry <= 7 ? "error" : "warning",
                        Category = "inventory",
                        ProductID = product.ProductID,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    };

                    await _context.Notifications.AddAsync(notification);
                }
            }

            await _context.SaveChangesAsync();
        }

        // Process real-time updates across all modules
        public async Task ProcessRealTimeUpdatesAsync()
        {
            // Update all analytics
            await UpdateAllAnalyticsAsync();

            // Check for alerts
            await CheckLowStockAlertsAsync();
            await CheckExpiryAlertsAsync();

            // Generate notifications
            await GenerateNotificationsAsync();

            // Update dashboard metrics
            await UpdateDashboardMetricsAsync();
        }

        // Update dashboard metrics in real-time
        private async Task UpdateDashboardMetricsAsync()
        {
            var today = DateTime.UtcNow.Date;

            // Update sales metrics
            var todaySales = await _context.Sales
                .Where(s => s.Date.Date == today)
                .SumAsync(s => s.TotalAmount);

            var todayTransactions = await _context.Sales
                .Where(s => s.Date.Date == today)
                .CountAsync();

            // Update inventory metrics
            var lowStockCount = await _context.Products
                .Where(p => p.Quantity <= p.MinimumStockLevel && p.IsActive)
                .CountAsync();

            var expiringCount = await _context.Products
                .Where(p => p.ExpiryDate <= DateTime.UtcNow.AddDays(30) && p.IsActive)
                .CountAsync();

            // Update financial metrics
            var todayExpenses = await _context.Expenses
                .Where(e => e.Date.Date == today && e.Status == "approved")
                .SumAsync(e => e.Amount);

            var netProfit = todaySales - todayExpenses;

            // These metrics can be cached or stored in a separate dashboard metrics table
            // for faster retrieval in the dashboard
        }
    }
}