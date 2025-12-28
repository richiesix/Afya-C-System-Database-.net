namespace PharmacyPOS.Application.Reports
{
    public class InventoryReportDto
    {
        public int TotalProducts { get; set; }
        public int LowStockCount { get; set; }
        public int ExpiringCount { get; set; }
        public decimal TotalInventoryValue { get; set; }
        public List<LowStockProductDto> LowStockProducts { get; set; } = new();
        public List<ExpiringProductDto> ExpiringProducts { get; set; } = new();
    }

    public class LowStockProductDto
    {
        public string ProductName { get; set; } = string.Empty;
        public string BatchNo { get; set; } = string.Empty;
        public int CurrentStock { get; set; }
        public int MinimumStock { get; set; } = 10; // Default minimum stock level
        public decimal UnitPrice { get; set; }
        public decimal TotalValue { get; set; }
    }

    public class ExpiringProductDto
    {
        public string ProductName { get; set; } = string.Empty;
        public string BatchNo { get; set; } = string.Empty;
        public DateTime ExpiryDate { get; set; }
        public int DaysUntilExpiry { get; set; }
        public int CurrentStock { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal TotalValue { get; set; }
    }
} 