using System.ComponentModel.DataAnnotations;

namespace PharmacyPOS.Application.Sales
{
    public class SaleDto
    {
        public int SaleID { get; set; }
        public DateTime Date { get; set; }
        public decimal TotalAmount { get; set; }
        public int UserID { get; set; }
        public int? CustomerID { get; set; }
        public int? WarehouseID { get; set; }
        public decimal Discount { get; set; }
        public string? CustomerName { get; set; }
        public string? Username { get; set; }
        public string? WarehouseName { get; set; }
        public List<SaleItemDto> SaleItems { get; set; } = new();
    }

    public class SaleItemDto
    {
        public int SaleItemID { get; set; }
        public int ProductID { get; set; }
        public int WarehouseID { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string WarehouseName { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal TotalPrice { get; set; }
    }
}