using PharmacyPOS.Application.Accounts;

namespace PharmacyPOS.Application.Interfaces
{
    public interface IAccountService
    {
        Task<IEnumerable<AccountDto>> GetAllAsync();
        Task<AccountDto?> GetByIdAsync(int id);
        Task<AccountDto> CreateAsync(CreateAccountDto dto);
        Task<AccountDto> UpdateAsync(int id, UpdateAccountDto dto);
        Task DeleteAsync(int id);
        Task<decimal> GetAccountBalanceAsync(int accountId);
        Task<IEnumerable<AccountDto>> GetByTypeAsync(string type);
        Task<IEnumerable<TransactionDto>> GetAccountTransactionsAsync(int accountId);
        Task<TransactionDto> CreateTransactionAsync(CreateTransactionDto dto, int userId);
        Task<IEnumerable<TransactionDto>> GetTransactionsByDateRangeAsync(DateTime startDate, DateTime endDate);
        Task<IEnumerable<TransactionDto>> GetTransactionsByReferenceAsync(string reference, string referenceType);
        Task<decimal> GetTotalBalanceAsync();
        Task<Dictionary<string, decimal>> GetBalancesByTypeAsync();
    }
} 