using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Infrastructure;
using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Products;
using PharmacyPOS.Domain;
using System;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Linq;

namespace PharmacyPOS.API
{
    [ApiController]
    [Route("api/[controller]")]
    // [Authorize] // Temporarily disabled for development
    public class WarehouseController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IDataRelationshipService _dataRelationshipService;

        public WarehouseController(AppDbContext context, IDataRelationshipService dataRelationshipService)
        {
            _context = context;
            _dataRelationshipService = dataRelationshipService;
        }

        [HttpPost("transfers")]
        public async Task<IActionResult> CreateTransfer([FromBody] InventoryTransfer transfer)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                transfer.CreatedAt = DateTime.UtcNow;
                transfer.Status = "pending";

                await _context.InventoryTransfers.AddAsync(transfer);
                await _context.SaveChangesAsync();

                return CreatedAtAction(nameof(GetTransferById), new { id = transfer.TransferID }, transfer);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("transfers/{id}/complete")]
        public async Task<IActionResult> CompleteTransfer(int id)
        {
            try
            {
                var transfer = await _context.InventoryTransfers
                    .Include(t => t.TransferItems)
                    .FirstOrDefaultAsync(t => t.TransferID == id);

                if (transfer == null) return NotFound();

                transfer.Status = "completed";
                transfer.CompletedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Update warehouse inventory when transfer is completed
                await _dataRelationshipService.UpdateInventoryOnTransferAsync(id);

                return Ok(new { message = "Transfer completed and inventory updated" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("transfers/{id}")]
        public async Task<IActionResult> GetTransferById(int id)
        {
            var transfer = await _context.InventoryTransfers
                .Include(t => t.TransferItems)
                .ThenInclude(ti => ti.Product)
                .FirstOrDefaultAsync(t => t.TransferID == id);

            if (transfer == null) return NotFound();
            return Ok(transfer);
        }

        [HttpGet("transfers")]
        public async Task<IActionResult> GetAllTransfers()
        {
            var transfers = await _context.InventoryTransfers
                .Include(t => t.TransferItems)
                .ThenInclude(ti => ti.Product)
                .ToListAsync();

            return Ok(transfers);
        }

        [HttpGet("items")]
        public async Task<IActionResult> GetWarehouseItems()
        {
            var warehouseItems = await _context.WarehouseItems
                .Include(wi => wi.Product)
                .Include(wi => wi.Warehouse)
                .ToListAsync();

            return Ok(warehouseItems);
        }

        [HttpGet("items/{warehouseId}")]
        public async Task<IActionResult> GetWarehouseItemsByWarehouse(int warehouseId)
        {
            try
            {
                var warehouseItems = await _context.WarehouseItems
                    .Include(wi => wi.Product)
                    .Include(wi => wi.Warehouse)
                    .Where(wi => wi.WarehouseID == warehouseId)
                    .ToListAsync();

                return Ok(warehouseItems);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("inventory/product/{productId}")]
        public async Task<IActionResult> GetWarehouseInventoryByProduct(int productId)
        {
            try
            {
                var warehouseItems = await _context.WarehouseItems
                    .Include(wi => wi.Product)
                    .Include(wi => wi.Warehouse)
                    .Where(wi => wi.ProductID == productId)
                    .ToListAsync();

                return Ok(new { success = true, data = warehouseItems });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPost("items")]
        public async Task<IActionResult> AddWarehouseItem([FromBody] WarehouseItem item)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                item.LastUpdated = DateTime.UtcNow;

                await _context.WarehouseItems.AddAsync(item);
                await _context.SaveChangesAsync();

                return CreatedAtAction(nameof(GetWarehouseItems), new { id = item.WarehouseItemID }, item);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("inventory")]
        public async Task<IActionResult> CreateWarehouseInventory([FromBody] WarehouseInventoryRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                var warehouseItem = new WarehouseItem
                {
                    WarehouseID = request.WarehouseId,
                    ProductID = request.ProductId,
                    Quantity = request.Quantity,
                    Location = request.Location ?? "Default",
                    LastUpdated = DateTime.UtcNow
                };

                await _context.WarehouseItems.AddAsync(warehouseItem);
                await _context.SaveChangesAsync();

                return CreatedAtAction(nameof(GetWarehouseItems), new { id = warehouseItem.WarehouseItemID }, warehouseItem);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("items/{id}")]
        public async Task<IActionResult> UpdateWarehouseItem(int id, [FromBody] WarehouseItem item)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            try
            {
                var existingItem = await _context.WarehouseItems.FindAsync(id);
                if (existingItem == null)
                    return NotFound(new { success = false, message = "Warehouse item not found" });

                existingItem.Quantity = item.Quantity;
                existingItem.Location = item.Location;
                existingItem.LastUpdated = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                return Ok(new { success = true, data = existingItem });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpDelete("items/{id}")]
        public async Task<IActionResult> DeleteWarehouseItem(int id)
        {
            try
            {
                var item = await _context.WarehouseItems.FindAsync(id);
                if (item == null)
                    return NotFound(new { success = false, message = "Warehouse item not found" });

                _context.WarehouseItems.Remove(item);
                await _context.SaveChangesAsync();

                return Ok(new { success = true, message = "Warehouse item deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("analytics")]
        public async Task<IActionResult> GetWarehouseAnalytics()
        {
            try
            {
                var today = DateTime.UtcNow.Date;
                await _dataRelationshipService.GenerateInventoryAnalyticsAsync(today);

                var warehouseItems = await _context.WarehouseItems
                    .Include(wi => wi.Product)
                    .Include(wi => wi.Warehouse)
                    .ToListAsync();

                var analytics = new
                {
                    totalWarehouseItems = warehouseItems.Count,
                    totalProducts = warehouseItems.Select(wi => wi.ProductID).Distinct().Count(),
                    totalWarehouses = warehouseItems.Select(wi => wi.WarehouseID).Distinct().Count(),
                    lowStockItems = warehouseItems.Where(wi => wi.Quantity <= 10).Count(),
                    outOfStockItems = warehouseItems.Where(wi => wi.Quantity == 0).Count(),
                    warehouseItems = warehouseItems
                };

                return Ok(new { success = true, data = analytics });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet]
        public async Task<IActionResult> GetAllWarehouses()
        {
            try
            {
                var warehouses = await _context.Warehouses
                    .OrderBy(w => w.Name)
                    .ToListAsync();

                return Ok(new { success = true, data = warehouses });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetWarehouseById(int id)
        {
            try
            {
                var warehouse = await _context.Warehouses
                    .Include(w => w.WarehouseItems!)
                    .ThenInclude(wi => wi.Product)
                    .FirstOrDefaultAsync(w => w.WarehouseID == id);

                if (warehouse == null)
                    return NotFound(new { success = false, message = "Warehouse not found" });

                return Ok(new { success = true, data = warehouse });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPost]
        public async Task<IActionResult> CreateWarehouse([FromBody] Warehouse warehouse)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            // Validate required fields
            if (string.IsNullOrWhiteSpace(warehouse.Name))
            {
                return BadRequest(new { success = false, message = "Warehouse name is required" });
            }

            try
            {
                warehouse.CreatedAt = DateTime.UtcNow;
                warehouse.IsActive = true;

                await _context.Warehouses.AddAsync(warehouse);
                await _context.SaveChangesAsync();

                return CreatedAtAction(nameof(GetWarehouseById), new { id = warehouse.WarehouseID },
                    new { success = true, data = warehouse });
            }
            catch (Exception ex)
            {
                return BadRequest(new { success = false, message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateWarehouse(int id, [FromBody] Warehouse warehouse)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            // Validate required fields
            if (string.IsNullOrWhiteSpace(warehouse.Name))
            {
                return BadRequest(new { success = false, message = "Warehouse name is required" });
            }

            try
            {
                var existingWarehouse = await _context.Warehouses.FindAsync(id);
                if (existingWarehouse == null)
                    return NotFound(new { success = false, message = "Warehouse not found" });

                existingWarehouse.Name = warehouse.Name;
                existingWarehouse.Location = warehouse.Location;
                existingWarehouse.Address = warehouse.Address;
                existingWarehouse.ContactPerson = warehouse.ContactPerson;
                existingWarehouse.Phone = warehouse.Phone;
                existingWarehouse.Email = warehouse.Email;
                existingWarehouse.IsActive = warehouse.IsActive;
                existingWarehouse.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                return Ok(new { success = true, data = existingWarehouse });
            }
            catch (Exception ex)
            {
                return BadRequest(new { success = false, message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteWarehouse(int id)
        {
            try
            {
                var warehouse = await _context.Warehouses.FindAsync(id);
                if (warehouse == null)
                    return NotFound(new { success = false, message = "Warehouse not found" });

                // Check if warehouse has items
                var hasItems = await _context.WarehouseItems.AnyAsync(wi => wi.WarehouseID == id);
                if (hasItems)
                    return BadRequest(new { success = false, message = "Cannot delete warehouse with existing inventory items" });

                _context.Warehouses.Remove(warehouse);
                await _context.SaveChangesAsync();

                return Ok(new { success = true, message = "Warehouse deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("stats")]
        public async Task<IActionResult> GetWarehouseStats()
        {
            try
            {
                // Total warehouses
                var totalWarehouses = await _context.Warehouses.CountAsync();

                // Active warehouses
                var activeWarehouses = await _context.Warehouses.CountAsync(w => w.IsActive);

                // Inventory value calculation
                var inventoryValue = await (from wi in _context.WarehouseItems
                                            join p in _context.Products on wi.ProductID equals p.ProductID
                                            select wi.Quantity * p.UnitPrice)
                                          .SumAsync();

                // Low stock items (less than 10 units)
                var lowStockItems = await _context.WarehouseItems
                    .Include(wi => wi.Product)
                    .Where(wi => wi.Quantity < 10)
                    .CountAsync();

                // Top products by warehouse
                var topProductsByWarehouse = await (from wi in _context.WarehouseItems
                                                    join w in _context.Warehouses on wi.WarehouseID equals w.WarehouseID
                                                    join p in _context.Products on wi.ProductID equals p.ProductID
                                                    group new { wi, w, p } by new { w.WarehouseID, w.Name } into g
                                                    select new
                                                    {
                                                        warehouseName = g.Key.Name,
                                                        topProducts = g.OrderByDescending(x => x.wi.Quantity)
                                                                     .Take(5)
                                                                     .Select(x => new
                                                                     {
                                                                         productName = x.p.Name,
                                                                         quantity = x.wi.Quantity
                                                                     }).ToList()
                                                    }).ToListAsync();

                // Warehouse status distribution
                var warehouseStatusDistribution = await _context.Warehouses
                    .GroupBy(w => w.IsActive ? "Active" : "Inactive")
                    .Select(g => new { status = g.Key, count = g.Count() })
                    .ToListAsync();

                // Warehouse utilization
                var warehouseUtilization = await (from w in _context.Warehouses
                                                  join wi in _context.WarehouseItems on w.WarehouseID equals wi.WarehouseID into warehouseItems
                                                  select new
                                                  {
                                                      warehouseName = w.Name,
                                                      totalItems = warehouseItems.Sum(wi => wi.Quantity),
                                                      // Assuming max capacity of 1000 items per warehouse (adjust as needed)
                                                      utilizationPercentage = warehouseItems.Any() ?
                                                          Math.Min(100, (warehouseItems.Sum(wi => wi.Quantity) * 100.0) / 1000) : 0,
                                                      totalCapacity = 1000,
                                                      usedCapacity = warehouseItems.Sum(wi => wi.Quantity)
                                                  }).ToListAsync();

                var stats = new
                {
                    totalWarehouses,
                    activeWarehouses,
                    totalInventoryValue = inventoryValue,
                    lowStockItems,
                    warehousesByStatus = warehouseStatusDistribution.ToDictionary(x => x.status, x => x.count),
                    topProductsByWarehouse,
                    warehouseUtilization
                };

                return Ok(new { success = true, data = stats });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("{warehouseId}/inventory")]
        public async Task<IActionResult> GetWarehouseInventoryFiltered(int warehouseId)
        {
            try
            {
                var warehouse = await _context.Warehouses.FindAsync(warehouseId);
                if (warehouse == null)
                    return NotFound(new { success = false, message = "Warehouse not found" });

                var inventory = await _context.WarehouseItems
                    .Include(wi => wi.Product)
                    .Include(wi => wi.Warehouse)
                    .Where(wi => wi.WarehouseID == warehouseId)
                    .Select(wi => new
                    {
                        id = wi.WarehouseItemID,
                        warehouseId = wi.WarehouseID,
                        warehouseName = wi.Warehouse!.Name,
                        productId = wi.ProductID,
                        productName = wi.Product!.Name,
                        quantityInStock = wi.Quantity,
                        expiryDate = wi.Product.ExpiryDate.ToString("yyyy-MM-dd"),
                        batchNumber = wi.Product.BatchNo,
                        category = "General", // Placeholder - adjust based on your Product model
                        unitPrice = wi.Product.UnitPrice,
                        totalValue = wi.Quantity * wi.Product.UnitPrice,
                        location = wi.Location,
                        lastUpdated = wi.LastUpdated
                    })
                    .OrderBy(x => x.productName)
                    .ToListAsync();

                var summary = new
                {
                    warehouseName = warehouse.Name,
                    totalItems = inventory.Count,
                    totalValue = inventory.Sum(x => x.totalValue),
                    lowStockCount = inventory.Count(x => x.quantityInStock < 10)
                };

                return Ok(new
                {
                    success = true,
                    data = new
                    {
                        warehouse = summary,
                        inventory = inventory
                    }
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("report")]
        public async Task<IActionResult> GenerateWarehouseReport()
        {
            try
            {
                // Total warehouses
                var totalWarehouses = await _context.Warehouses.CountAsync();

                // Active warehouses
                var activeWarehouses = await _context.Warehouses.CountAsync(w => w.IsActive);

                // Total inventory value
                var totalInventoryValue = await (from wi in _context.WarehouseItems
                                                 join p in _context.Products on wi.ProductID equals p.ProductID
                                                 select wi.Quantity * p.UnitPrice)
                                               .SumAsync();

                // Low stock items count
                var lowStockItems = await _context.WarehouseItems
                    .Where(wi => wi.Quantity < 10)
                    .CountAsync();

                // Warehouses by status
                var warehousesByStatus = await _context.Warehouses
                    .GroupBy(w => w.IsActive ? "active" : "inactive")
                    .ToDictionaryAsync(g => g.Key, g => g.Count());

                // Top products by warehouse
                var topProductsByWarehouse = await (from wi in _context.WarehouseItems
                                                    join w in _context.Warehouses on wi.WarehouseID equals w.WarehouseID
                                                    join p in _context.Products on wi.ProductID equals p.ProductID
                                                    group new { wi, w, p } by new { w.WarehouseID, w.Name } into g
                                                    select new
                                                    {
                                                        warehouseName = g.Key.Name,
                                                        productName = g.OrderByDescending(x => x.wi.Quantity).First().p.Name,
                                                        quantity = g.Max(x => x.wi.Quantity)
                                                    }).ToListAsync();

                // Warehouse utilization
                var warehouseUtilization = await (from w in _context.Warehouses
                                                  join wi in _context.WarehouseItems on w.WarehouseID equals wi.WarehouseID into warehouseItems
                                                  select new
                                                  {
                                                      warehouseName = w.Name,
                                                      utilizationPercentage = warehouseItems.Any() ?
                                                          Math.Min(100.0, (warehouseItems.Sum(wi => wi.Quantity) * 100.0) / 1000) : 0.0,
                                                      totalCapacity = 1000,
                                                      usedCapacity = warehouseItems.Sum(wi => wi.Quantity)
                                                  }).ToListAsync();

                var report = new
                {
                    totalWarehouses,
                    activeWarehouses,
                    totalInventoryValue,
                    lowStockItems,
                    warehousesByStatus,
                    topProductsByWarehouse,
                    warehouseUtilization
                };

                return Ok(new { success = true, data = report });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }
    }
}