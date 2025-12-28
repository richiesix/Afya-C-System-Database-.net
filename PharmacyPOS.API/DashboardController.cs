using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Infrastructure;
using PharmacyPOS.Domain;

namespace PharmacyPOS.API
{
    [ApiController]
    [Route("api/[controller]")]
    // [Authorize] // Temporarily disabled for development
    public class DashboardController : ControllerBase
    {
        private readonly AppDbContext _context;

        public DashboardController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview()
        {
            try
            {
                var today = DateTime.UtcNow.Date;
                var startOfMonth = new DateTime(today.Year, today.Month, 1);
                var startOfWeek = today.AddDays(-(int)today.DayOfWeek);

                // Get total counts
                var totalProducts = await _context.Products.CountAsync();
                var totalCustomers = await _context.Customers.CountAsync();
                var totalWarehouses = await _context.Warehouses.CountAsync(w => w.IsActive);

                // Get today's sales
                var todaySales = await _context.Sales
                    .Where(s => s.Date.Date == today)
                    .CountAsync();

                var todayRevenue = await _context.Sales
                    .Where(s => s.Date.Date == today)
                    .SumAsync(s => s.TotalAmount);

                // Get this week's sales
                var weekSales = await _context.Sales
                    .Where(s => s.Date >= startOfWeek)
                    .CountAsync();

                var weekRevenue = await _context.Sales
                    .Where(s => s.Date >= startOfWeek)
                    .SumAsync(s => s.TotalAmount);

                // Get this month's sales
                var monthSales = await _context.Sales
                    .Where(s => s.Date >= startOfMonth)
                    .CountAsync();

                var monthRevenue = await _context.Sales
                    .Where(s => s.Date >= startOfMonth)
                    .SumAsync(s => s.TotalAmount);

                // Get low stock products (products with quantity < 10)
                var lowStockProducts = await _context.WarehouseItems
                    .Include(wi => wi.Product)
                    .Where(wi => wi.Quantity < 10)
                    .Select(wi => new
                    {
                        productId = wi.ProductID,
                        productName = wi.Product!.Name,
                        currentStock = wi.Quantity,
                        minimumStock = 10, // Default minimum
                        unitPrice = wi.Product.UnitPrice
                    })
                    .ToListAsync();

                // Get out of stock products
                var outOfStockProducts = await _context.WarehouseItems
                    .Include(wi => wi.Product)
                    .Where(wi => wi.Quantity == 0)
                    .Select(wi => new
                    {
                        productId = wi.ProductID,
                        productName = wi.Product!.Name,
                        unitPrice = wi.Product.UnitPrice
                    })
                    .ToListAsync();

                // Get total inventory value
                var totalInventoryValue = await _context.WarehouseItems
                    .Include(wi => wi.Product)
                    .SumAsync(wi => wi.Quantity * wi.Product!.UnitPrice);

                // Get new customers this month
                var newCustomersThisMonth = await _context.Customers
                    .Where(c => c.CreatedAt >= startOfMonth)
                    .CountAsync();

                // Get active customers this month (customers who made purchases)
                var activeCustomersThisMonth = await _context.Sales
                    .Where(s => s.Date >= startOfMonth)
                    .Select(s => s.CustomerID)
                    .Distinct()
                    .CountAsync();

                // Get total expenses (if Expense entity exists)
                var totalExpenses = 0m;
                var monthExpenses = 0m;
                try
                {
                    totalExpenses = await _context.Expenses.SumAsync(e => e.Amount);
                    monthExpenses = await _context.Expenses
                        .Where(e => e.Date >= startOfMonth)
                        .SumAsync(e => e.Amount);
                }
                catch
                {
                    // Expenses table might not exist yet
                    totalExpenses = 0;
                    monthExpenses = 0;
                }

                // Get pending expenses count
                var pendingExpenses = 0;
                try
                {
                    pendingExpenses = await _context.Expenses
                        .Where(e => e.Status == "pending")
                        .CountAsync();
                }
                catch
                {
                    pendingExpenses = 0;
                }

                // Get recent activity (last 10 sales)
                var recentSales = await _context.Sales
                    .Include(s => s.Customer)
                    .OrderByDescending(s => s.Date)
                    .Take(10)
                    .Select(s => new
                    {
                        lastSale = s.Date.ToString("yyyy-MM-dd HH:mm:ss"),
                        customerName = s.Customer != null ? s.Customer.Name : "Walk-in Customer",
                        amount = s.TotalAmount
                    })
                    .ToListAsync();

                var lastSale = recentSales.FirstOrDefault()?.lastSale;
                var lastExpense = ""; // Will be empty until expenses are implemented
                var lastPurchase = ""; // Will be empty until purchases are implemented

                // Calculate net profit
                var netProfit = monthRevenue - monthExpenses;

                // Get top products by revenue this month
                var topProducts = await _context.SaleItems
                    .Include(si => si.Product)
                    .Include(si => si.Sale)
                    .Where(si => si.Sale!.Date >= startOfMonth)
                    .GroupBy(si => new { si.ProductID, si.Product!.Name })
                    .Select(g => new
                    {
                        name = g.Key.Name,
                        quantitySold = g.Sum(si => si.Quantity),
                        revenue = g.Sum(si => si.Quantity * si.UnitPrice)
                    })
                    .OrderByDescending(p => p.revenue)
                    .Take(5)
                    .ToListAsync();

                var overview = new
                {
                    date = today.ToString("yyyy-MM-dd"),
                    period = new
                    {
                        today = today.ToString("yyyy-MM-dd"),
                        startOfWeek = startOfWeek.ToString("yyyy-MM-dd"),
                        endOfWeek = startOfWeek.AddDays(6).ToString("yyyy-MM-dd"),
                        startOfMonth = startOfMonth.ToString("yyyy-MM-dd"),
                        endOfMonth = startOfMonth.AddMonths(1).AddDays(-1).ToString("yyyy-MM-dd")
                    },
                    metrics = new
                    {
                        // Product metrics
                        totalProducts = totalProducts,
                        lowStockProducts = lowStockProducts.Count,
                        outOfStockProducts = outOfStockProducts.Count,
                        totalInventoryValue = totalInventoryValue,

                        // Sales metrics
                        todaySales = todaySales,
                        todayRevenue = todayRevenue,
                        weekSales = weekSales,
                        weekRevenue = weekRevenue,
                        monthSales = monthSales,
                        monthRevenue = monthRevenue,

                        // Customer metrics
                        totalCustomers = totalCustomers,
                        newCustomersThisMonth = newCustomersThisMonth,
                        activeCustomersThisMonth = activeCustomersThisMonth,

                        // Financial metrics
                        totalExpenses = totalExpenses,
                        monthExpenses = monthExpenses,
                        totalBalance = monthRevenue - monthExpenses,
                        balancesByType = new Dictionary<string, decimal>
                        {
                            { "revenue", monthRevenue },
                            { "expenses", monthExpenses },
                            { "profit", netProfit }
                        }
                    },
                    analytics = new
                    {
                        comprehensiveAnalytics = new { },
                        insights = new { },
                        trends = new
                        {
                            salesTrend = weekSales > 0 ? "up" : "stable",
                            revenueTrend = weekRevenue > 0 ? "up" : "stable",
                            customerTrend = newCustomersThisMonth > 0 ? "up" : "stable"
                        },
                        topProducts = topProducts
                    },
                    insights = new
                    {
                        insights = new object[] { },
                        recommendations = new string[] { },
                        predictions = new { }
                    },
                    alerts = new
                    {
                        lowStockAlerts = lowStockProducts,
                        outOfStockAlerts = outOfStockProducts,
                        pendingExpenses = pendingExpenses,
                        pendingReturns = 0, // Will be implemented when returns are added
                        recentActivity = new
                        {
                            lastSale = lastSale,
                            lastExpense = lastExpense,
                            lastPurchase = lastPurchase
                        }
                    }
                };

                return Ok(new { success = true, data = overview });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("sales-summary")]
        public async Task<IActionResult> GetSalesSummary([FromQuery] string? startDate = null, [FromQuery] string? endDate = null)
        {
            try
            {
                var start = !string.IsNullOrEmpty(startDate) ? DateTime.Parse(startDate) : DateTime.UtcNow.AddDays(-30);
                var end = !string.IsNullOrEmpty(endDate) ? DateTime.Parse(endDate) : DateTime.UtcNow;

                var sales = await _context.Sales
                    .Include(s => s.Customer)
                    .Include(s => s.SaleItems)
                    .ThenInclude(si => si.Product)
                    .Where(s => s.Date >= start && s.Date <= end)
                    .ToListAsync();

                var totalSales = sales.Count;
                var totalRevenue = sales.Sum(s => s.TotalAmount);
                var averageOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0;
                var uniqueCustomers = sales.Select(s => s.CustomerID).Distinct().Count();
                var totalDiscounts = sales.Sum(s => s.Discount);
                var netRevenue = totalRevenue - totalDiscounts;

                var averageItemsPerSale = sales.Count > 0 ?
                    sales.Sum(s => s.SaleItems?.Count ?? 0) / (double)sales.Count : 0;

                // Daily breakdown
                var dailyBreakdown = sales
                    .GroupBy(s => s.Date.Date)
                    .Select(g => new
                    {
                        date = g.Key.ToString("yyyy-MM-dd"),
                        sales = g.Count(),
                        revenue = g.Sum(s => s.TotalAmount),
                        customers = g.Select(s => s.CustomerID).Distinct().Count(),
                        averageOrderValue = g.Count() > 0 ? g.Sum(s => s.TotalAmount) / g.Count() : 0
                    })
                    .OrderBy(d => d.date)
                    .ToList();

                // Top products
                var topProducts = sales
                    .SelectMany(s => s.SaleItems ?? new List<SaleItem>())
                    .GroupBy(si => new { si.ProductID, si.Product!.Name })
                    .Select(g => new
                    {
                        productId = g.Key.ProductID,
                        productName = g.Key.Name,
                        totalQuantity = g.Sum(si => si.Quantity),
                        totalRevenue = g.Sum(si => si.Quantity * si.UnitPrice),
                        averagePrice = g.Average(si => si.UnitPrice),
                        salesCount = g.Count()
                    })
                    .OrderByDescending(p => p.totalRevenue)
                    .Take(10)
                    .ToList();

                // Customer analysis
                var customerAnalysis = new
                {
                    totalCustomers = uniqueCustomers,
                    averageOrderValue = averageOrderValue,
                    topSpenders = sales
                        .GroupBy(s => s.CustomerID)
                        .Select(g => new
                        {
                            customerId = g.Key,
                            totalPurchases = g.Count(),
                            totalSpent = g.Sum(s => s.TotalAmount),
                            averageOrderValue = g.Count() > 0 ? g.Sum(s => s.TotalAmount) / g.Count() : 0,
                            lastPurchase = g.Max(s => s.Date).ToString("yyyy-MM-dd")
                        })
                        .OrderByDescending(c => c.totalSpent)
                        .Take(5)
                        .ToList(),
                    customerSegments = new
                    {
                        highValue = sales.GroupBy(s => s.CustomerID).Count(g => g.Sum(s => s.TotalAmount) > 1000),
                        mediumValue = sales.GroupBy(s => s.CustomerID).Count(g => g.Sum(s => s.TotalAmount) > 100 && g.Sum(s => s.TotalAmount) <= 1000),
                        lowValue = sales.GroupBy(s => s.CustomerID).Count(g => g.Sum(s => s.TotalAmount) <= 100)
                    }
                };

                var summary = new
                {
                    period = new
                    {
                        startDate = start.ToString("yyyy-MM-dd"),
                        endDate = end.ToString("yyyy-MM-dd")
                    },
                    metrics = new
                    {
                        totalSales = totalSales,
                        totalRevenue = totalRevenue,
                        averageOrderValue = averageOrderValue,
                        totalDiscounts = totalDiscounts,
                        netRevenue = netRevenue,
                        uniqueCustomers = uniqueCustomers,
                        averageItemsPerSale = averageItemsPerSale
                    },
                    dailyBreakdown = dailyBreakdown,
                    topProducts = topProducts,
                    customerAnalysis = customerAnalysis
                };

                return Ok(new { success = true, data = summary });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("financial-summary")]
        public async Task<IActionResult> GetFinancialSummary([FromQuery] string? startDate = null, [FromQuery] string? endDate = null)
        {
            try
            {
                var start = !string.IsNullOrEmpty(startDate) ? DateTime.Parse(startDate) : DateTime.UtcNow.AddDays(-30);
                var end = !string.IsNullOrEmpty(endDate) ? DateTime.Parse(endDate) : DateTime.UtcNow;

                // Get revenue data
                var sales = await _context.Sales
                    .Where(s => s.Date >= start && s.Date <= end)
                    .ToListAsync();

                var totalRevenue = sales.Sum(s => s.TotalAmount);
                var grossProfit = totalRevenue; // Assuming no COGS for now

                // Get expense data
                var totalExpenses = 0m;
                var operatingExpenses = 0m;
                var expenseBreakdown = new List<object>();

                try
                {
                    var expenses = await _context.Expenses
                        .Include(e => e.Category)
                        .Where(e => e.Date >= start && e.Date <= end)
                        .ToListAsync();

                    totalExpenses = expenses.Sum(e => e.Amount);
                    operatingExpenses = totalExpenses; // All expenses are operating for now

                    expenseBreakdown = expenses
                        .GroupBy(e => e.Category?.Name ?? "Other")
                        .Select(g => new
                        {
                            category = g.Key,
                            totalAmount = g.Sum(e => e.Amount),
                            count = g.Count(),
                            averageAmount = g.Count() > 0 ? g.Sum(e => e.Amount) / g.Count() : 0,
                            percentage = totalExpenses > 0 ? (g.Sum(e => e.Amount) / totalExpenses) * 100 : 0
                        })
                        .Cast<object>()
                        .ToList();
                }
                catch
                {
                    // Expenses might not be implemented yet
                    totalExpenses = 0;
                    operatingExpenses = 0;
                    expenseBreakdown = new List<object>();
                }

                var netProfit = grossProfit - totalExpenses;
                var profitMargin = grossProfit > 0 ? (netProfit / grossProfit) * 100 : 0;

                // Revenue trends
                var revenueTrends = sales
                    .GroupBy(s => s.Date.Date)
                    .Select(g => new
                    {
                        date = g.Key.ToString("yyyy-MM-dd"),
                        revenue = g.Sum(s => s.TotalAmount),
                        sales = g.Count(),
                        averageOrderValue = g.Count() > 0 ? g.Sum(s => s.TotalAmount) / g.Count() : 0
                    })
                    .OrderBy(r => r.date)
                    .ToList();

                var cashFlow = new
                {
                    netCashFlow = totalRevenue - totalExpenses,
                    revenue = totalRevenue,
                    expenses = totalExpenses,
                    cashFlowRatio = totalExpenses > 0 ? totalRevenue / totalExpenses : 0,
                    operatingMargin = grossProfit > 0 ? ((grossProfit - operatingExpenses) / grossProfit) * 100 : 0
                };

                var financialRatios = new
                {
                    grossMargin = grossProfit > 0 ? ((grossProfit - 0) / grossProfit) * 100 : 0, // No COGS for now
                    netMargin = grossProfit > 0 ? (netProfit / grossProfit) * 100 : 0,
                    returnOnInvestment = 0 // Will be calculated when we have investment data
                };

                var summary = new
                {
                    period = new
                    {
                        startDate = start.ToString("yyyy-MM-dd"),
                        endDate = end.ToString("yyyy-MM-dd")
                    },
                    metrics = new
                    {
                        totalRevenue = totalRevenue,
                        totalExpenses = totalExpenses,
                        netProfit = netProfit,
                        profitMargin = profitMargin,
                        grossProfit = grossProfit,
                        operatingExpenses = operatingExpenses
                    },
                    expenseBreakdown = expenseBreakdown,
                    revenueTrends = revenueTrends,
                    cashFlow = cashFlow,
                    financialRatios = financialRatios
                };

                return Ok(new { success = true, data = summary });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("real-time-metrics")]
        public async Task<IActionResult> GetRealTimeMetrics()
        {
            try
            {
                var now = DateTime.UtcNow;
                var today = now.Date;
                var lastHour = now.AddHours(-1);

                // Today's metrics
                var todaySales = await _context.Sales
                    .Where(s => s.Date.Date == today)
                    .CountAsync();

                var todayRevenue = await _context.Sales
                    .Where(s => s.Date.Date == today)
                    .SumAsync(s => s.TotalAmount);

                var todayCustomers = await _context.Sales
                    .Where(s => s.Date.Date == today)
                    .Select(s => s.CustomerID)
                    .Distinct()
                    .CountAsync();

                // Last hour metrics
                var lastHourSales = await _context.Sales
                    .Where(s => s.Date >= lastHour)
                    .CountAsync();

                var lastHourRevenue = await _context.Sales
                    .Where(s => s.Date >= lastHour)
                    .SumAsync(s => s.TotalAmount);

                // Alert counts
                var lowStockCount = await _context.WarehouseItems
                    .CountAsync(wi => wi.Quantity < 10);

                var outOfStockCount = await _context.WarehouseItems
                    .CountAsync(wi => wi.Quantity == 0);

                var pendingExpenses = 0;
                var pendingReturns = 0;

                try
                {
                    pendingExpenses = await _context.Expenses
                        .CountAsync(e => e.Status == "pending");
                }
                catch
                {
                    // Expenses might not be implemented yet
                    pendingExpenses = 0;
                }

                var metrics = new
                {
                    timestamp = now.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                    today = new
                    {
                        sales = todaySales,
                        revenue = todayRevenue,
                        customers = todayCustomers
                    },
                    lastHour = new
                    {
                        sales = lastHourSales,
                        revenue = lastHourRevenue
                    },
                    alerts = new
                    {
                        lowStockCount = lowStockCount,
                        outOfStockCount = outOfStockCount,
                        pendingExpenses = pendingExpenses,
                        pendingReturns = pendingReturns
                    }
                };

                return Ok(new { success = true, data = metrics });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }
    }
}
