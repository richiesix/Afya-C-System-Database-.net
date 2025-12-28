using System;

namespace PharmacyPOS.Domain
{
    public class Notification
    {
        public int NotificationID { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty; // info, warning, error, success
        public string Category { get; set; } = string.Empty; // inventory, sales, financial, system
        public int? UserID { get; set; }
        public int? ProductID { get; set; }
        public int? SaleID { get; set; }
        public int? PurchaseID { get; set; }
        public int? ReturnID { get; set; }
        public int? ExpenseID { get; set; }
        public bool IsRead { get; set; } = false;
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? ReadAt { get; set; }
        public DateTime? ExpiresAt { get; set; }
        
        // Navigation properties
        public User? User { get; set; }
        public Product? Product { get; set; }
        public Sale? Sale { get; set; }
        public Purchase? Purchase { get; set; }
        public Return? Return { get; set; }
        public Expense? Expense { get; set; }
    }
} 