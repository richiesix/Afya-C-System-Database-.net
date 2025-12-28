using System;
using System.Collections.Generic;

namespace PharmacyPOS.Domain
{
    public class Product
    {
        public int ProductID { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string BatchNo { get; set; } = string.Empty;
        public DateTime ExpiryDate { get; set; }
        public int Quantity { get; set; }
        public int MinimumStockLevel { get; set; } = 10;
        public decimal UnitPrice { get; set; }
        public decimal SalePrice { get; set; }
        public string Manufacturer { get; set; } = string.Empty;
        public int? SupplierID { get; set; }
        public bool RequiresPrescription { get; set; } = false;
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }

        // Navigation properties
        public ICollection<PurchaseItem>? PurchaseItems { get; set; }
        public ICollection<SaleItem>? SaleItems { get; set; }
        public ICollection<ReturnItem>? ReturnItems { get; set; }
        public ICollection<WarehouseItem>? WarehouseItems { get; set; }
        public ICollection<TransferItem>? TransferItems { get; set; }
        public ICollection<Analytics>? Analytics { get; set; }
        public ICollection<SalesAnalytics>? SalesAnalytics { get; set; }
        public ICollection<InventoryAnalytics>? InventoryAnalytics { get; set; }
        public Supplier? Supplier { get; set; }
    }
}