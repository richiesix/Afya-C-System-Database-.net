using System;
using System.Collections.Generic;

namespace PharmacyPOS.Domain
{
    public class Warehouse
    {
        public int WarehouseID { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string ContactPerson { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        
        // Navigation properties
        public ICollection<WarehouseItem>? WarehouseItems { get; set; }
        public ICollection<InventoryTransfer>? OutgoingTransfers { get; set; }
        public ICollection<InventoryTransfer>? IncomingTransfers { get; set; }
    }

    public class WarehouseItem
    {
        public int WarehouseItemID { get; set; }
        public int WarehouseID { get; set; }
        public int ProductID { get; set; }
        public int Quantity { get; set; }
        public string Location { get; set; } = string.Empty; // Shelf, Aisle, etc.
        public DateTime LastUpdated { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public Warehouse? Warehouse { get; set; }
        public Product? Product { get; set; }
    }

    public class InventoryTransfer
    {
        public int TransferID { get; set; }
        public string TransferNumber { get; set; } = string.Empty;
        public DateTime TransferDate { get; set; }
        public int FromWarehouseID { get; set; }
        public int ToWarehouseID { get; set; }
        public int UserID { get; set; }
        public string Status { get; set; } = string.Empty; // pending, in_transit, completed, cancelled
        public string Notes { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? CompletedAt { get; set; }
        
        // Navigation properties
        public Warehouse? FromWarehouse { get; set; }
        public Warehouse? ToWarehouse { get; set; }
        public User? User { get; set; }
        public ICollection<TransferItem>? TransferItems { get; set; }
    }

    public class TransferItem
    {
        public int TransferItemID { get; set; }
        public int TransferID { get; set; }
        public int ProductID { get; set; }
        public int Quantity { get; set; }
        public string Notes { get; set; } = string.Empty;
        
        // Navigation properties
        public InventoryTransfer? Transfer { get; set; }
        public Product? Product { get; set; }
    }
} 