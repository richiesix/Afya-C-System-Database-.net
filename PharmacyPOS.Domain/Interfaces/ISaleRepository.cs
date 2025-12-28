using PharmacyPOS.Domain;

namespace PharmacyPOS.Domain.Interfaces
{
    public interface ISaleRepository
    {
        Task<IEnumerable<Sale>> GetAllAsync();
        Task<Sale?> GetByIdAsync(int id);
        Task<IEnumerable<Sale>> GetDailySalesAsync(DateTime date);
        Task AddAsync(Sale sale);
        Task<bool> ExistsAsync(int id);
    }
} 