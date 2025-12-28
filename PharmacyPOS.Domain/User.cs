using System;
using System.Collections.Generic;

namespace PharmacyPOS.Domain
{
    public class User
    {
        public int UserID { get; set; }
        public string Username { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? LastLoginAt { get; set; }
        public string? RefreshToken { get; set; }
        public DateTime? RefreshTokenExpiry { get; set; }

        // Navigation properties
        public ICollection<Sale>? Sales { get; set; }
        public ICollection<Return>? Returns { get; set; }
        public ICollection<InventoryTransfer>? InventoryTransfers { get; set; }
        public ICollection<Analytics>? Analytics { get; set; }
        public ICollection<Expense>? Expenses { get; set; }
        public ICollection<Expense>? ApprovedExpenses { get; set; }
        public ICollection<Transaction>? Transactions { get; set; }
        public ICollection<AuditLog>? AuditLogs { get; set; }
        public ICollection<Notification>? Notifications { get; set; }
    }
}