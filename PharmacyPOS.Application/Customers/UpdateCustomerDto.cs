using System.ComponentModel.DataAnnotations;

namespace PharmacyPOS.Application.Customers
{
    public class UpdateCustomerDto
    {
        [StringLength(100)]
        public string? Name { get; set; }
        
        [StringLength(20)]
        public string? Phone { get; set; }
        
        [EmailAddress]
        [StringLength(100)]
        public string? Email { get; set; }
        
        [StringLength(200)]
        public string? Address { get; set; }
        
        public DateTime? DateOfBirth { get; set; }
        
        [StringLength(10)]
        public string? Gender { get; set; }
        
        public bool? IsActive { get; set; }
    }
} 