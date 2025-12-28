using System.ComponentModel.DataAnnotations;

namespace PharmacyPOS.Application.Products
{
    public class WarehouseInventoryRequest
    {
        [Required]
        public int WarehouseId { get; set; }

        [Required]
        public int ProductId { get; set; }

        [Required]
        [Range(0, int.MaxValue)]
        public int Quantity { get; set; }

        [Range(0, int.MaxValue)]
        public int MinStockLevel { get; set; } = 10;

        [Range(0, int.MaxValue)]
        public int MaxStockLevel { get; set; } = 100;

        [Range(0, int.MaxValue)]
        public int ReorderPoint { get; set; } = 20;

        public string? Location { get; set; }
    }
}