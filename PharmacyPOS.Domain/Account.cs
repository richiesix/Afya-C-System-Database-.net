using System;
using System.Collections.Generic;

namespace PharmacyPOS.Domain
{
    public class Account
    {
        public int AccountID { get; set; }
        public string AccountNumber { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty; // cash, bank, credit_card, accounts_receivable, accounts_payable
        public decimal Balance { get; set; }
        public string Currency { get; set; } = "TZS";
        public string? BankName { get; set; }
        public string? BankAccountNumber { get; set; }
        public string? BankBranch { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        
        // Navigation properties
        public ICollection<Transaction>? Transactions { get; set; }
    }

    public class Transaction
    {
        public int TransactionID { get; set; }
        public string TransactionNumber { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public int AccountID { get; set; }
        public string Type { get; set; } = string.Empty; // debit, credit
        public decimal Amount { get; set; }
        public string Description { get; set; } = string.Empty;
        public string Reference { get; set; } = string.Empty; // sale_id, purchase_id, expense_id, etc.
        public string ReferenceType { get; set; } = string.Empty; // sale, purchase, expense, transfer
        public int? UserID { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public Account? Account { get; set; }
        public User? User { get; set; }
    }
} 