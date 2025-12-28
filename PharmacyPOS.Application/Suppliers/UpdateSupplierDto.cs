using System.ComponentModel.DataAnnotations;

namespace PharmacyPOS.Application.Suppliers
{
    public class UpdateSupplierDto
    {
        [StringLength(100)]
        public string? Name { get; set; }
        
        [StringLength(100)]
        public string? ContactPerson { get; set; }
        
        [StringLength(20)]
        public string? Phone { get; set; }
        
        [EmailAddress]
        [StringLength(100)]
        public string? Email { get; set; }
        
        [StringLength(200)]
        public string? Address { get; set; }
        
        [StringLength(50)]
        public string? TaxNumber { get; set; }
        
        public bool? IsActive { get; set; }
    }
} 