using PharmacyPOS.Application.Sales;

namespace PharmacyPOS.Application.Interfaces
{
    public interface ISaleService
    {
        Task<IEnumerable<SaleDto>> GetAllAsync();
        Task<SaleDto?> GetByIdAsync(int id);
        Task<IEnumerable<SaleDto>> GetDailySalesAsync(DateTime date);
        Task<SaleDto> CreateAsync(CreateSaleDto dto);
    }
} 