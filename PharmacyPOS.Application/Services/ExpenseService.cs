using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Expenses;
using PharmacyPOS.Domain;
using PharmacyPOS.Domain.Interfaces;

namespace PharmacyPOS.Application.Services
{
    public class ExpenseService : IExpenseService
    {
        private readonly IExpenseRepository _repository;

        public ExpenseService(IExpenseRepository repository)
        {
            _repository = repository;
        }

        public async Task<IEnumerable<ExpenseDto>> GetAllAsync()
        {
            var expenses = await _repository.GetAllAsync();
            return expenses.Select(MapToDto);
        }

        public async Task<ExpenseDto?> GetByIdAsync(int id)
        {
            var expense = await _repository.GetByIdAsync(id);
            return expense != null ? MapToDto(expense) : null;
        }

        public async Task<ExpenseDto> CreateAsync(CreateExpenseDto dto, int userId)
        {
            var expense = new Expense
            {
                Date = dto.Date,
                Description = dto.Description,
                Amount = dto.Amount,
                UserID = userId,
                PaymentMethod = dto.PaymentMethod,
                ReceiptNumber = dto.ReceiptNumber,
                Notes = dto.Notes
            };

            var createdExpense = await _repository.CreateAsync(expense);
            return MapToDto(createdExpense);
        }

        public async Task<ExpenseDto> UpdateAsync(int id, UpdateExpenseDto dto)
        {
            var expense = await _repository.GetByIdAsync(id);
            if (expense == null)
                throw new ArgumentException("Expense not found");

            expense.Date = dto.Date;
            expense.Description = dto.Description;
            expense.Amount = dto.Amount;
            expense.PaymentMethod = dto.PaymentMethod;
            expense.ReceiptNumber = dto.ReceiptNumber;
            expense.Notes = dto.Notes;

            var updatedExpense = await _repository.UpdateAsync(expense);
            return MapToDto(updatedExpense);
        }

        public async Task DeleteAsync(int id)
        {
            await _repository.DeleteAsync(id);
        }

        public async Task<ExpenseDto> ApproveAsync(int id, int approvedByUserId)
        {
            var expense = await _repository.GetByIdAsync(id);
            if (expense == null)
                throw new ArgumentException("Expense not found");

            expense.Status = "approved";
            expense.ApprovedBy = approvedByUserId;
            expense.ApprovedAt = DateTime.UtcNow;

            var updatedExpense = await _repository.UpdateAsync(expense);
            return MapToDto(updatedExpense);
        }

        public async Task<ExpenseDto> RejectAsync(int id, int rejectedByUserId)
        {
            var expense = await _repository.GetByIdAsync(id);
            if (expense == null)
                throw new ArgumentException("Expense not found");

            expense.Status = "rejected";
            expense.ApprovedBy = rejectedByUserId;
            expense.ApprovedAt = DateTime.UtcNow;

            var updatedExpense = await _repository.UpdateAsync(expense);
            return MapToDto(updatedExpense);
        }

        public async Task<IEnumerable<ExpenseDto>> GetByDateRangeAsync(DateTime startDate, DateTime endDate)
        {
            var expenses = await _repository.GetByDateRangeAsync(startDate, endDate);
            return expenses.Select(MapToDto);
        }

        public async Task<IEnumerable<ExpenseDto>> GetByStatusAsync(string status)
        {
            var expenses = await _repository.GetByStatusAsync(status);
            return expenses.Select(MapToDto);
        }

        public async Task<decimal> GetTotalExpensesAsync(DateTime startDate, DateTime endDate)
        {
            return await _repository.GetTotalAmountAsync(startDate, endDate);
        }

        private static ExpenseDto MapToDto(Expense expense)
        {
            return new ExpenseDto
            {
                ExpenseID = expense.ExpenseID,
                ExpenseNumber = expense.ExpenseNumber,
                Date = expense.Date,
                Description = expense.Description,
                Amount = expense.Amount,
                CategoryID = 0, // Default since no categories
                CategoryName = string.Empty,
                CategoryColor = string.Empty,
                UserID = expense.UserID,
                UserName = expense.User?.FullName ?? expense.User?.Username ?? string.Empty,
                PaymentMethod = expense.PaymentMethod,
                Status = expense.Status,
                ReceiptNumber = expense.ReceiptNumber,
                Notes = expense.Notes,
                CreatedAt = expense.CreatedAt,
                UpdatedAt = expense.UpdatedAt,
                ApprovedAt = expense.ApprovedAt,
                ApprovedBy = expense.ApprovedBy,
                ApprovedByName = expense.ApprovedByUser?.FullName ?? expense.ApprovedByUser?.Username ?? string.Empty
            };
        }
    }
} 