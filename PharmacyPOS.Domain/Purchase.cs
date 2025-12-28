using System;
using System.Collections.Generic;

namespace PharmacyPOS.Domain
{
    public class Purchase
    {
        public int PurchaseID { get; set; }
        public DateTime Date { get; set; }
        public int SupplierID { get; set; }
        public decimal TotalAmount { get; set; }
        public Supplier? Supplier { get; set; }
        public ICollection<PurchaseItem>? PurchaseItems { get; set; }
    }

    public class PurchaseItem
    {
        public int PurchaseItemID { get; set; }
        public int PurchaseID { get; set; }
        public int ProductID { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public DateTime ExpiryDate { get; set; }
        public Purchase? Purchase { get; set; }
        public Product? Product { get; set; }
    }
} 