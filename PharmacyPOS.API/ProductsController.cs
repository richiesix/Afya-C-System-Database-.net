using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Products;
using PharmacyPOS.Infrastructure;
using PharmacyPOS.Domain;

namespace PharmacyPOS.API
{
    [ApiController]
    [Route("api/[controller]")]
    // [Authorize] // Temporarily disabled for development
    public class ProductsController : ControllerBase
    {
        private readonly IProductService _service;
        private readonly IDataRelationshipService _dataRelationshipService;
        private readonly AppDbContext _context;

        public ProductsController(IProductService service, IDataRelationshipService dataRelationshipService, AppDbContext context)
        {
            _service = service;
            _dataRelationshipService = dataRelationshipService;
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] int? warehouseId = null)
        {
            try
            {
                // Get products with basic error handling
                var products = await _context.Products.ToListAsync();

                if (!products.Any())
                {
                    return Ok(new { success = true, data = new List<object>(), message = "No products found" });
                }

                var result = products.Select(p => new
                {
                    ProductID = p.ProductID,
                    Name = p.Name ?? "Unknown Product",
                    Description = p.Description ?? "",
                    BatchNo = p.BatchNo ?? "",
                    ExpiryDate = p.ExpiryDate,
                    Quantity = p.Quantity,
                    MinimumStockLevel = p.MinimumStockLevel,
                    UnitPrice = p.UnitPrice,
                    SalePrice = p.SalePrice,
                    Manufacturer = p.Manufacturer ?? "",
                    RequiresPrescription = p.RequiresPrescription,
                    IsActive = p.IsActive,
                    CreatedAt = p.CreatedAt,
                    UpdatedAt = p.UpdatedAt,
                    Warehouses = new List<object>() // Will be populated later
                }).ToList();

                // Filter by warehouse if specified
                if (warehouseId.HasValue)
                {
                    // Get warehouse-specific inventory
                    var warehouseItems = await _context.WarehouseItems
                        .Include(wi => wi.Warehouse)
                        .Where(wi => wi.WarehouseID == warehouseId.Value)
                        .ToListAsync();

                    var warehouseProductIds = warehouseItems.Select(wi => wi.ProductID).ToHashSet();
                    result = result.Where(p => warehouseProductIds.Contains(p.ProductID)).ToList();
                }

                return Ok(new { success = true, data = result });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Internal server error", details = ex.Message });
            }
        }

