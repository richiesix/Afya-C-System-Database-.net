using System.ComponentModel.DataAnnotations;

namespace PharmacyPOS.Application.Sales
{
    public class CreateSaleDto
    {
        [Required]
        public int UserID { get; set; }
        public int? CustomerID { get; set; }
        [Required]
        public int WarehouseID { get; set; } // Warehouse where sale is made
        [Range(0, double.MaxValue)]
        public decimal Discount { get; set; }
        [Required]
        public List<CreateSaleItemDto> SaleItems { get; set; } = new();
    }

    public class CreateSaleItemDto
    {
        [Required]
        public int ProductID { get; set; }
        [Required]
        public int WarehouseID { get; set; } // Warehouse from which item is sold
        [Range(1, int.MaxValue)]
        public int Quantity { get; set; }
        [Range(0, double.MaxValue)]
        public decimal UnitPrice { get; set; }
    }
}