using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Accounts;
using PharmacyPOS.Domain;
using PharmacyPOS.Domain.Interfaces;

namespace PharmacyPOS.Application.Services
{
    public class AccountService : IAccountService
    {
        private readonly IAccountRepository _repository;

        public AccountService(IAccountRepository repository)
        {
            _repository = repository;
        }

        public async Task<IEnumerable<AccountDto>> GetAllAsync()
        {
            var accounts = await _repository.GetAllAsync();
            return accounts.Select(MapToDto);
        }

        public async Task<AccountDto?> GetByIdAsync(int id)
        {
            var account = await _repository.GetByIdAsync(id);
            return account != null ? MapToDto(account) : null;
        }

        public async Task<AccountDto> CreateAsync(CreateAccountDto dto)
        {
            var account = new Account
            {
                AccountNumber = dto.AccountNumber,
                Name = dto.Name,
                Type = dto.Type,
                Balance = dto.InitialBalance,
                Currency = dto.Currency,
                BankName = dto.BankName,
                BankAccountNumber = dto.BankAccountNumber,
                BankBranch = dto.BankBranch
            };

            var createdAccount = await _repository.CreateAsync(account);
            return MapToDto(createdAccount);
        }

        public async Task<AccountDto> UpdateAsync(int id, UpdateAccountDto dto)
        {
            var account = await _repository.GetByIdAsync(id);
            if (account == null)
                throw new ArgumentException("Account not found");

            account.Name = dto.Name;
            account.Type = dto.Type;
            account.BankName = dto.BankName;
            account.BankAccountNumber = dto.BankAccountNumber;
            account.BankBranch = dto.BankBranch;
            account.IsActive = dto.IsActive;

            var updatedAccount = await _repository.UpdateAsync(account);
            return MapToDto(updatedAccount);
        }

        public async Task DeleteAsync(int id)
        {
            await _repository.DeleteAsync(id);
        }

        public async Task<decimal> GetAccountBalanceAsync(int accountId)
        {
            return await _repository.GetBalanceAsync(accountId);
        }

        public async Task<IEnumerable<AccountDto>> GetByTypeAsync(string type)
        {
            var accounts = await _repository.GetByTypeAsync(type);
            return accounts.Select(MapToDto);
        }

        public async Task<IEnumerable<TransactionDto>> GetAccountTransactionsAsync(int accountId)
        {
            var transactions = await _repository.GetAccountTransactionsAsync(accountId);
            return transactions.Select(MapTransactionToDto);
        }

        public async Task<TransactionDto> CreateTransactionAsync(CreateTransactionDto dto, int userId)
        {
            var transaction = new Transaction
            {
                Date = dto.Date,
                AccountID = dto.AccountID,
                Type = dto.Type,
                Amount = dto.Amount,
                Description = dto.Description,
                Reference = dto.Reference,
                ReferenceType = dto.ReferenceType,
                UserID = userId
            };

            var createdTransaction = await _repository.CreateTransactionAsync(transaction);
            return MapTransactionToDto(createdTransaction);
        }

        public async Task<IEnumerable<TransactionDto>> GetTransactionsByDateRangeAsync(DateTime startDate, DateTime endDate)
        {
            var transactions = await _repository.GetTransactionsByDateRangeAsync(startDate, endDate);
            return transactions.Select(MapTransactionToDto);
        }

        public async Task<IEnumerable<TransactionDto>> GetTransactionsByReferenceAsync(string reference, string referenceType)
        {
            var transactions = await _repository.GetTransactionsByReferenceAsync(reference, referenceType);
            return transactions.Select(MapTransactionToDto);
        }

        public async Task<decimal> GetTotalBalanceAsync()
        {
            return await _repository.GetTotalBalanceAsync();
        }

        public async Task<Dictionary<string, decimal>> GetBalancesByTypeAsync()
        {
            return await _repository.GetBalancesByTypeAsync();
        }

        private static AccountDto MapToDto(Account account)
        {
            return new AccountDto
            {
                AccountID = account.AccountID,
                AccountNumber = account.AccountNumber,
                Name = account.Name,
                Type = account.Type,
                Balance = account.Balance,
                Currency = account.Currency,
                BankName = account.BankName,
                BankAccountNumber = account.BankAccountNumber,
                BankBranch = account.BankBranch,
                IsActive = account.IsActive,
                CreatedAt = account.CreatedAt,
                UpdatedAt = account.UpdatedAt
            };
        }

        private static TransactionDto MapTransactionToDto(Transaction transaction)
        {
            return new TransactionDto
            {
                TransactionID = transaction.TransactionID,
                TransactionNumber = transaction.TransactionNumber,
                Date = transaction.Date,
                AccountID = transaction.AccountID,
                AccountName = transaction.Account?.Name ?? string.Empty,
                Type = transaction.Type,
                Amount = transaction.Amount,
                Description = transaction.Description,
                Reference = transaction.Reference,
                ReferenceType = transaction.ReferenceType,
                UserID = transaction.UserID,
                UserName = transaction.User?.FullName ?? transaction.User?.Username ?? string.Empty,
                CreatedAt = transaction.CreatedAt
            };
        }
    }
} 