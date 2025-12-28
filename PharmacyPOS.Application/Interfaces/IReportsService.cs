using PharmacyPOS.Application.Reports;

namespace PharmacyPOS.Application.Interfaces
{
    public interface IReportsService
    {
        Task<SalesReportDto> GenerateSalesReportAsync(DateTime startDate, DateTime endDate);
        Task<InventoryReportDto> GenerateInventoryReportAsync();
        Task<byte[]> GenerateSalesReportPdfAsync(DateTime startDate, DateTime endDate);
        Task<byte[]> GenerateInventoryReportPdfAsync();
    }
} 