using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Domain.Interfaces;
using PharmacyPOS.Domain;

namespace PharmacyPOS.Infrastructure
{
    public class SaleRepository : ISaleRepository
    {
        private readonly AppDbContext _context;
        public SaleRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Sale>> GetAllAsync()
        {
            return await _context.Sales
                .Include(s => s.SaleItems!)
                .ThenInclude(si => si.Product)
                .Include(s => s.User)
                .Include(s => s.Customer)
                .ToListAsync();
        }

        public async Task<Sale?> GetByIdAsync(int id)
        {
            return await _context.Sales
                .Include(s => s.SaleItems!)
                .ThenInclude(si => si.Product)
                .Include(s => s.User)
                .Include(s => s.Customer)
                .FirstOrDefaultAsync(s => s.SaleID == id);
        }

        public async Task<IEnumerable<Sale>> GetDailySalesAsync(DateTime date)
        {
            return await _context.Sales
                .Include(s => s.SaleItems!)
                .ThenInclude(si => si.Product)
                .Include(s => s.User)
                .Include(s => s.Customer)
                .Where(s => s.Date.Date == date.Date)
                .ToListAsync();
        }

        public async Task AddAsync(Sale sale)
        {
            await _context.Sales.AddAsync(sale);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> ExistsAsync(int id)
        {
            return await _context.Sales.AnyAsync(s => s.SaleID == id);
        }
    }
} 