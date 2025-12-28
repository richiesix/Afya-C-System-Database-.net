using System;
using System.Collections.Generic;

namespace PharmacyPOS.Domain
{
    public class Return
    {
        public int ReturnID { get; set; }
        public string ReturnNumber { get; set; } = string.Empty;
        public DateTime ReturnDate { get; set; }
        public int CustomerID { get; set; }
        public int? OriginalSaleID { get; set; }
        public int UserID { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal RefundAmount { get; set; }
        public string RefundMethod { get; set; } = string.Empty; // cash, credit, exchange
        public string Status { get; set; } = string.Empty; // pending, approved, rejected, completed
        public string Notes { get; set; } = string.Empty;
        public string? ProcessedBy { get; set; }
        public DateTime? ProcessedDate { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        
        // Navigation properties
        public Customer? Customer { get; set; }
        public Sale? OriginalSale { get; set; }
        public User? User { get; set; }
        public ICollection<ReturnItem>? ReturnItems { get; set; }
    }

    public class ReturnItem
    {
        public int ReturnItemID { get; set; }
        public int ReturnID { get; set; }
        public int ProductID { get; set; }
        public int Quantity { get; set; }
        public decimal OriginalPrice { get; set; }
        public string ReturnReason { get; set; } = string.Empty;
        public string Condition { get; set; } = string.Empty; // good, damaged, expired, opened
        public string? Notes { get; set; }
        
        // Navigation properties
        public Return? Return { get; set; }
        public Product? Product { get; set; }
    }
} 