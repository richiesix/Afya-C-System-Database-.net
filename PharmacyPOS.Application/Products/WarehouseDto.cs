using System.ComponentModel.DataAnnotations;

namespace PharmacyPOS.Application.Products
{
    public class WarehouseDto
    {
        public int WarehouseID { get; set; }

        [Required, StringLength(100)]
        public string WarehouseName { get; set; } = string.Empty;

        [Range(0, int.MaxValue)]
        public int Quantity { get; set; }

        [StringLength(50)]
        public string Location { get; set; } = "Default";
    }
}
