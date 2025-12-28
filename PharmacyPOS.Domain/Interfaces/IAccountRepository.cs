using PharmacyPOS.Domain;

namespace PharmacyPOS.Domain.Interfaces
{
    public interface IAccountRepository
    {
        Task<IEnumerable<Account>> GetAllAsync();
        Task<Account?> GetByIdAsync(int id);
        Task<Account> CreateAsync(Account account);
        Task<Account> UpdateAsync(Account account);
        Task DeleteAsync(int id);
        Task<decimal> GetBalanceAsync(int accountId);
        Task<IEnumerable<Account>> GetByTypeAsync(string type);
        Task<IEnumerable<Transaction>> GetAccountTransactionsAsync(int accountId);
        Task<Transaction> CreateTransactionAsync(Transaction transaction);
        Task<IEnumerable<Transaction>> GetTransactionsByDateRangeAsync(DateTime startDate, DateTime endDate);
        Task<IEnumerable<Transaction>> GetTransactionsByReferenceAsync(string reference, string referenceType);
        Task<decimal> GetTotalBalanceAsync();
        Task<Dictionary<string, decimal>> GetBalancesByTypeAsync();
    }
} 