using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Domain;
using PharmacyPOS.Infrastructure;
using PharmacyPOS.Application.Interfaces;

namespace PharmacyPOS.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class NotificationsController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IDataRelationshipService _dataRelationshipService;

        public NotificationsController(AppDbContext context, IDataRelationshipService dataRelationshipService)
        {
            _context = context;
            _dataRelationshipService = dataRelationshipService;
        }

        // GET: api/notifications
        [HttpGet]
        public async Task<ActionResult<IEnumerable<object>>> GetNotifications([FromQuery] int? userId = null, [FromQuery] string? type = null, [FromQuery] string? category = null, [FromQuery] bool? isRead = null)
        {
            var query = _context.Notifications.AsQueryable();

            if (userId.HasValue)
                query = query.Where(n => n.UserID == userId);

            if (!string.IsNullOrEmpty(type))
                query = query.Where(n => n.Type == type);

            if (!string.IsNullOrEmpty(category))
                query = query.Where(n => n.Category == category);

            if (isRead.HasValue)
                query = query.Where(n => n.IsRead == isRead.Value);

            var notifications = await query
                .Include(n => n.Product)
                .Include(n => n.Sale)
                .Include(n => n.Purchase)
                .Include(n => n.Return)
                .Include(n => n.Expense)
                .OrderByDescending(n => n.CreatedAt)
                .Take(100)
                .ToListAsync();

            var result = notifications.Select(n => new
            {
                n.NotificationID,
                n.Title,
                n.Message,
                n.Type,
                n.Category,
                n.UserID,
                n.ProductID,
                n.SaleID,
                n.PurchaseID,
                n.ReturnID,
                n.ExpenseID,
                n.IsRead,
                n.IsActive,
                n.CreatedAt,
                n.ReadAt,
                n.ExpiresAt,
                ProductName = n.Product?.Name,
                SaleNumber = n.Sale?.SaleID,
                PurchaseNumber = n.Purchase?.PurchaseID,
                ReturnNumber = n.Return?.ReturnNumber,
                ExpenseNumber = n.Expense?.ExpenseNumber
            });

            return Ok(result);
        }

        // GET: api/notifications/unread
        [HttpGet("unread")]
        public async Task<ActionResult<int>> GetUnreadCount([FromQuery] int? userId = null)
        {
            var query = _context.Notifications.Where(n => !n.IsRead && n.IsActive);

            if (userId.HasValue)
                query = query.Where(n => n.UserID == userId);

            var count = await query.CountAsync();
            return Ok(count);
        }

        // GET: api/notifications/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<object>> GetNotification(int id)
        {
            var notification = await _context.Notifications
                .Include(n => n.Product)
                .Include(n => n.Sale)
                .Include(n => n.Purchase)
                .Include(n => n.Return)
                .Include(n => n.Expense)
                .FirstOrDefaultAsync(n => n.NotificationID == id);

            if (notification == null)
                return NotFound();

            var result = new
            {
                notification.NotificationID,
                notification.Title,
                notification.Message,
                notification.Type,
                notification.Category,
                notification.UserID,
                notification.ProductID,
                notification.SaleID,
                notification.PurchaseID,
                notification.ReturnID,
                notification.ExpenseID,
                notification.IsRead,
                notification.IsActive,
                notification.CreatedAt,
                notification.ReadAt,
                notification.ExpiresAt,
                ProductName = notification.Product?.Name,
                SaleNumber = notification.Sale?.SaleID,
                PurchaseNumber = notification.Purchase?.PurchaseID,
                ReturnNumber = notification.Return?.ReturnNumber,
                ExpenseNumber = notification.Expense?.ExpenseNumber
            };

            return Ok(result);
        }

        // PUT: api/notifications/{id}/read
        [HttpPut("{id}/read")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            var notification = await _context.Notifications.FindAsync(id);
            if (notification == null)
                return NotFound();

            notification.IsRead = true;
            notification.ReadAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // PUT: api/notifications/read-all
        [HttpPut("read-all")]
        public async Task<IActionResult> MarkAllAsRead([FromQuery] int? userId = null)
        {
            var query = _context.Notifications.Where(n => !n.IsRead && n.IsActive);

            if (userId.HasValue)
                query = query.Where(n => n.UserID == userId);

            var notifications = await query.ToListAsync();

            foreach (var notification in notifications)
            {
                notification.IsRead = true;
                notification.ReadAt = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();
            return NoContent();
        }

        // DELETE: api/notifications/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteNotification(int id)
        {
            var notification = await _context.Notifications.FindAsync(id);
            if (notification == null)
                return NotFound();

            notification.IsActive = false;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // POST: api/notifications/generate
        [HttpPost("generate")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> GenerateNotifications()
        {
            await _dataRelationshipService.GenerateNotificationsAsync();
            return Ok(new { message = "Notifications generated successfully" });
        }

        // GET: api/notifications/alerts
        [HttpGet("alerts")]
        public async Task<ActionResult<object>> GetAlerts()
        {
            var lowStockCount = await _context.Products
                .Where(p => p.Quantity <= p.MinimumStockLevel && p.IsActive)
                .CountAsync();

            var expiringCount = await _context.Products
                .Where(p => p.ExpiryDate <= DateTime.UtcNow.AddDays(30) && p.IsActive)
                .CountAsync();

            var pendingReturns = await _context.Returns
                .Where(r => r.Status == "pending")
                .CountAsync();

            var pendingExpenses = await _context.Expenses
                .Where(e => e.Status == "pending")
                .CountAsync();

            var result = new
            {
                lowStockCount,
                expiringCount,
                pendingReturns,
                pendingExpenses,
                totalAlerts = lowStockCount + expiringCount + pendingReturns + pendingExpenses
            };

            return Ok(result);
        }

        // GET: api/notifications/dashboard
        [HttpGet("dashboard")]
        public async Task<ActionResult<object>> GetDashboardNotifications()
        {
            var recentNotifications = await _context.Notifications
                .Where(n => n.IsActive)
                .OrderByDescending(n => n.CreatedAt)
                .Take(10)
                .Select(n => new
                {
                    n.NotificationID,
                    n.Title,
                    n.Message,
                    n.Type,
                    n.Category,
                    n.CreatedAt,
                    n.IsRead
                })
                .ToListAsync();

            var alertSummary = await GetAlerts();

            var result = new
            {
                recentNotifications,
                alertSummary = alertSummary.Value
            };

            return Ok(result);
        }
    }
} 