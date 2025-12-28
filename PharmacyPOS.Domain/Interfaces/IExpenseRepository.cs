using PharmacyPOS.Domain;

namespace PharmacyPOS.Domain.Interfaces
{
    public interface IExpenseRepository
    {
        Task<IEnumerable<Expense>> GetAllAsync();
        Task<Expense?> GetByIdAsync(int id);
        Task<Expense> CreateAsync(Expense expense);
        Task<Expense> UpdateAsync(Expense expense);
        Task DeleteAsync(int id);
        Task<IEnumerable<Expense>> GetByDateRangeAsync(DateTime startDate, DateTime endDate);
        Task<IEnumerable<Expense>> GetByStatusAsync(string status);
        Task<decimal> GetTotalAmountAsync(DateTime startDate, DateTime endDate);
    }
} 