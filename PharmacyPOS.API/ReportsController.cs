using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Reports;
using PharmacyPOS.Infrastructure;

namespace PharmacyPOS.API
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ReportsController : ControllerBase
    {
        private readonly IReportsService _reportsService;
        private readonly IDataRelationshipService _dataRelationshipService;
        
        public ReportsController(IReportsService reportsService, IDataRelationshipService dataRelationshipService)
        {
            _reportsService = reportsService;
            _dataRelationshipService = dataRelationshipService;
        }

        [HttpGet("sales")]
        public async Task<IActionResult> GetSalesReport([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
        {
            try
            {
                // Generate real-time analytics for the date range
                await _dataRelationshipService.GenerateSalesAnalyticsAsync(startDate);
                await _dataRelationshipService.GenerateFinancialAnalyticsAsync(startDate);
                
                var report = await _reportsService.GenerateSalesReportAsync(startDate, endDate);
                return Ok(report);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("inventory")]
        public async Task<IActionResult> GetInventoryReport()
        {
            try
            {
                // Generate real-time inventory analytics
                await _dataRelationshipService.GenerateInventoryAnalyticsAsync(DateTime.UtcNow.Date);
                
                var report = await _reportsService.GenerateInventoryReportAsync();
                return Ok(report);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("sales/pdf")]
        public async Task<IActionResult> GetSalesReportPdf([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
        {
            try
            {
                var pdfBytes = await _reportsService.GenerateSalesReportPdfAsync(startDate, endDate);
                return File(pdfBytes, "application/pdf", $"SalesReport_{startDate:yyyyMMdd}_{endDate:yyyyMMdd}.pdf");
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("inventory/pdf")]
        public async Task<IActionResult> GetInventoryReportPdf()
        {
            try
            {
                var pdfBytes = await _reportsService.GenerateInventoryReportPdfAsync();
                return File(pdfBytes, "application/pdf", $"InventoryReport_{DateTime.Now:yyyyMMdd}.pdf");
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("comprehensive")]
        public async Task<IActionResult> GetComprehensiveReport([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
        {
            try
            {
                // Generate all analytics for the date range
                await _dataRelationshipService.GenerateSalesAnalyticsAsync(startDate);
                await _dataRelationshipService.GenerateInventoryAnalyticsAsync(startDate);
                await _dataRelationshipService.GenerateCustomerAnalyticsAsync(startDate);
                await _dataRelationshipService.GenerateFinancialAnalyticsAsync(startDate);
                
                var comprehensiveAnalytics = await _dataRelationshipService.GetComprehensiveAnalyticsAsync(startDate, endDate);
                var crossEntityInsights = await _dataRelationshipService.GetCrossEntityInsightsAsync();
                
                var report = new
                {
                    dateRange = new { startDate, endDate },
                    analytics = comprehensiveAnalytics,
                    insights = crossEntityInsights,
                    generatedAt = DateTime.UtcNow
                };
                
                return Ok(new { success = true, data = report });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("real-time")]
        public async Task<IActionResult> GetRealTimeReport()
        {
            try
            {
                // Update all analytics for today
                await _dataRelationshipService.UpdateAllAnalyticsAsync();
                
                var today = DateTime.UtcNow.Date;
                var comprehensiveAnalytics = await _dataRelationshipService.GetComprehensiveAnalyticsAsync(today, today);
                var insights = await _dataRelationshipService.GetCrossEntityInsightsAsync();
                
                var report = new
                {
                    date = today,
                    analytics = comprehensiveAnalytics,
                    insights = insights,
                    generatedAt = DateTime.UtcNow
                };
                
                return Ok(new { success = true, data = report });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
} 