        [HttpGet("with-warehouses")]
        public async Task<IActionResult> GetAllWithWarehouses()
        {
            var products = await _context.Products
                .Include(p => p.WarehouseItems)
                .ThenInclude(wi => wi.Warehouse)
                .ToListAsync();

            var productDtos = products.Select(p => new ProductWithWarehousesDto
            {
                ProductID = p.ProductID,
                ProductName = p.Name,
                Warehouses = p.WarehouseItems.Select(wi => new WarehouseDto
                {
                    WarehouseID = wi.WarehouseID,
                    WarehouseName = wi.Warehouse?.Name ?? "Unknown Warehouse",
                    Quantity = wi.Quantity,
                    Location = wi.Location ?? "Default"
                }).ToList()
            });

            return Ok(new { success = true, data = productDtos });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var product = await _service.GetByIdAsync(id);
            if (product == null) return NotFound();
            return Ok(product);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateProductDto dto)
        {
            if (!ModelState.IsValid)
            {

                return BadRequest(ModelState);
            }

            try
            {


                var product = await _service.CreateAsync(dto);



                // Verify the product was actually saved
                var savedProduct = await _context.Products.FindAsync(product.ProductID);


                // Check warehouse assignment
                var warehouseItem = await _context.WarehouseItems
                    .FirstOrDefaultAsync(wi => wi.ProductID == product.ProductID && wi.WarehouseID == dto.WarehouseId);



                // Generate inventory analytics when new product is added
                await _dataRelationshipService.GenerateInventoryAnalyticsAsync(DateTime.UtcNow.Date);

                // Return product with warehouse information
                var productWithWarehouse = await _context.Products
                    .Include(p => p.WarehouseItems!)
                    .ThenInclude(wi => wi.Warehouse)
                    .FirstOrDefaultAsync(p => p.ProductID == product.ProductID);

                var result = new
                {
                    ProductID = productWithWarehouse!.ProductID,
                    Name = productWithWarehouse.Name ?? "Unknown Product",
                    Description = productWithWarehouse.Description ?? "",
                    BatchNo = productWithWarehouse.BatchNo ?? "",
                    ExpiryDate = productWithWarehouse.ExpiryDate,
                    Quantity = productWithWarehouse.Quantity,
                    MinimumStockLevel = productWithWarehouse.MinimumStockLevel,
                    UnitPrice = productWithWarehouse.UnitPrice,
                    SalePrice = productWithWarehouse.SalePrice,
                    Manufacturer = productWithWarehouse.Manufacturer ?? "",
                    RequiresPrescription = productWithWarehouse.RequiresPrescription,
                    IsActive = productWithWarehouse.IsActive,
                    CreatedAt = productWithWarehouse.CreatedAt,
                    UpdatedAt = productWithWarehouse.UpdatedAt,
                    Warehouses = productWithWarehouse.WarehouseItems?.Select(wi => new
                    {
                        WarehouseID = wi.WarehouseID,
                        WarehouseName = wi.Warehouse?.Name ?? "Unknown Warehouse",
                        Quantity = wi.Quantity,
                        Location = wi.Location ?? "Default"
                    }).Cast<object>().ToList() ?? new List<object>()
                };

                return CreatedAtAction(nameof(GetById), new { id = product.ProductID }, result);
            }
            catch (Exception ex)
            {

                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateProductDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                var product = await _service.UpdateAsync(id, dto);
                return Ok(product);
            }
            catch (Exception ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            try
            {
                await _service.DeleteAsync(id);
                return NoContent();
            }
            catch (Exception ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        [HttpGet("low-stock")]
        public async Task<IActionResult> GetLowStockProducts()
        {
            try
            {
                var products = await _service.GetAllAsync();
                var lowStockProducts = products.Where(p => p.Quantity <= 10).ToList();

                return Ok(new
                {
                    success = true,
                    data = lowStockProducts,
                    count = lowStockProducts.Count
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("out-of-stock")]
        public async Task<IActionResult> GetOutOfStockProducts()
        {
            try
            {
                var products = await _service.GetAllAsync();
                var outOfStockProducts = products.Where(p => p.Quantity == 0).ToList();

                return Ok(new
                {
                    success = true,
                    data = outOfStockProducts,
                    count = outOfStockProducts.Count
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("inventory-analytics")]
        public async Task<IActionResult> GetInventoryAnalytics()
        {
            try
            {
                var today = DateTime.UtcNow.Date;
                await _dataRelationshipService.GenerateInventoryAnalyticsAsync(today);

                var products = await _service.GetAllAsync();
                var analytics = new
                {
                    totalProducts = products.Count(),
                    totalQuantity = products.Sum(p => p.Quantity),
                    averageQuantity = products.Any() ? products.Average(p => p.Quantity) : 0,
                    lowStockCount = products.Count(p => p.Quantity <= 10),
                    outOfStockCount = products.Count(p => p.Quantity == 0),
                    highValueProducts = products.Count(p => p.UnitPrice > 100),
                    lowValueProducts = products.Count(p => p.UnitPrice <= 10)
                };

                return Ok(new { success = true, data = analytics });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("search")]
        public async Task<IActionResult> SearchProducts([FromQuery] int? warehouseId, [FromQuery] string? query = "")
        {
            try
            {
                // If no warehouse specified, return empty result with message
                if (!warehouseId.HasValue)
                {
                    return Ok(new
                    {
                        success = false,
                        message = "Please select a warehouse first",
                        data = new List<object>()
                    });
                }

                // Get warehouse items for the specified warehouse
                var warehouseItems = await _service.GetWarehouseProductsAsync(warehouseId.Value, query ?? "");

                return Ok(new
                {
                    success = true,
                    data = warehouseItems,
                    count = warehouseItems.Count()
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("{id}/warehouse-assignments")]
        public async Task<IActionResult> GetProductWarehouseAssignments(int id)
        {
            try
            {
                var warehouseItems = await _context.WarehouseItems
                    .Include(wi => wi.Warehouse)
                    .Include(wi => wi.Product)
                    .Where(wi => wi.ProductID == id)
                    .Select(wi => new
                    {
                        warehouseItemID = wi.WarehouseItemID,
                        warehouseID = wi.WarehouseID,
                        warehouseName = wi.Warehouse!.Name,
                        quantity = wi.Quantity,
                        location = wi.Location,
                        lastUpdated = wi.LastUpdated
                    })
                    .ToListAsync();

                return Ok(new
                {
                    success = true,
                    data = warehouseItems
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }



        [HttpGet("health")]
        public async Task<IActionResult> GetHealth()
        {
            try
            {
                // Test database connection
                var canConnect = await _context.Database.CanConnectAsync();

                var healthInfo = new
                {
                    Status = "Healthy",
                    DatabaseConnected = canConnect,
                    Timestamp = DateTime.UtcNow,
                    Message = canConnect ? "Database connection successful" : "Database connection failed"
                };

                return Ok(healthInfo);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    Status = "Unhealthy",
                    Error = ex.Message,
                    Timestamp = DateTime.UtcNow
                });
            }
        }

        [HttpPost("seed")]
        public async Task<IActionResult> SeedData()
        {
            try
            {


                // Check if warehouses exist
                var warehouseCount = await _context.Warehouses.CountAsync();


                if (warehouseCount == 0)
                {
                    // Add sample warehouses
                    var warehouses = new[]
                    {
                        new Warehouse { Name = "Main Warehouse", Location = "Building A", Address = "123 Main St", ContactPerson = "John Doe", Phone = "555-0001", Email = "main@warehouse.com", IsActive = true },
                        new Warehouse { Name = "Secondary Warehouse", Location = "Building B", Address = "456 Second St", ContactPerson = "Jane Smith", Phone = "555-0002", Email = "secondary@warehouse.com", IsActive = true }
                    };
                    await _context.Warehouses.AddRangeAsync(warehouses);
                    await _context.SaveChangesAsync();

                }

                // Check if products exist
                var productCount = await _context.Products.CountAsync();


                if (productCount == 0)
                {
                    // Add sample products
                    var products = new[]
                    {
                        new Product { Name = "Paracetamol 500mg", Description = "Pain reliever", BatchNo = "BATCH001", ExpiryDate = DateTime.Now.AddYears(2), Quantity = 100, UnitPrice = 0.50m, SalePrice = 1.00m, MinimumStockLevel = 10, IsActive = true },
                        new Product { Name = "Amoxicillin 250mg", Description = "Antibiotic", BatchNo = "BATCH002", ExpiryDate = DateTime.Now.AddYears(1), Quantity = 50, UnitPrice = 2.00m, SalePrice = 4.00m, MinimumStockLevel = 5, IsActive = true },
                        new Product { Name = "Ibuprofen 400mg", Description = "Anti-inflammatory", BatchNo = "BATCH003", ExpiryDate = DateTime.Now.AddYears(2), Quantity = 75, UnitPrice = 0.75m, SalePrice = 1.50m, MinimumStockLevel = 15, IsActive = true }
                    };
                    await _context.Products.AddRangeAsync(products);
                    await _context.SaveChangesAsync();


                    // Add warehouse assignments
                    var warehouses = await _context.Warehouses.ToListAsync();
                    var savedProducts = await _context.Products.ToListAsync();

                    if (warehouses.Any() && savedProducts.Any())
                    {
                        var warehouseItems = new List<WarehouseItem>();
                        foreach (var product in savedProducts)
                        {
                            var warehouse = warehouses.First(); // Assign to first warehouse
                            warehouseItems.Add(new WarehouseItem
                            {
                                WarehouseID = warehouse.WarehouseID,
                                ProductID = product.ProductID,
                                Quantity = product.Quantity,
                                Location = "Default",
                                LastUpdated = DateTime.UtcNow
                            });
                        }
                        await _context.WarehouseItems.AddRangeAsync(warehouseItems);
                        await _context.SaveChangesAsync();

                    }
                }

                var finalProductCount = await _context.Products.CountAsync();
                var finalWarehouseCount = await _context.Warehouses.CountAsync();
                var finalWarehouseItemCount = await _context.WarehouseItems.CountAsync();

                return Ok(new
                {
                    message = "Data seeding completed",
                    products = finalProductCount,
                    warehouses = finalWarehouseCount,
                    warehouseItems = finalWarehouseItemCount
                });
            }
            catch (Exception ex)
            {

                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpGet("test-warehouse-data")]
        public async Task<IActionResult> TestWarehouseData()
        {
            try
            {
                // Get a single product with warehouse data for testing
                var product = await _context.Products
                    .Include(p => p.WarehouseItems!)
                    .ThenInclude(wi => wi.Warehouse)
                    .FirstOrDefaultAsync();

                if (product == null)
                {
                    return Ok(new { success = true, message = "No products found" });
                }

                var result = new
                {
                    ProductID = product.ProductID,
                    Name = product.Name,
                    Warehouses = product.WarehouseItems != null ? product.WarehouseItems.Select(wi => new
                    {
                        WarehouseID = wi.WarehouseID,
                        WarehouseName = wi.Warehouse?.Name ?? "Unknown Warehouse",
                        Quantity = wi.Quantity,
                        Location = wi.Location ?? "Default"
                    }).Cast<object>().ToList() : new List<object>()
                };

                return Ok(new { success = true, data = result });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPost("fix-warehouse-assignments")]
        public async Task<IActionResult> FixWarehouseAssignments()
        {
            try
            {
                // Get all products and warehouses
                var products = await _context.Products.ToListAsync();
                var warehouses = await _context.Warehouses.ToListAsync();

                if (!warehouses.Any())
                {
                    return BadRequest(new { success = false, message = "No warehouses found. Please create warehouses first." });
                }

                if (!products.Any())
                {
                    return BadRequest(new { success = false, message = "No products found." });
                }

                var defaultWarehouse = warehouses.First();
                var warehouseItems = new List<WarehouseItem>();
                var updatedCount = 0;

                foreach (var product in products)
                {
                    // Check if product already has warehouse assignments
                    var existingAssignment = await _context.WarehouseItems
                        .FirstOrDefaultAsync(wi => wi.ProductID == product.ProductID);

                    if (existingAssignment == null)
                    {
                        // Create new warehouse assignment
                        var warehouseItem = new WarehouseItem
                        {
                            WarehouseID = defaultWarehouse.WarehouseID,
                            ProductID = product.ProductID,
                            Quantity = product.Quantity,
                            Location = "Default",
                            LastUpdated = DateTime.UtcNow
                        };

                        warehouseItems.Add(warehouseItem);
                        updatedCount++;
                    }
                }

                if (warehouseItems.Any())
                {
                    await _context.WarehouseItems.AddRangeAsync(warehouseItems);
                    await _context.SaveChangesAsync();
                }

                var totalProducts = products.Count;
                var totalWarehouseItems = await _context.WarehouseItems.CountAsync();

                return Ok(new
                {
                    success = true,
                    message = $"Fixed warehouse assignments. Added {updatedCount} assignments. Total products: {totalProducts}, Total warehouse items: {totalWarehouseItems}",
                    data = new
                    {
                        productsFixed = updatedCount,
                        totalProducts = totalProducts,
                        totalWarehouseItems = totalWarehouseItems,
                        defaultWarehouse = defaultWarehouse.Name
                    }
                });
            }
            catch (Exception ex)
            {

                return StatusCode(500, new { success = false, message = "Internal server error", details = ex.Message });
            }
        }

        /// <summary>
        /// Get a single product with its warehouse assignments using DTOs
        /// </summary>
        /// <param name="id">Product ID</param>
        /// <returns>Product with warehouse information</returns>
        [HttpGet("{id}/warehouses")]
        public async Task<IActionResult> GetProductWithWarehouses(int id)
        {
            try
            {
                var product = await _context.Products
                    .Include(p => p.WarehouseItems!)
                    .ThenInclude(wi => wi.Warehouse)
                    .FirstOrDefaultAsync(p => p.ProductID == id);

                if (product == null)
                {
                    return NotFound(new
                    {
                        success = false,
                        message = "Product not found."
                    });
                }

                var productDto = new ProductWithWarehousesDto
                {
                    ProductID = product.ProductID,
                    ProductName = product.Name ?? "Unknown Product",
                    Warehouses = product.WarehouseItems?.Select(wi => new WarehouseDto
                    {
                        WarehouseID = wi.WarehouseID,
                        WarehouseName = wi.Warehouse?.Name ?? "Unknown Warehouse",
                        Quantity = wi.Quantity,
                        Location = string.IsNullOrWhiteSpace(wi.Location) ? "Default" : wi.Location
                    }).ToList() ?? new List<WarehouseDto>()
                };

                return Ok(new
                {
                    success = true,
                    message = "Product fetched successfully.",
                    data = productDto
                });
            }
            catch (Exception ex)
            {

                return StatusCode(500, new
                {
                    success = false,
                    message = "Internal server error",
                    details = ex.Message
                });
            }
        }

        /// <summary>
        /// Get all products with their warehouse assignments using DTOs
        /// </summary>
        /// <returns>List of products with warehouse information</returns>
        [HttpGet("with-warehouses-dto")]
        public async Task<IActionResult> GetAllProductsWithWarehousesDto()
        {
            try
            {
                // Debug: Check what products exist
                var allProducts = await _context.Products.ToListAsync();
                var productsWithNames = allProducts.Where(p => !string.IsNullOrEmpty(p.Name)).ToList();

                var products = await _context.Products
                    .Include(p => p.WarehouseItems!)
                    .ThenInclude(wi => wi.Warehouse)
                    .Where(p => !string.IsNullOrEmpty(p.Name)) // Only filter by name, not warehouse assignments
                    .OrderBy(p => p.Name)
                    .ToListAsync();

                var productDtos = products.Select(product => new
                {
                    // Return all fields required by the frontend
                    id = product.ProductID,
                    name = product.Name,
                    description = product.Description,
                    category = product.Category,
                    barcode = product.BatchNo, // Map BatchNo to barcode for frontend compatibility
                    batchNo = product.BatchNo,
                    expiryDate = product.ExpiryDate.ToString("yyyy-MM-dd"),
                    quantity = product.Quantity,
                    unitPrice = product.UnitPrice,
                    price = product.SalePrice,
                    minimumStockLevel = product.MinimumStockLevel,
                    supplierId = product.SupplierID,
                    createdAt = product.CreatedAt.ToString("yyyy-MM-ddTHH:mm:ss"),
                    updatedAt = product.UpdatedAt?.ToString("yyyy-MM-ddTHH:mm:ss"),

                    // Aggregate warehouse data to handle duplicates
                    warehouses = product.WarehouseItems
                        .Where(wi => wi.Warehouse != null) // Ensure warehouse is not null
                        .GroupBy(wi => new { wi.WarehouseID, wi.Warehouse.Name, wi.Location })
                        .Select(g => new
                        {
                            id = g.Key.WarehouseID,
                            name = g.Key.Name,
                            quantity = g.Sum(wi => wi.Quantity), // Sum quantities for the same warehouse
                            location = g.Key.Location ?? "Default"
                        }).ToList()
                })
                .ToList(); // Remove the filter that excludes products without warehouses

                // Debug: Log what we're returning
                var debugInfo = new
                {
                    totalProductsInDb = allProducts.Count,
                    productsWithNames = productsWithNames.Count,
                    productsWithWarehouses = products.Count,
                    productDtosCount = productDtos.Count(),
                    sampleProduct = productDtos.FirstOrDefault()
                };

                return Ok(new
                {
                    success = true,
                    message = $"Fetched {productDtos.Count} products successfully.",
                    debug = debugInfo,
                    data = productDtos
                });
            }
            catch (Exception ex)
            {

                return StatusCode(500, new
                {
                    success = false,
                    message = "Internal server error",
                    details = ex.Message
                });
            }
        }

        /// <summary>
        /// Fix product quantities and warehouse assignments
        /// </summary>
        [HttpPost("fix-quantities")]
        public async Task<IActionResult> FixProductQuantities()
        {
            try
            {


                // Get all products and warehouses
                var products = await _context.Products.ToListAsync();
                var warehouses = await _context.Warehouses.ToListAsync();

                if (!warehouses.Any())
                {
                    return BadRequest(new { success = false, message = "No warehouses found. Please create warehouses first." });
                }

                if (!products.Any())
                {
                    return BadRequest(new { success = false, message = "No products found." });
                }

                var defaultWarehouse = warehouses.First();
                var warehouseItems = new List<WarehouseItem>();
                var updatedCount = 0;
                var quantityFixedCount = 0;

                foreach (var product in products)
                {
                    // Check if product already has warehouse assignments
                    var existingAssignment = await _context.WarehouseItems
                        .FirstOrDefaultAsync(wi => wi.ProductID == product.ProductID);

                    if (existingAssignment == null)
                    {
                        // Create new warehouse assignment
                        var warehouseItem = new WarehouseItem
                        {
                            WarehouseID = defaultWarehouse.WarehouseID,
                            ProductID = product.ProductID,
                            Quantity = product.Quantity, // Use the product's current quantity
                            Location = "Default",
                            LastUpdated = DateTime.UtcNow
                        };

                        warehouseItems.Add(warehouseItem);
                        updatedCount++;
                    }

                    // Recalculate product quantity from warehouse items
                    var totalQuantity = await _context.WarehouseItems
                        .Where(wi => wi.ProductID == product.ProductID)
                        .SumAsync(wi => wi.Quantity);

                    if (product.Quantity != totalQuantity)
                    {
                        product.Quantity = totalQuantity;
                        product.UpdatedAt = DateTime.UtcNow;
                        quantityFixedCount++;
                    }
                }

                if (warehouseItems.Any())
                {
                    await _context.WarehouseItems.AddRangeAsync(warehouseItems);
                }

                await _context.SaveChangesAsync();

                var totalProducts = products.Count;
                var totalWarehouseItems = await _context.WarehouseItems.CountAsync();

                return Ok(new
                {
                    success = true,
                    message = $"Fixed product quantities and warehouse assignments. Added {updatedCount} warehouse assignments, fixed {quantityFixedCount} product quantities. Total products: {totalProducts}, Total warehouse items: {totalWarehouseItems}",
                    data = new
                    {
                        warehouseAssignmentsAdded = updatedCount,
                        quantitiesFixed = quantityFixedCount,
                        totalProducts = totalProducts,
                        totalWarehouseItems = totalWarehouseItems,
                        defaultWarehouse = defaultWarehouse.Name
                    }
                });
            }
            catch (Exception ex)
            {

                return StatusCode(500, new { success = false, message = "Internal server error", details = ex.Message });
            }
        }
    }
}