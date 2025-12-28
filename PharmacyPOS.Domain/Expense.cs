using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace PharmacyPOS.Domain
{
    public class Expense
    {
        public int ExpenseID { get; set; }
        public string ExpenseNumber { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public string Description { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public int CategoryID { get; set; }
        public int UserID { get; set; }
        public string PaymentMethod { get; set; } = string.Empty; // cash, card, bank_transfer
        public string Status { get; set; } = string.Empty; // pending, approved, paid, rejected
        public string? ReceiptNumber { get; set; }
        public string? Notes { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public int? ApprovedBy { get; set; }

        // Navigation properties
        public ExpenseCategory? Category { get; set; }
        public User? User { get; set; }
        public User? ApprovedByUser { get; set; }
    }

    public class ExpenseCategory
    {
        [Key]
        public int CategoryID { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Color { get; set; } = "#3B82F6"; // Default blue color
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }

        // Navigation properties
        public ICollection<Expense>? Expenses { get; set; }
    }
}