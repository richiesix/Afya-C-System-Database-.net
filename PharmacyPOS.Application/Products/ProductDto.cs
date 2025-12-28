namespace PharmacyPOS.Application.Products
{
    public class ProductDto
    {
        public int ProductID { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string BatchNo { get; set; } = string.Empty;
        public DateTime ExpiryDate { get; set; }
        public int Quantity { get; set; }
        public int MinimumStockLevel { get; set; } = 10;
        public decimal UnitPrice { get; set; }
        public decimal SalePrice { get; set; }
        public string Manufacturer { get; set; } = string.Empty;
        public bool RequiresPrescription { get; set; } = false;
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }

    public class WarehouseProductDto
    {
        public int ProductID { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string BatchNumber { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public int AvailableQty { get; set; }
        public DateTime ExpiryDate { get; set; }
        public int WarehouseID { get; set; }
        public string WarehouseName { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public string Category { get; set; } = "General";
        public decimal UnitPrice { get; set; }
        public bool IsLowStock { get; set; }
        public int DaysUntilExpiry { get; set; }
    }
} 