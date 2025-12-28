using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Accounts;
using PharmacyPOS.Infrastructure;
using System.Security.Claims;

namespace PharmacyPOS.API
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class AccountsController : ControllerBase
    {
        private readonly IAccountService _accountService;
        private readonly IDataRelationshipService _dataRelationshipService;

        public AccountsController(IAccountService accountService, IDataRelationshipService dataRelationshipService)
        {
            _accountService = accountService;
            _dataRelationshipService = dataRelationshipService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            try
            {
                var accounts = await _accountService.GetAllAsync();
                return Ok(new { success = true, data = accounts });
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
                var account = await _accountService.GetByIdAsync(id);
                if (account == null)
                    return NotFound(new { success = false, message = "Account not found" });

                return Ok(new { success = true, data = account });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Create([FromBody] CreateAccountDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { success = false, message = "Invalid data", errors = ModelState });

            try
            {
                var account = await _accountService.CreateAsync(dto);
                
                // Generate financial analytics
                await _dataRelationshipService.GenerateFinancialAnalyticsAsync(DateTime.UtcNow.Date);
                
                return CreatedAtAction(nameof(GetById), new { id = account.AccountID }, 
                    new { success = true, data = account });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateAccountDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { success = false, message = "Invalid data", errors = ModelState });

            try
            {
                var account = await _accountService.UpdateAsync(id, dto);
                return Ok(new { success = true, data = account });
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
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            try
            {
                await _accountService.DeleteAsync(id);
                return Ok(new { success = true, message = "Account deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("{id}/balance")]
        public async Task<IActionResult> GetBalance(int id)
        {
            try
            {
                var balance = await _accountService.GetAccountBalanceAsync(id);
                return Ok(new { success = true, data = new { balance } });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("type/{type}")]
        public async Task<IActionResult> GetByType(string type)
        {
            try
            {
                var accounts = await _accountService.GetByTypeAsync(type);
                return Ok(new { success = true, data = accounts });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("{id}/transactions")]
        public async Task<IActionResult> GetAccountTransactions(int id)
        {
            try
            {
                var transactions = await _accountService.GetAccountTransactionsAsync(id);
                return Ok(new { success = true, data = transactions });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPost("transactions")]
        public async Task<IActionResult> CreateTransaction([FromBody] CreateTransactionDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(new { success = false, message = "Invalid data", errors = ModelState });

            try
            {
                var userId = GetCurrentUserId();
                var transaction = await _accountService.CreateTransactionAsync(dto, userId);
                
                // Generate financial analytics
                await _dataRelationshipService.GenerateFinancialAnalyticsAsync(DateTime.UtcNow.Date);
                
                return CreatedAtAction(nameof(GetAccountTransactions), new { id = transaction.AccountID }, 
                    new { success = true, data = transaction });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("transactions/date-range")]
        public async Task<IActionResult> GetTransactionsByDateRange([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
        {
            try
            {
                var transactions = await _accountService.GetTransactionsByDateRangeAsync(startDate, endDate);
                return Ok(new { success = true, data = transactions });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("transactions/reference")]
        public async Task<IActionResult> GetTransactionsByReference([FromQuery] string reference, [FromQuery] string referenceType)
        {
            try
            {
                var transactions = await _accountService.GetTransactionsByReferenceAsync(reference, referenceType);
                return Ok(new { success = true, data = transactions });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("total-balance")]
        public async Task<IActionResult> GetTotalBalance()
        {
            try
            {
                var totalBalance = await _accountService.GetTotalBalanceAsync();
                return Ok(new { success = true, data = new { totalBalance } });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("balances-by-type")]
        public async Task<IActionResult> GetBalancesByType()
        {
            try
            {
                var balances = await _accountService.GetBalancesByTypeAsync();
                return Ok(new { success = true, data = balances });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpGet("financial-summary")]
        public async Task<IActionResult> GetFinancialSummary()
        {
            try
            {
                var totalBalance = await _accountService.GetTotalBalanceAsync();
                var balancesByType = await _accountService.GetBalancesByTypeAsync();
                
                var summary = new
                {
                    totalBalance,
                    balancesByType,
                    accountCount = (await _accountService.GetAllAsync()).Count(),
                    lastUpdated = DateTime.UtcNow
                };
                
                return Ok(new { success = true, data = summary });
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