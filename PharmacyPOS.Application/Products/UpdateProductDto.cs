using System.ComponentModel.DataAnnotations;

namespace PharmacyPOS.Application.Products
{
    public class UpdateProductDto
    {
        [StringLength(100)]
        public string? Name { get; set; }

        [StringLength(500)]
        public string? Description { get; set; }

        [StringLength(50)]
        public string? BatchNo { get; set; }

        public DateTime? ExpiryDate { get; set; }

        [Range(0, int.MaxValue)]
        public int? Quantity { get; set; }

        [Range(0, int.MaxValue)]
        public int? MinimumStockLevel { get; set; }

        [Range(0.01, double.MaxValue)]
        public decimal? UnitPrice { get; set; }

        [Range(0.01, double.MaxValue)]
        public decimal? SalePrice { get; set; }

        [StringLength(100)]
        public string? Manufacturer { get; set; }

        public bool? RequiresPrescription { get; set; }

        public bool? IsActive { get; set; }

        // Warehouse assignments for Edit Product form
        public List<WarehouseAssignmentDto>? WarehouseAssignments { get; set; }
    }

    public class WarehouseAssignmentDto
    {
        public int? WarehouseItemID { get; set; } // null for new assignments
        public int WarehouseID { get; set; }
        public int Quantity { get; set; }
        public string? Location { get; set; }
        public int MinStockLevel { get; set; } = 10;
        public int MaxStockLevel { get; set; } = 100;
        public int ReorderPoint { get; set; } = 20;
        public bool IsDeleted { get; set; } = false;
    }
}