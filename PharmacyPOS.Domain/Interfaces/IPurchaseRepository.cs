using PharmacyPOS.Domain;

namespace PharmacyPOS.Domain.Interfaces
{
    public interface IPurchaseRepository
    {
        Task<IEnumerable<Purchase>> GetAllAsync();
        Task<Purchase?> GetByIdAsync(int id);
        Task AddAsync(Purchase purchase);
        Task<bool> ExistsAsync(int id);
    }
} 