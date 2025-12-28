using System;

namespace PharmacyPOS.Domain
{
    public class AuditLog
    {
        public int AuditLogID { get; set; }
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
        public int? UserID { get; set; }
        public string Username { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty; // create, update, delete, login, logout
        public string Entity { get; set; } = string.Empty; // product, sale, customer, etc.
        public int? EntityID { get; set; }
        public string? OldValues { get; set; } // JSON serialized old values
        public string? NewValues { get; set; } // JSON serialized new values
        public string? Details { get; set; }
        public string IPAddress { get; set; } = string.Empty;
        public string UserAgent { get; set; } = string.Empty;
        public string Level { get; set; } = "Info"; // Info, Warning, Error, Critical
        
        // Navigation properties
        public User? User { get; set; }
    }
} 