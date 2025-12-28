
using System.Collections.Generic;
using System.Linq;

namespace PharmacyPOS.Application.Products
{
    public class ProductWithWarehousesDto
    {
        public int ProductID { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public List<WarehouseDto> Warehouses { get; set; } = new();
        
        public int TotalQuantity => Warehouses.Sum(w => w.Quantity);
        public int WarehouseCount => Warehouses.Count;
    }
}
