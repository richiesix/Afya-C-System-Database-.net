using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Domain;
using PharmacyPOS.Infrastructure;

namespace PharmacyPOS.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ProductCategoriesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProductCategoriesController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/productcategories
        [HttpGet]
        public async Task<ActionResult<IEnumerable<object>>> GetProductCategories([FromQuery] bool? isActive = null, [FromQuery] int? parentCategoryId = null)
        {
            var query = _context.ProductCategories.AsQueryable();

            if (isActive.HasValue)
                query = query.Where(pc => pc.IsActive == isActive.Value);

            if (parentCategoryId.HasValue)
                query = query.Where(pc => pc.ParentCategoryID == parentCategoryId.Value);

            var categories = await query
                .Include(pc => pc.ParentCategory)
                .Include(pc => pc.SubCategories)
                .Include(pc => pc.Products)
                .OrderBy(pc => pc.Name)
                .ToListAsync();

            var result = categories.Select(pc => new
            {
                pc.CategoryID,
                pc.Name,
                pc.Description,
                pc.Color,
                pc.ParentCategoryID,
                pc.IsActive,
                pc.CreatedAt,
                pc.UpdatedAt,
                ParentCategoryName = pc.ParentCategory?.Name,
                SubCategoriesCount = pc.SubCategories?.Count ?? 0,
                ProductsCount = pc.Products?.Count ?? 0
            });

            return Ok(result);
        }

        // GET: api/productcategories/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<object>> GetProductCategory(int id)
        {
            var category = await _context.ProductCategories
                .Include(pc => pc.ParentCategory)
                .Include(pc => pc.SubCategories)
                .Include(pc => pc.Products)
                .FirstOrDefaultAsync(pc => pc.CategoryID == id);

            if (category == null)
                return NotFound();

            var result = new
            {
                category.CategoryID,
                category.Name,
                category.Description,
                category.Color,
                category.ParentCategoryID,
                category.IsActive,
                category.CreatedAt,
                category.UpdatedAt,
                ParentCategoryName = category.ParentCategory?.Name,
                SubCategories = category.SubCategories?.Select(sc => new
                {
                    sc.CategoryID,
                    sc.Name,
                    sc.Description,
                    sc.Color,
                    sc.IsActive
                }),
                Products = category.Products?.Select(p => new
                {
                    p.ProductID,
                    p.Name,
                    p.Quantity,
                    p.UnitPrice,
                    p.SalePrice,
                    p.IsActive
                })
            };

            return Ok(result);
        }

        // POST: api/productcategories
        [HttpPost]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<ActionResult<object>> CreateProductCategory([FromBody] CreateProductCategoryDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                return BadRequest("Category name is required");

            // Check if category name already exists
            var existingCategory = await _context.ProductCategories
                .FirstOrDefaultAsync(pc => pc.Name.ToLower() == dto.Name.ToLower());

            if (existingCategory != null)
                return BadRequest("Category name already exists");

            var category = new ProductCategory
            {
                Name = dto.Name.Trim(),
                Description = dto.Description?.Trim() ?? "",
                Color = dto.Color ?? "#3B82F6",
                ParentCategoryID = dto.ParentCategoryID,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            _context.ProductCategories.Add(category);
            await _context.SaveChangesAsync();

            var result = new
            {
                category.CategoryID,
                category.Name,
                category.Description,
                category.Color,
                category.ParentCategoryID,
                category.IsActive,
                category.CreatedAt
            };

            return CreatedAtAction(nameof(GetProductCategory), new { id = category.CategoryID }, result);
        }

        // PUT: api/productcategories/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> UpdateProductCategory(int id, [FromBody] UpdateProductCategoryDto dto)
        {
            var category = await _context.ProductCategories.FindAsync(id);
            if (category == null)
                return NotFound();

            if (!string.IsNullOrWhiteSpace(dto.Name))
            {
                // Check if new name already exists (excluding current category)
                var existingCategory = await _context.ProductCategories
                    .FirstOrDefaultAsync(pc => pc.Name.ToLower() == dto.Name.ToLower() && pc.CategoryID != id);

                if (existingCategory != null)
                    return BadRequest("Category name already exists");

                category.Name = dto.Name.Trim();
            }

            if (dto.Description != null)
                category.Description = dto.Description.Trim();

            if (!string.IsNullOrEmpty(dto.Color))
                category.Color = dto.Color;

            if (dto.ParentCategoryID.HasValue)
            {
                // Prevent circular references
                if (dto.ParentCategoryID.Value == id)
                    return BadRequest("Category cannot be its own parent");

                // Check if parent category exists
                var parentCategory = await _context.ProductCategories.FindAsync(dto.ParentCategoryID.Value);
                if (parentCategory == null)
                    return BadRequest("Parent category not found");

                category.ParentCategoryID = dto.ParentCategoryID.Value;
            }

            if (dto.IsActive.HasValue)
                category.IsActive = dto.IsActive.Value;

            category.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/productcategories/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteProductCategory(int id)
        {
            var category = await _context.ProductCategories
                .Include(pc => pc.SubCategories)
                .Include(pc => pc.Products)
                .FirstOrDefaultAsync(pc => pc.CategoryID == id);

            if (category == null)
                return NotFound();

            // Check if category has subcategories
            if (category.SubCategories != null && category.SubCategories.Any())
                return BadRequest("Cannot delete category with subcategories");

            // Check if category has products
            if (category.Products != null && category.Products.Any())
                return BadRequest("Cannot delete category with products");

            _context.ProductCategories.Remove(category);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // GET: api/productcategories/tree
        [HttpGet("tree")]
        public async Task<ActionResult<IEnumerable<object>>> GetCategoryTree()
        {
            var categories = await _context.ProductCategories
                .Where(pc => pc.IsActive)
                .Include(pc => pc.SubCategories!.Where(sc => sc.IsActive))
                .Include(pc => pc.Products!.Where(p => p.IsActive))
                .Where(pc => pc.ParentCategoryID == null) // Only root categories
                .OrderBy(pc => pc.Name)
                .ToListAsync();

            var result = categories.Select(pc => new
            {
                pc.CategoryID,
                pc.Name,
                pc.Description,
                pc.Color,
                pc.IsActive,
                ProductsCount = pc.Products?.Count ?? 0,
                SubCategories = pc.SubCategories?.Select(sc => new
                {
                    sc.CategoryID,
                    sc.Name,
                    sc.Description,
                    sc.Color,
                    sc.IsActive,
                    ProductsCount = sc.Products?.Count ?? 0
                }).OrderBy(sc => sc.Name)
            });

            return Ok(result);
        }

        // GET: api/productcategories/{id}/products
        [HttpGet("{id}/products")]
        public async Task<ActionResult<IEnumerable<object>>> GetCategoryProducts(int id, [FromQuery] bool? isActive = null)
        {
            var category = await _context.ProductCategories
                .Include(pc => pc.Products)
                .FirstOrDefaultAsync(pc => pc.CategoryID == id);

            if (category == null)
                return NotFound();

            var query = category.Products!.AsQueryable();

            if (isActive.HasValue)
                query = query.Where(p => p.IsActive == isActive.Value);

            var products = await query
                .OrderBy(p => p.Name)
                .ToListAsync();

            var result = products.Select(p => new
            {
                p.ProductID,
                p.Name,
                p.Description,
                p.Quantity,
                p.UnitPrice,
                p.SalePrice,
                p.ExpiryDate,
                p.IsActive
            });

            return Ok(result);
        }

        // GET: api/productcategories/statistics
        [HttpGet("statistics")]
        public async Task<ActionResult<object>> GetCategoryStatistics()
        {
            var categories = await _context.ProductCategories
                .Include(pc => pc.Products)
                .Where(pc => pc.IsActive)
                .ToListAsync();

            var statistics = categories.Select(pc => new
            {
                pc.CategoryID,
                pc.Name,
                pc.Color,
                TotalProducts = pc.Products?.Count ?? 0,
                ActiveProducts = pc.Products?.Count(p => p.IsActive) ?? 0,
                LowStockProducts = pc.Products?.Count(p => p.IsActive && p.Quantity <= p.MinimumStockLevel) ?? 0,
                TotalValue = pc.Products?.Where(p => p.IsActive).Sum(p => p.Quantity * p.UnitPrice) ?? 0
            }).OrderByDescending(s => s.TotalProducts);

            var summary = new
            {
                TotalCategories = categories.Count,
                TotalProducts = categories.Sum(c => c.Products?.Count ?? 0),
                TotalValue = categories.Sum(c => c.Products?.Where(p => p.IsActive).Sum(p => p.Quantity * p.UnitPrice) ?? 0),
                Categories = statistics
            };

            return Ok(summary);
        }
    }

    public class CreateProductCategoryDto
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? Color { get; set; }
        public int? ParentCategoryID { get; set; }
    }

    public class UpdateProductCategoryDto
    {
        public string? Name { get; set; }
        public string? Description { get; set; }
        public string? Color { get; set; }
        public int? ParentCategoryID { get; set; }
        public bool? IsActive { get; set; }
    }
} 