using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Domain;

namespace PharmacyPOS.Infrastructure
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<User> Users { get; set; }
        public DbSet<Product> Products { get; set; }
        public DbSet<Supplier> Suppliers { get; set; }
        public DbSet<Customer> Customers { get; set; }
        public DbSet<Purchase> Purchases { get; set; }
        public DbSet<PurchaseItem> PurchaseItems { get; set; }
        public DbSet<Sale> Sales { get; set; }
        public DbSet<SaleItem> SaleItems { get; set; }
        public DbSet<Return> Returns { get; set; }
        public DbSet<ReturnItem> ReturnItems { get; set; }
        public DbSet<Warehouse> Warehouses { get; set; }
        public DbSet<WarehouseItem> WarehouseItems { get; set; }
        public DbSet<InventoryTransfer> InventoryTransfers { get; set; }
        public DbSet<TransferItem> TransferItems { get; set; }
        public DbSet<Analytics> Analytics { get; set; }
        public DbSet<SalesAnalytics> SalesAnalytics { get; set; }
        public DbSet<InventoryAnalytics> InventoryAnalytics { get; set; }
        public DbSet<CustomerAnalytics> CustomerAnalytics { get; set; }
        public DbSet<FinancialAnalytics> FinancialAnalytics { get; set; }
        public DbSet<Expense> Expenses { get; set; }
        public DbSet<ExpenseCategory> ExpenseCategories { get; set; }
        public DbSet<Account> Accounts { get; set; }
        public DbSet<Transaction> Transactions { get; set; }
        public DbSet<AuditLog> AuditLogs { get; set; }
        public DbSet<ProductCategory> ProductCategories { get; set; }
        public DbSet<Notification> Notifications { get; set; }
        public DbSet<GlobalData> GlobalData { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure primary keys
            modelBuilder.Entity<InventoryTransfer>()
                .HasKey(it => it.TransferID);

            modelBuilder.Entity<TransferItem>()
                .HasKey(ti => ti.TransferItemID);

            modelBuilder.Entity<ProductCategory>()
                .HasKey(pc => pc.CategoryID);

            // Configure decimal precision for monetary values
            modelBuilder.Entity<Product>()
                .Property(p => p.UnitPrice)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Product>()
                .Property(p => p.SalePrice)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Purchase>()
                .Property(p => p.TotalAmount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<PurchaseItem>()
                .Property(pi => pi.UnitPrice)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Sale>()
                .Property(s => s.Discount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Sale>()
                .Property(s => s.TotalAmount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<SaleItem>()
                .Property(si => si.UnitPrice)
                .HasPrecision(18, 2);

            // Configure indexes for better performance
            modelBuilder.Entity<Product>()
                .HasIndex(p => p.Name);

            modelBuilder.Entity<Product>()
                .HasIndex(p => p.Category);

            modelBuilder.Entity<Product>()
                .HasIndex(p => p.ExpiryDate);

            modelBuilder.Entity<Product>()
                .HasIndex(p => p.IsActive);

            modelBuilder.Entity<Sale>()
                .HasIndex(s => s.Date);

            modelBuilder.Entity<Sale>()
                .HasIndex(s => s.CustomerID);

            modelBuilder.Entity<Sale>()
                .HasIndex(s => s.UserID);

            modelBuilder.Entity<Purchase>()
                .HasIndex(p => p.Date);

            modelBuilder.Entity<Purchase>()
                .HasIndex(p => p.SupplierID);

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Username)
                .IsUnique();

            modelBuilder.Entity<User>()
                .HasIndex(u => u.RefreshToken);

            modelBuilder.Entity<Customer>()
                .HasIndex(c => c.Phone);

            modelBuilder.Entity<Customer>()
                .HasIndex(c => c.Email);

            modelBuilder.Entity<Supplier>()
                .HasIndex(s => s.Name);

            modelBuilder.Entity<Supplier>()
                .HasIndex(s => s.Email);

            modelBuilder.Entity<Warehouse>()
                .HasIndex(w => w.Name);

            modelBuilder.Entity<Warehouse>()
                .HasIndex(w => w.IsActive);

            modelBuilder.Entity<WarehouseItem>()
                .HasIndex(wi => wi.WarehouseID);

            modelBuilder.Entity<WarehouseItem>()
                .HasIndex(wi => wi.ProductID);

            modelBuilder.Entity<WarehouseItem>()
                .HasIndex(wi => wi.LastUpdated);

            modelBuilder.Entity<Expense>()
                .HasIndex(e => e.Date);

            modelBuilder.Entity<Expense>()
                .HasIndex(e => e.CategoryID);

            modelBuilder.Entity<Expense>()
                .HasIndex(e => e.Status);

            modelBuilder.Entity<Transaction>()
                .HasIndex(t => t.Date);

            modelBuilder.Entity<Transaction>()
                .HasIndex(t => t.AccountID);

            modelBuilder.Entity<Transaction>()
                .HasIndex(t => t.Type);

            modelBuilder.Entity<Analytics>()
                .HasIndex(a => a.Date);

            modelBuilder.Entity<Analytics>()
                .HasIndex(a => a.MetricType);

            modelBuilder.Entity<SalesAnalytics>()
                .HasIndex(sa => sa.Date);

            modelBuilder.Entity<InventoryAnalytics>()
                .HasIndex(ia => ia.Date);

            modelBuilder.Entity<CustomerAnalytics>()
                .HasIndex(ca => ca.Date);

            modelBuilder.Entity<FinancialAnalytics>()
                .HasIndex(fa => fa.Date);

            modelBuilder.Entity<AuditLog>()
                .HasIndex(al => al.Timestamp);

            modelBuilder.Entity<AuditLog>()
                .HasIndex(al => al.UserID);

            modelBuilder.Entity<AuditLog>()
                .HasIndex(al => al.Action);

            modelBuilder.Entity<Notification>()
                .HasIndex(n => n.CreatedAt);

            modelBuilder.Entity<Notification>()
                .HasIndex(n => n.IsRead);

            modelBuilder.Entity<Notification>()
                .HasIndex(n => n.Type);

            // Return relationships
            modelBuilder.Entity<Return>()
                .HasOne(r => r.Customer)
                .WithMany(c => c.Returns)
                .HasForeignKey(r => r.CustomerID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<ReturnItem>()
                .HasOne(ri => ri.Return)
                .WithMany(r => r.ReturnItems)
                .HasForeignKey(ri => ri.ReturnID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ReturnItem>()
                .HasOne(ri => ri.Product)
                .WithMany(p => p.ReturnItems)
                .HasForeignKey(ri => ri.ProductID)
                .OnDelete(DeleteBehavior.Restrict);

            // Sale relationships
            modelBuilder.Entity<Sale>()
                .HasOne(s => s.Customer)
                .WithMany(c => c.Sales)
                .HasForeignKey(s => s.CustomerID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<SaleItem>()
                .HasOne(si => si.Sale)
                .WithMany(s => s.SaleItems)
                .HasForeignKey(si => si.SaleID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<SaleItem>()
                .HasOne(si => si.Product)
                .WithMany(p => p.SaleItems)
                .HasForeignKey(si => si.ProductID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<SaleItem>()
                .HasOne(si => si.Warehouse)
                .WithMany()
                .HasForeignKey(si => si.WarehouseID)
                .OnDelete(DeleteBehavior.Restrict);

            // Sale-Warehouse relationship
            modelBuilder.Entity<Sale>()
                .HasOne(s => s.Warehouse)
                .WithMany()
                .HasForeignKey(s => s.WarehouseID)
                .OnDelete(DeleteBehavior.Restrict);

            // Purchase relationships
            modelBuilder.Entity<Purchase>()
                .HasOne(p => p.Supplier)
                .WithMany(s => s.Purchases)
                .HasForeignKey(p => p.SupplierID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<PurchaseItem>()
                .HasOne(pi => pi.Purchase)
                .WithMany(p => p.PurchaseItems)
                .HasForeignKey(pi => pi.PurchaseID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PurchaseItem>()
                .HasOne(pi => pi.Product)
                .WithMany(p => p.PurchaseItems)
                .HasForeignKey(pi => pi.ProductID)
                .OnDelete(DeleteBehavior.Restrict);

            // Warehouse relationships
            modelBuilder.Entity<WarehouseItem>()
                .HasOne(wi => wi.Warehouse)
                .WithMany(w => w.WarehouseItems)
                .HasForeignKey(wi => wi.WarehouseID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<WarehouseItem>()
                .HasOne(wi => wi.Product)
                .WithMany(p => p.WarehouseItems)
                .HasForeignKey(wi => wi.ProductID)
                .OnDelete(DeleteBehavior.Cascade);

            // Inventory Transfer relationships
            modelBuilder.Entity<InventoryTransfer>()
                .HasOne(it => it.FromWarehouse)
                .WithMany(w => w.OutgoingTransfers)
                .HasForeignKey(it => it.FromWarehouseID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<InventoryTransfer>()
                .HasOne(it => it.ToWarehouse)
                .WithMany(w => w.IncomingTransfers)
                .HasForeignKey(it => it.ToWarehouseID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<InventoryTransfer>()
                .HasOne(it => it.User)
                .WithMany(u => u.InventoryTransfers)
                .HasForeignKey(it => it.UserID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<TransferItem>()
                .HasOne(ti => ti.Transfer)
                .WithMany(t => t.TransferItems)
                .HasForeignKey(ti => ti.TransferID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<TransferItem>()
                .HasOne(ti => ti.Product)
                .WithMany(p => p.TransferItems)
                .HasForeignKey(ti => ti.ProductID)
                .OnDelete(DeleteBehavior.Restrict);

            // Analytics relationships
            modelBuilder.Entity<SalesAnalytics>()
                .HasOne(sa => sa.TopSellingProduct)
                .WithMany(p => p.SalesAnalytics)
                .HasForeignKey(sa => sa.TopSellingProductID)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<InventoryAnalytics>()
                .HasOne(ia => ia.MostExpensiveProduct)
                .WithMany(p => p.InventoryAnalytics)
                .HasForeignKey(ia => ia.MostExpensiveProductID)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<CustomerAnalytics>()
                .HasOne(ca => ca.TopCustomer)
                .WithMany()
                .HasForeignKey(ca => ca.TopCustomerID)
                .OnDelete(DeleteBehavior.SetNull);

            // Expense relationships
            modelBuilder.Entity<Expense>()
                .HasOne(e => e.Category)
                .WithMany(ec => ec.Expenses)
                .HasForeignKey(e => e.CategoryID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Expense>()
                .HasOne(e => e.User)
                .WithMany(u => u.Expenses)
                .HasForeignKey(e => e.UserID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Expense>()
                .HasOne(e => e.ApprovedByUser)
                .WithMany(u => u.ApprovedExpenses)
                .HasForeignKey(e => e.ApprovedBy)
                .OnDelete(DeleteBehavior.Restrict);

            // Account and Transaction relationships
            modelBuilder.Entity<Transaction>()
                .HasOne(t => t.Account)
                .WithMany(a => a.Transactions)
                .HasForeignKey(t => t.AccountID)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Transaction>()
                .HasOne(t => t.User)
                .WithMany(u => u.Transactions)
                .HasForeignKey(t => t.UserID)
                .OnDelete(DeleteBehavior.Restrict);

            // Audit Log relationships
            modelBuilder.Entity<AuditLog>()
                .HasOne(al => al.User)
                .WithMany(u => u.AuditLogs)
                .HasForeignKey(al => al.UserID)
                .OnDelete(DeleteBehavior.Restrict);

            // Product relationships
            modelBuilder.Entity<Product>()
                .HasOne(p => p.Supplier)
                .WithMany()
                .HasForeignKey(p => p.SupplierID)
                .OnDelete(DeleteBehavior.SetNull);

            // Configure composite indexes for better query performance
            modelBuilder.Entity<Sale>()
                .HasIndex(s => new { s.Date, s.CustomerID });

            modelBuilder.Entity<Sale>()
                .HasIndex(s => new { s.Date, s.UserID });

            modelBuilder.Entity<Purchase>()
                .HasIndex(p => new { p.Date, p.SupplierID });

            modelBuilder.Entity<WarehouseItem>()
                .HasIndex(wi => new { wi.WarehouseID, wi.ProductID });

            modelBuilder.Entity<Transaction>()
                .HasIndex(t => new { t.Date, t.AccountID });

            modelBuilder.Entity<Analytics>()
                .HasIndex(a => new { a.Date, a.MetricType });

            // Configure unique constraints
            modelBuilder.Entity<Transaction>()
                .HasIndex(t => t.TransactionNumber)
                .IsUnique();

            modelBuilder.Entity<Return>()
                .HasIndex(r => r.ReturnNumber)
                .IsUnique();

            modelBuilder.Entity<Expense>()
                .HasIndex(e => e.ExpenseNumber)
                .IsUnique();

            // Configure default values
            modelBuilder.Entity<User>()
                .Property(u => u.CreatedAt)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<Product>()
                .Property(p => p.CreatedAt)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<Sale>()
                .Property(s => s.Date)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<Purchase>()
                .Property(p => p.Date)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<Return>()
                .Property(r => r.ReturnDate)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<Expense>()
                .Property(e => e.Date)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<Transaction>()
                .Property(t => t.Date)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<Analytics>()
                .Property(a => a.Date)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<AuditLog>()
                .Property(al => al.Timestamp)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<Notification>()
                .Property(n => n.CreatedAt)
                .HasDefaultValueSql("GETUTCDATE()");

            // Configure GlobalData entity
            modelBuilder.Entity<GlobalData>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Key).IsRequired().HasMaxLength(255);
                entity.Property(e => e.Value).IsRequired();
                entity.Property(e => e.ModifiedBy).HasMaxLength(100);
                entity.HasIndex(e => e.Key).IsUnique();
                entity.HasIndex(e => e.LastModified);
            });
        }
    }
}
