using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Purchases;
using PharmacyPOS.Infrastructure;

namespace PharmacyPOS.API
{
    [ApiController]
[Route("api/[controller]")]
[Authorize]
    public class PurchasesController : ControllerBase
    {
        private readonly IPurchaseService _service;
        private readonly IDataRelationshipService _dataRelationshipService;
        
        public PurchasesController(IPurchaseService service, IDataRelationshipService dataRelationshipService)
        {
            _service = service;
            _dataRelationshipService = dataRelationshipService;
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreatePurchaseDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                var purchase = await _service.CreateAsync(dto);
                
                // Update inventory automatically when purchase is created
                await _dataRelationshipService.UpdateInventoryOnPurchaseAsync(purchase.PurchaseID);
                
                // Generate analytics for today
                await _dataRelationshipService.GenerateInventoryAnalyticsAsync(DateTime.UtcNow.Date);
                
                // Check for expiry alerts after purchase
                await _dataRelationshipService.CheckExpiryAlertsAsync();
                
                return CreatedAtAction(nameof(GetById), new { id = purchase.PurchaseID }, purchase);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var purchases = await _service.GetAllAsync();
            return Ok(purchases);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var purchase = await _service.GetByIdAsync(id);
            if (purchase == null) return NotFound();
            return Ok(purchase);
        }
    }
} 