using System;
using System.Collections.Generic;

namespace PharmacyPOS.Domain
{
    public class Sale
    {
        public int SaleID { get; set; }
        public DateTime Date { get; set; }
        public decimal TotalAmount { get; set; }
        public int UserID { get; set; }
        public int? CustomerID { get; set; }
        public int? WarehouseID { get; set; } // Warehouse where sale was made
        public decimal Discount { get; set; }
        public User? User { get; set; }
        public Customer? Customer { get; set; }
        public Warehouse? Warehouse { get; set; }
        public ICollection<SaleItem>? SaleItems { get; set; }
        public ICollection<Return>? Returns { get; set; }
    }

    public class SaleItem
    {
        public int SaleItemID { get; set; }
        public int SaleID { get; set; }
        public int ProductID { get; set; }
        public int WarehouseID { get; set; } // Warehouse from which item was sold
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public Sale? Sale { get; set; }
        public Product? Product { get; set; }
        public Warehouse? Warehouse { get; set; }
    }
}