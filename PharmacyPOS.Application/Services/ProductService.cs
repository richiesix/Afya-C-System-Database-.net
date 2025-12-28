using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Products;
using PharmacyPOS.Domain;
using PharmacyPOS.Domain.Interfaces;
using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Infrastructure;

namespace PharmacyPOS.Application.Services
{
    public class ProductService : IProductService
    {
        private readonly IProductRepository _repository;
        private readonly AppDbContext _context;

        public ProductService(IProductRepository repository, AppDbContext context)
        {
            _repository = repository;
            _context = context;
        }

        public async Task<IEnumerable<ProductDto>> GetAllAsync()
        {
            var products = await _repository.GetAllAsync();
            return products.Select(p => new ProductDto
            {
                ProductID = p.ProductID,
                Name = p.Name,
                BatchNo = p.BatchNo,
                ExpiryDate = p.ExpiryDate,
                Quantity = p.Quantity,
                UnitPrice = p.UnitPrice,
                SalePrice = p.SalePrice
            });
        }

        public async Task<ProductDto?> GetByIdAsync(int id)
        {
            var p = await _repository.GetByIdAsync(id);
            if (p == null) return null;
            return new ProductDto
            {
                ProductID = p.ProductID,
                Name = p.Name,
                BatchNo = p.BatchNo,
                ExpiryDate = p.ExpiryDate,
                Quantity = p.Quantity,
                UnitPrice = p.UnitPrice,
                SalePrice = p.SalePrice
            };
        }

