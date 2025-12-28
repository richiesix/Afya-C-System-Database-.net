using PharmacyPOS.Application.Purchases;

namespace PharmacyPOS.Application.Interfaces
{
    public interface IPurchaseService
    {
        Task<IEnumerable<PurchaseDto>> GetAllAsync();
        Task<PurchaseDto?> GetByIdAsync(int id);
        Task<PurchaseDto> CreateAsync(CreatePurchaseDto dto);
    }
} 