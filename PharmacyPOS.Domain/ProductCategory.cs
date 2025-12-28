using System;
using System.Collections.Generic;

namespace PharmacyPOS.Domain
{
    public class ProductCategory
    {
        public int CategoryID { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Color { get; set; } = "#3B82F6"; // Default blue color
        public int? ParentCategoryID { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        
        // Navigation properties
        public ProductCategory? ParentCategory { get; set; }
        public ICollection<ProductCategory>? SubCategories { get; set; }
        public ICollection<Product>? Products { get; set; }
        public ICollection<Analytics>? Analytics { get; set; }
    }
} 