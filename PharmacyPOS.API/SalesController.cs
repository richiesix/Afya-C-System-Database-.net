using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Sales;
using PharmacyPOS.Infrastructure;

namespace PharmacyPOS.API
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class SalesController : ControllerBase
    {
        private readonly ISaleService _service;
        private readonly IDataRelationshipService _dataRelationshipService;

        public SalesController(ISaleService service, IDataRelationshipService dataRelationshipService)
        {
            _service = service;
            _dataRelationshipService = dataRelationshipService;
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateSaleDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                var sale = await _service.CreateAsync(dto);

                // Update inventory automatically when sale is created
                await _dataRelationshipService.UpdateInventoryOnSaleAsync(sale.SaleID);

                // Generate analytics for today
                await _dataRelationshipService.GenerateSalesAnalyticsAsync(DateTime.UtcNow.Date);

                // Check for low stock alerts after sale
                await _dataRelationshipService.CheckLowStockAlertsAsync();

                return CreatedAtAction(nameof(GetById), new { id = sale.SaleID }, sale);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("daily")]
        public async Task<IActionResult> GetDailySales([FromQuery] DateTime date)
        {
            var sales = await _service.GetDailySalesAsync(date);
            return Ok(sales);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var sale = await _service.GetByIdAsync(id);
            if (sale == null) return NotFound();
            return Ok(sale);
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] int? warehouseId = null)
        {
            var sales = await _service.GetAllAsync();

            // Filter by warehouse if specified
            if (warehouseId.HasValue)
            {
                sales = sales.Where(s => s.WarehouseID == warehouseId.Value);
            }

            return Ok(sales);
        }
    }
}