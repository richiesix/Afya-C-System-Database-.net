using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Expenses;
using PharmacyPOS.Infrastructure;
using System.Security.Claims;

namespace PharmacyPOS.API
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ExpensesController : ControllerBase
    {
        private readonly IExpenseService _expenseService;
        private readonly IDataRelationshipService _dataRelationshipService;

        public ExpensesController(IExpenseService expenseService, IDataRelationshipService dataRelationshipService)
        {
            _expenseService = expenseService;
            _dataRelationshipService = dataRelationshipService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var expenses = await _expenseService.GetAllAsync();
                return Ok(new { success = true, data = expenses });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            try
            {
                var expense = await _expenseService.GetByIdAsync(id);
                if (expense == null)
                    return NotFound(new { success = false, message = "Expense not found" });

                return Ok(new { success = true, data = expense });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateExpenseDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { success = false, message = "Invalid data", errors = ModelState });

            try
            {
                var userId = GetCurrentUserId();
                var expense = await _expenseService.CreateAsync(dto, userId);
                
                // Generate financial analytics
                await _dataRelationshipService.GenerateFinancialAnalyticsAsync(DateTime.UtcNow.Date);
                
                return CreatedAtAction(nameof(GetById), new { id = expense.ExpenseID }, 
                    new { success = true, data = expense });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateExpenseDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { success = false, message = "Invalid data", errors = ModelState });

            try
            {
                var expense = await _expenseService.UpdateAsync(id, dto);
                return Ok(new { success = true, data = expense });
            }
            catch (ArgumentException ex)
            {
                return NotFound(new { success = false, message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            try
            {
                await _expenseService.DeleteAsync(id);
                return Ok(new { success = true, message = "Expense deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPut("{id}/approve")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> Approve(int id)
        {
            try
            {
                var userId = GetCurrentUserId();
                var expense = await _expenseService.ApproveAsync(id, userId);
                
                // Generate financial analytics
                await _dataRelationshipService.GenerateFinancialAnalyticsAsync(DateTime.UtcNow.Date);
                
                return Ok(new { success = true, data = expense, message = "Expense approved successfully" });
            }
            catch (ArgumentException ex)
            {
                return NotFound(new { success = false, message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPut("{id}/reject")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> Reject(int id)
        {
            try
            {
                var userId = GetCurrentUserId();
                var expense = await _expenseService.RejectAsync(id, userId);
                return Ok(new { success = true, data = expense, message = "Expense rejected successfully" });
            }
            catch (ArgumentException ex)
            {
                return NotFound(new { success = false, message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("date-range")]
        public async Task<IActionResult> GetByDateRange([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
        {
            try
            {
                var expenses = await _expenseService.GetByDateRangeAsync(startDate, endDate);
                return Ok(new { success = true, data = expenses });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("status/{status}")]
        public async Task<IActionResult> GetByStatus(string status)
        {
            try
            {
                var expenses = await _expenseService.GetByStatusAsync(status);
                return Ok(new { success = true, data = expenses });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("total")]
        public async Task<IActionResult> GetTotal([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
        {
            try
            {
                var total = await _expenseService.GetTotalExpensesAsync(startDate, endDate);
                return Ok(new { success = true, data = new { total } });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);
            if (userIdClaim == null || !int.TryParse(userIdClaim.Value, out int userId))
                throw new UnauthorizedAccessException("User not authenticated");
            return userId;
        }
    }
} 