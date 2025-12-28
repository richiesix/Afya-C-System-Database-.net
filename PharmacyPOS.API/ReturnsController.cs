using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using PharmacyPOS.Infrastructure;
using PharmacyPOS.Domain;
using Microsoft.EntityFrameworkCore;
using System;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Linq;

namespace PharmacyPOS.API
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ReturnsController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IDataRelationshipService _dataRelationshipService;

        public ReturnsController(AppDbContext context, IDataRelationshipService dataRelationshipService)
        {
            _context = context;
            _dataRelationshipService = dataRelationshipService;
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] Return returnData)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                returnData.CreatedAt = DateTime.UtcNow;
                returnData.Status = "pending";
                
                await _context.Returns.AddAsync(returnData);
                await _context.SaveChangesAsync();

                return CreatedAtAction(nameof(GetById), new { id = returnData.ReturnID }, returnData);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPut("{id}/approve")]
        public async Task<IActionResult> ApproveReturn(int id)
        {
            try
            {
                var returnData = await _context.Returns
                    .Include(r => r.ReturnItems)
                    .FirstOrDefaultAsync(r => r.ReturnID == id);

                if (returnData == null) return NotFound();

                returnData.Status = "approved";
                returnData.ProcessedDate = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                // Update inventory when return is approved
                await _dataRelationshipService.UpdateInventoryOnReturnAsync(id);

                return Ok(new { message = "Return approved and inventory updated" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var returnData = await _context.Returns
                .Include(r => r.ReturnItems)
                .ThenInclude(ri => ri.Product)
                .FirstOrDefaultAsync(r => r.ReturnID == id);

            if (returnData == null) return NotFound();
            return Ok(returnData);
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var returns = await _context.Returns
                .Include(r => r.ReturnItems)
                .ThenInclude(ri => ri.Product)
                .ToListAsync();

            return Ok(returns);
        }

        [HttpGet("pending")]
        public async Task<IActionResult> GetPendingReturns()
        {
            var pendingReturns = await _context.Returns
                .Include(r => r.ReturnItems)
                .ThenInclude(ri => ri.Product)
                .Where(r => r.Status == "pending")
                .ToListAsync();

            return Ok(pendingReturns);
        }
    }
} 