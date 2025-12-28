using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Reports;
using PharmacyPOS.Domain;
using PharmacyPOS.Domain.Interfaces;

namespace PharmacyPOS.Application.Services
{
    public class ReportsService : IReportsService
    {
        private readonly ISaleRepository _saleRepository;
        private readonly IProductRepository _productRepository;

        public ReportsService(ISaleRepository saleRepository, IProductRepository productRepository)
        {
            _saleRepository = saleRepository;
            _productRepository = productRepository;
        }

        public async Task<SalesReportDto> GenerateSalesReportAsync(DateTime startDate, DateTime endDate)
        {
            var sales = await _saleRepository.GetAllAsync();
            var filteredSales = sales.Where(s => s.Date.Date >= startDate.Date && s.Date.Date <= endDate.Date).ToList();

            var report = new SalesReportDto
            {
                StartDate = startDate,
                EndDate = endDate,
                TotalSales = filteredSales.Sum(s => s.TotalAmount),
                TotalTransactions = filteredSales.Count,
                AverageTransactionValue = filteredSales.Any() ? filteredSales.Average(s => s.TotalAmount) : 0
            };

            // Daily sales breakdown
            var dailySales = filteredSales
                .GroupBy(s => s.Date.Date)
                .Select(g => new DailySalesDto
                {
                    Date = g.Key,
                    TotalSales = g.Sum(s => s.TotalAmount),
                    TransactionCount = g.Count()
                })
                .OrderBy(d => d.Date)
                .ToList();

            report.DailySales = dailySales;

            // Top products
            var topProducts = filteredSales
                .SelectMany(s => s.SaleItems ?? new List<SaleItem>())
                .GroupBy(si => si.Product?.Name ?? "Unknown")
                .Select(g => new TopProductDto
                {
                    ProductName = g.Key,
                    QuantitySold = g.Sum(si => si.Quantity),
                    TotalRevenue = g.Sum(si => si.Quantity * si.UnitPrice)
                })
                .OrderByDescending(p => p.TotalRevenue)
                .Take(10)
                .ToList();

            report.TopProducts = topProducts;

            return report;
        }

        public async Task<InventoryReportDto> GenerateInventoryReportAsync()
        {
            var products = await _productRepository.GetAllAsync();
            var currentDate = DateTime.Now;

            var report = new InventoryReportDto
            {
                TotalProducts = products.Count(),
                TotalInventoryValue = products.Sum(p => p.Quantity * p.UnitPrice)
            };

            // Low stock products (less than 10 units)
            var lowStockProducts = products
                .Where(p => p.Quantity < 10)
                .Select(p => new LowStockProductDto
                {
                    ProductName = p.Name,
                    BatchNo = p.BatchNo,
                    CurrentStock = p.Quantity,
                    UnitPrice = p.UnitPrice,
                    TotalValue = p.Quantity * p.UnitPrice
                })
                .ToList();

            report.LowStockProducts = lowStockProducts;
            report.LowStockCount = lowStockProducts.Count;

            // Expiring products (within 30 days)
            var expiringProducts = products
                .Where(p => p.ExpiryDate.Date <= currentDate.AddDays(30).Date && p.ExpiryDate.Date >= currentDate.Date)
                .Select(p => new ExpiringProductDto
                {
                    ProductName = p.Name,
                    BatchNo = p.BatchNo,
                    ExpiryDate = p.ExpiryDate,
                    DaysUntilExpiry = (p.ExpiryDate.Date - currentDate.Date).Days,
                    CurrentStock = p.Quantity,
                    UnitPrice = p.UnitPrice,
                    TotalValue = p.Quantity * p.UnitPrice
                })
                .OrderBy(p => p.ExpiryDate)
                .ToList();

            report.ExpiringProducts = expiringProducts;
            report.ExpiringCount = expiringProducts.Count;

            return report;
        }

        public Task<byte[]> GenerateSalesReportPdfAsync(DateTime startDate, DateTime endDate)
        {
            // TODO: Implement PDF generation
            throw new NotImplementedException("PDF generation not yet implemented");
        }

        public Task<byte[]> GenerateInventoryReportPdfAsync()
        {
            // TODO: Implement PDF generation
            throw new NotImplementedException("PDF generation not yet implemented");
        }
    }
} 