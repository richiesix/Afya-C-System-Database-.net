using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Domain.Interfaces;
using PharmacyPOS.Domain;

namespace PharmacyPOS.Infrastructure
{
    public class ExpenseRepository : IExpenseRepository
    {
        private readonly AppDbContext _context;

        public ExpenseRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Expense>> GetAllAsync()
        {
            return await _context.Expenses
                .Include(e => e.User)
                .Include(e => e.ApprovedByUser)
                .OrderByDescending(e => e.Date)
                .ToListAsync();
        }

        public async Task<Expense?> GetByIdAsync(int id)
        {
            return await _context.Expenses
                .Include(e => e.User)
                .Include(e => e.ApprovedByUser)
                .FirstOrDefaultAsync(e => e.ExpenseID == id);
        }

        public async Task<Expense> CreateAsync(Expense expense)
        {
            expense.ExpenseNumber = await GenerateExpenseNumberAsync();
            expense.Status = "pending";
            expense.CreatedAt = DateTime.UtcNow;
            
            await _context.Expenses.AddAsync(expense);
            await _context.SaveChangesAsync();
            return expense;
        }

        public async Task<Expense> UpdateAsync(Expense expense)
        {
            expense.UpdatedAt = DateTime.UtcNow;
            _context.Expenses.Update(expense);
            await _context.SaveChangesAsync();
            return expense;
        }

        public async Task DeleteAsync(int id)
        {
            var expense = await GetByIdAsync(id);
            if (expense != null)
            {
                _context.Expenses.Remove(expense);
                await _context.SaveChangesAsync();
            }
        }

        public async Task<IEnumerable<Expense>> GetByDateRangeAsync(DateTime startDate, DateTime endDate)
        {
            return await _context.Expenses
                .Include(e => e.User)
                .Where(e => e.Date.Date >= startDate.Date && e.Date.Date <= endDate.Date)
                .OrderByDescending(e => e.Date)
                .ToListAsync();
        }

        public async Task<IEnumerable<Expense>> GetByStatusAsync(string status)
        {
            return await _context.Expenses
                .Include(e => e.User)
                .Where(e => e.Status == status)
                .OrderByDescending(e => e.Date)
                .ToListAsync();
        }

        public async Task<decimal> GetTotalAmountAsync(DateTime startDate, DateTime endDate)
        {
            return await _context.Expenses
                .Where(e => e.Date.Date >= startDate.Date && e.Date.Date <= endDate.Date && e.Status == "paid")
                .SumAsync(e => e.Amount);
        }

        private async Task<string> GenerateExpenseNumberAsync()
        {
            var lastExpense = await _context.Expenses
                .OrderByDescending(e => e.ExpenseID)
                .FirstOrDefaultAsync();

            var nextNumber = lastExpense != null ? lastExpense.ExpenseID + 1 : 1;
            return $"EXP-{DateTime.Now:yyyyMMdd}-{nextNumber:D4}";
        }
    }
} 