        public async Task<ProductDto> CreateAsync(CreateProductDto dto)
        {
            try
            {
                // Validate required fields
                if (string.IsNullOrWhiteSpace(dto.Name))
                    throw new Exception("Product name is required");

                if (string.IsNullOrWhiteSpace(dto.BatchNo))
                    throw new Exception("Batch number is required");

                if (dto.Quantity < 0)
                    throw new Exception("Quantity cannot be negative");

                if (dto.UnitPrice <= 0)
                    throw new Exception("Unit price must be greater than zero");

                if (dto.SalePrice <= 0)
                    throw new Exception("Sale price must be greater than zero");

                if (dto.WarehouseId <= 0)
                    throw new Exception("Warehouse assignment is required");

                // Validate warehouse exists
                var warehouse = await _context.Warehouses.FindAsync(dto.WarehouseId);
                if (warehouse == null)
                    throw new Exception($"Warehouse with ID {dto.WarehouseId} not found");

                // Create product
                var product = new Product
                {
                    Name = dto.Name,
                    Description = dto.Description ?? string.Empty,
                    BatchNo = dto.BatchNo,
                    ExpiryDate = dto.ExpiryDate,
                    Quantity = dto.Quantity, // Set initial quantity
                    MinimumStockLevel = dto.MinimumStockLevel,
                    UnitPrice = dto.UnitPrice,
                    SalePrice = dto.SalePrice,
                    Manufacturer = dto.Manufacturer ?? string.Empty,
                    RequiresPrescription = dto.RequiresPrescription,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                // Use transaction to ensure data consistency
                using var transaction = await _context.Database.BeginTransactionAsync();
                try
                {
                    // Add product to database
                    _context.Products.Add(product);
                    await _context.SaveChangesAsync();

                    // Ensure the product ID is available after save
                    var savedProduct = await _context.Products.FindAsync(product.ProductID);
                    if (savedProduct == null)
                        throw new Exception("Failed to save product to database");

                    // Create warehouse inventory assignment
                    if (dto.WarehouseId > 0)
                    {
                        var warehouseItem = new WarehouseItem
                        {
                            WarehouseID = dto.WarehouseId,
                            ProductID = savedProduct.ProductID,
                            Quantity = dto.Quantity,
                            Location = "Default", // Can be updated later
                            LastUpdated = DateTime.UtcNow
                        };

                        _context.WarehouseItems.Add(warehouseItem);
                        await _context.SaveChangesAsync();

                        // Update product quantity to match warehouse quantity
                        savedProduct.Quantity = dto.Quantity;
                        await _context.SaveChangesAsync();
                    }

                    // Commit transaction
                    await transaction.CommitAsync();

                    return new ProductDto
                    {
                        ProductID = savedProduct.ProductID,
                        Name = savedProduct.Name,
                        Description = savedProduct.Description,
                        BatchNo = savedProduct.BatchNo,
                        ExpiryDate = savedProduct.ExpiryDate,
                        Quantity = savedProduct.Quantity,
                        UnitPrice = savedProduct.UnitPrice,
                        SalePrice = savedProduct.SalePrice,
                        MinimumStockLevel = savedProduct.MinimumStockLevel,
                        Manufacturer = savedProduct.Manufacturer,
                        RequiresPrescription = savedProduct.RequiresPrescription,
                        IsActive = savedProduct.IsActive,
                        CreatedAt = savedProduct.CreatedAt,
                        UpdatedAt = savedProduct.UpdatedAt
                    };
                }
                catch (Exception ex)
                {
                    // Rollback transaction on error
                    await transaction.RollbackAsync();
                    throw new Exception($"Failed to create product: {ex.Message}");
                }
            }
            catch (Exception ex)
            {
                throw new Exception($"Error creating product: {ex.Message}");
            }
        }

        public async Task<ProductDto> UpdateAsync(int id, UpdateProductDto dto)
        {
            var product = await _repository.GetByIdAsync(id);
            if (product == null) throw new Exception("Product not found");

            // Update product properties
            product.Name = dto.Name ?? product.Name;
            product.BatchNo = dto.BatchNo ?? product.BatchNo;
            product.ExpiryDate = dto.ExpiryDate ?? product.ExpiryDate;
            product.UnitPrice = dto.UnitPrice ?? product.UnitPrice;
            product.SalePrice = dto.SalePrice ?? product.SalePrice;
            product.MinimumStockLevel = dto.MinimumStockLevel ?? product.MinimumStockLevel;
            product.Description = dto.Description ?? product.Description;
            product.Manufacturer = dto.Manufacturer ?? product.Manufacturer;
            product.RequiresPrescription = dto.RequiresPrescription ?? product.RequiresPrescription;
            product.IsActive = dto.IsActive ?? product.IsActive;
            product.UpdatedAt = DateTime.UtcNow;

            // Handle warehouse assignments if provided
            if (dto.WarehouseAssignments != null)
            {
                await UpdateWarehouseAssignments(id, dto.WarehouseAssignments);
            }

            // Recalculate total quantity from warehouse items
            product.Quantity = await _context.WarehouseItems
                .Where(wi => wi.ProductID == id)
                .SumAsync(wi => wi.Quantity);

            await _repository.UpdateAsync(product);

            return new ProductDto
            {
                ProductID = product.ProductID,
                Name = product.Name,
                BatchNo = product.BatchNo,
                ExpiryDate = product.ExpiryDate,
                Quantity = product.Quantity,
                UnitPrice = product.UnitPrice,
                SalePrice = product.SalePrice
            };
        }

        private async Task UpdateWarehouseAssignments(int productId, List<WarehouseAssignmentDto> assignments)
        {
            foreach (var assignment in assignments)
            {
                if (assignment.IsDeleted && assignment.WarehouseItemID.HasValue)
                {
                    // Delete existing warehouse item
                    var existingItem = await _context.WarehouseItems.FindAsync(assignment.WarehouseItemID.Value);
                    if (existingItem != null)
                    {
                        _context.WarehouseItems.Remove(existingItem);
                    }
                }
                else if (!assignment.IsDeleted)
                {
                    if (assignment.WarehouseItemID.HasValue)
                    {
                        // Update existing warehouse item
                        var existingItem = await _context.WarehouseItems.FindAsync(assignment.WarehouseItemID.Value);
                        if (existingItem != null)
                        {
                            existingItem.Quantity = assignment.Quantity;
                            existingItem.Location = assignment.Location ?? existingItem.Location;
                            existingItem.LastUpdated = DateTime.UtcNow;
                        }
                    }
                    else
                    {
                        // Create new warehouse item
                        var newItem = new WarehouseItem
                        {
                            WarehouseID = assignment.WarehouseID,
                            ProductID = productId,
                            Quantity = assignment.Quantity,
                            Location = assignment.Location ?? "Default",
                            LastUpdated = DateTime.UtcNow
                        };
                        await _context.WarehouseItems.AddAsync(newItem);
                    }
                }
            }

            await _context.SaveChangesAsync();
        }

        public async Task DeleteAsync(int id)
        {
            var product = await _repository.GetByIdAsync(id);
            if (product == null) throw new Exception("Product not found");
            await _repository.DeleteAsync(product);
        }

        /// <summary>
        /// Recalculates product quantities based on warehouse assignments
        /// </summary>
        public async Task RecalculateProductQuantitiesAsync()
        {
            var products = await _context.Products.ToListAsync();

            foreach (var product in products)
            {
                var totalQuantity = await _context.WarehouseItems
                    .Where(wi => wi.ProductID == product.ProductID)
                    .SumAsync(wi => wi.Quantity);

                product.Quantity = totalQuantity;
                product.UpdatedAt = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();
        }

        /// <summary>
        /// Recalculates quantity for a specific product
        /// </summary>
        public async Task RecalculateProductQuantityAsync(int productId)
        {
            var product = await _context.Products.FindAsync(productId);
            if (product == null) throw new Exception("Product not found");

            var totalQuantity = await _context.WarehouseItems
                .Where(wi => wi.ProductID == productId)
                .SumAsync(wi => wi.Quantity);

            product.Quantity = totalQuantity;
            product.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        public async Task<IEnumerable<WarehouseProductDto>> GetWarehouseProductsAsync(int warehouseId, string query = "")
        {
            try
            {
                // First, check if warehouse exists
                var warehouse = await _context.Warehouses.FindAsync(warehouseId);
                if (warehouse == null)
                {
                    throw new Exception($"Warehouse with ID {warehouseId} not found");
                }

                // Get all warehouse items for this warehouse
                var warehouseItemsQuery = _context.WarehouseItems
                    .Include(wi => wi.Product)
                    .Include(wi => wi.Warehouse)
                    .Where(wi => wi.WarehouseID == warehouseId);

                // Apply search filter if query is provided
                if (!string.IsNullOrEmpty(query))
                {
                    var searchTerm = query.Trim().ToLower();
                    warehouseItemsQuery = warehouseItemsQuery.Where(wi =>
                        wi.Product!.Name.ToLower().Contains(searchTerm) ||
                        wi.Product!.BatchNo.ToLower().Contains(searchTerm) ||
                        wi.Product!.Description.ToLower().Contains(searchTerm)
                    );
                }

                var warehouseItems = await warehouseItemsQuery.ToListAsync();

                // Log search attempt for debugging
                Console.WriteLine($"Search attempt: Query='{query}', WarehouseId={warehouseId}, Found={warehouseItems.Count} items");

                var results = warehouseItems.Select(wi => new WarehouseProductDto
                {
                    ProductID = wi.ProductID,
                    ProductName = wi.Product!.Name,
                    BatchNumber = wi.Product.BatchNo,
                    Price = wi.Product.SalePrice,
                    UnitPrice = wi.Product.UnitPrice,
                    AvailableQty = wi.Quantity,
                    ExpiryDate = wi.Product.ExpiryDate,
                    WarehouseID = wi.WarehouseID,
                    WarehouseName = wi.Warehouse!.Name,
                    Location = wi.Location,
                    Category = "General", // Default category
                    IsLowStock = wi.Quantity <= 10,
                    DaysUntilExpiry = (int)(wi.Product.ExpiryDate - DateTime.UtcNow).TotalDays
                })
                .OrderBy(p => p.ProductName)
                .ToList();

                return results;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in GetWarehouseProductsAsync: {ex.Message}");
                throw;
            }
        }
    }
}