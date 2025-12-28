using PharmacyPOS.Application.Expenses;

namespace PharmacyPOS.Application.Interfaces
{
    public interface IExpenseService
    {
        Task<IEnumerable<ExpenseDto>> GetAllAsync();
        Task<ExpenseDto?> GetByIdAsync(int id);
        Task<ExpenseDto> CreateAsync(CreateExpenseDto dto, int userId);
        Task<ExpenseDto> UpdateAsync(int id, UpdateExpenseDto dto);
        Task DeleteAsync(int id);
        Task<ExpenseDto> ApproveAsync(int id, int approvedByUserId);
        Task<ExpenseDto> RejectAsync(int id, int rejectedByUserId);
        Task<IEnumerable<ExpenseDto>> GetByDateRangeAsync(DateTime startDate, DateTime endDate);
        Task<IEnumerable<ExpenseDto>> GetByStatusAsync(string status);
        Task<decimal> GetTotalExpensesAsync(DateTime startDate, DateTime endDate);
    }
} 