using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Domain.Interfaces;
using PharmacyPOS.Domain;

namespace PharmacyPOS.Infrastructure
{
    public class AccountRepository : IAccountRepository
    {
        private readonly AppDbContext _context;

        public AccountRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Account>> GetAllAsync()
        {
            return await _context.Accounts
                .Where(a => a.IsActive)
                .OrderBy(a => a.Name)
                .ToListAsync();
        }

        public async Task<Account?> GetByIdAsync(int id)
        {
            return await _context.Accounts
                .FirstOrDefaultAsync(a => a.AccountID == id && a.IsActive);
        }

        public async Task<Account> CreateAsync(Account account)
        {
            account.CreatedAt = DateTime.UtcNow;
            await _context.Accounts.AddAsync(account);
            await _context.SaveChangesAsync();
            return account;
        }

        public async Task<Account> UpdateAsync(Account account)
        {
            account.UpdatedAt = DateTime.UtcNow;
            _context.Accounts.Update(account);
            await _context.SaveChangesAsync();
            return account;
        }

        public async Task DeleteAsync(int id)
        {
            var account = await GetByIdAsync(id);
            if (account != null)
            {
                account.IsActive = false;
                account.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }

        public async Task<decimal> GetBalanceAsync(int accountId)
        {
            var account = await GetByIdAsync(accountId);
            return account?.Balance ?? 0;
        }

        public async Task<IEnumerable<Account>> GetByTypeAsync(string type)
        {
            return await _context.Accounts
                .Where(a => a.Type == type && a.IsActive)
                .OrderBy(a => a.Name)
                .ToListAsync();
        }

        public async Task<IEnumerable<Transaction>> GetAccountTransactionsAsync(int accountId)
        {
            return await _context.Transactions
                .Include(t => t.Account)
                .Include(t => t.User)
                .Where(t => t.AccountID == accountId)
                .OrderByDescending(t => t.Date)
                .ToListAsync();
        }

        public async Task<Transaction> CreateTransactionAsync(Transaction transaction)
        {
            transaction.TransactionNumber = await GenerateTransactionNumberAsync();
            transaction.CreatedAt = DateTime.UtcNow;
            
            await _context.Transactions.AddAsync(transaction);
            
            // Update account balance
            var account = await GetByIdAsync(transaction.AccountID);
            if (account != null)
            {
                if (transaction.Type == "credit")
                    account.Balance += transaction.Amount;
                else if (transaction.Type == "debit")
                    account.Balance -= transaction.Amount;
                
                account.UpdatedAt = DateTime.UtcNow;
                _context.Accounts.Update(account);
            }
            
            await _context.SaveChangesAsync();
            return transaction;
        }

        public async Task<IEnumerable<Transaction>> GetTransactionsByDateRangeAsync(DateTime startDate, DateTime endDate)
        {
            return await _context.Transactions
                .Include(t => t.Account)
                .Include(t => t.User)
                .Where(t => t.Date.Date >= startDate.Date && t.Date.Date <= endDate.Date)
                .OrderByDescending(t => t.Date)
                .ToListAsync();
        }

        public async Task<IEnumerable<Transaction>> GetTransactionsByReferenceAsync(string reference, string referenceType)
        {
            return await _context.Transactions
                .Include(t => t.Account)
                .Include(t => t.User)
                .Where(t => t.Reference == reference && t.ReferenceType == referenceType)
                .OrderByDescending(t => t.Date)
                .ToListAsync();
        }

        public async Task<decimal> GetTotalBalanceAsync()
        {
            return await _context.Accounts
                .Where(a => a.IsActive)
                .SumAsync(a => a.Balance);
        }

        public async Task<Dictionary<string, decimal>> GetBalancesByTypeAsync()
        {
            return await _context.Accounts
                .Where(a => a.IsActive)
                .GroupBy(a => a.Type)
                .ToDictionaryAsync(g => g.Key, g => g.Sum(a => a.Balance));
        }

        private async Task<string> GenerateTransactionNumberAsync()
        {
            var lastTransaction = await _context.Transactions
                .OrderByDescending(t => t.TransactionID)
                .FirstOrDefaultAsync();

            var nextNumber = lastTransaction != null ? lastTransaction.TransactionID + 1 : 1;
            return $"TXN-{DateTime.Now:yyyyMMdd}-{nextNumber:D4}";
        }
    }
} 