namespace PharmacyPOS.Application.Purchases
{
    public class PurchaseDto
    {
        public int PurchaseID { get; set; }
        public DateTime Date { get; set; }
        public int SupplierID { get; set; }
        public decimal TotalAmount { get; set; }
        public string? SupplierName { get; set; }
        public List<PurchaseItemDto> PurchaseItems { get; set; } = new();
    }

    public class PurchaseItemDto
    {
        public int PurchaseItemID { get; set; }
        public int ProductID { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public DateTime ExpiryDate { get; set; }
        public decimal TotalPrice { get; set; }
    }
} 