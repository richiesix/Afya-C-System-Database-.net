using System.ComponentModel.DataAnnotations;

namespace PharmacyPOS.Application.Purchases
{
    public class CreatePurchaseDto
    {
        [Required]
        public int SupplierID { get; set; }
        [Required]
        public List<CreatePurchaseItemDto> PurchaseItems { get; set; } = new();
    }

    public class CreatePurchaseItemDto
    {
        [Required]
        public int ProductID { get; set; }
        [Range(1, int.MaxValue)]
        public int Quantity { get; set; }
        [Range(0, double.MaxValue)]
        public decimal UnitPrice { get; set; }
        [Required]
        public DateTime ExpiryDate { get; set; }
    }
} 