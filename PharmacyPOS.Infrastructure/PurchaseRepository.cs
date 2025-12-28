using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Domain.Interfaces;
using PharmacyPOS.Domain;

namespace PharmacyPOS.Infrastructure
{
    public class PurchaseRepository : IPurchaseRepository
    {
        private readonly AppDbContext _context;
        public PurchaseRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Purchase>> GetAllAsync()
        {
            return await _context.Purchases
                .Include(p => p.PurchaseItems!)
                .ThenInclude(pi => pi.Product)
                .Include(p => p.Supplier)
                .ToListAsync();
        }

        public async Task<Purchase?> GetByIdAsync(int id)
        {
            return await _context.Purchases
                .Include(p => p.PurchaseItems!)
                .ThenInclude(pi => pi.Product)
                .Include(p => p.Supplier)
                .FirstOrDefaultAsync(p => p.PurchaseID == id);
        }

        public async Task AddAsync(Purchase purchase)
        {
            await _context.Purchases.AddAsync(purchase);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> ExistsAsync(int id)
        {
            return await _context.Purchases.AnyAsync(p => p.PurchaseID == id);
        }
    }
} 