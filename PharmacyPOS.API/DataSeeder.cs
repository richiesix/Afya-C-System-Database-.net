using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Domain;
using PharmacyPOS.Infrastructure;
using BCrypt.Net;

namespace PharmacyPOS.API
{
    public static class DataSeeder
    {
        public static async Task SeedDataAsync(IServiceProvider serviceProvider)
        {
            try
            {
                using var scope = serviceProvider.CreateScope();
                var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                // Ensure database is created
                await context.Database.EnsureCreatedAsync();

                // Seed Users
                if (!context.Users.Any())
                {
                    var users = new[]
                    {
                        new User { Username = "admin", PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123"), Role = "Admin", Email = "admin@pharmacy.com", FullName = "System Administrator" },
                        new User { Username = "pharmacist", PasswordHash = BCrypt.Net.BCrypt.HashPassword("pharma123"), Role = "Pharmacist", Email = "pharmacist@pharmacy.com", FullName = "Head Pharmacist" },
                        new User { Username = "cashier", PasswordHash = BCrypt.Net.BCrypt.HashPassword("cashier123"), Role = "Cashier", Email = "cashier@pharmacy.com", FullName = "Sales Cashier" }
                    };
                    context.Users.AddRange(users);
                    await context.SaveChangesAsync();
                }

                // Seed Warehouses
                if (!context.Warehouses.Any())
                {
                    var warehouses = new[]
                    {
                        new Warehouse { Name = "MWANZA_SELLY", Location = "Mwanza - Selly", Address = "Selly Street, Mwanza", ContactPerson = "John Doe", Phone = "+255123456789", Email = "mwanza@pharmacy.com", IsActive = true },
                        new Warehouse { Name = "DAR_KARIAKOO", Location = "Dar es Salaam - Kariakoo", Address = "Kariakoo Market, Dar es Salaam", ContactPerson = "Jane Smith", Phone = "+255987654321", Email = "dar@pharmacy.com", IsActive = true },
                        new Warehouse { Name = "ARUSHA_CENTRAL", Location = "Arusha - Central", Address = "Central Road, Arusha", ContactPerson = "Peter Johnson", Phone = "+255456789123", Email = "arusha@pharmacy.com", IsActive = true }
                    };
                    context.Warehouses.AddRange(warehouses);
                    await context.SaveChangesAsync();
                }

                // Seed Products
                if (!context.Products.Any())
                {
                    var products = new[]
                    {
                        new Product { Name = "Malafin", Description = "Anti-malarial medication", BatchNo = "MLF001", ExpiryDate = DateTime.Now.AddMonths(12), Quantity = 100, UnitPrice = 5000, SalePrice = 6000, Manufacturer = "PharmaCorp", IsActive = true },
                        new Product { Name = "Panadol", Description = "Paracetamol pain reliever", BatchNo = "PND002", ExpiryDate = DateTime.Now.AddMonths(8), Quantity = 200, UnitPrice = 500, SalePrice = 750, Manufacturer = "GSK", IsActive = true },
                        new Product { Name = "Amoxicillin", Description = "Antibiotic medication", BatchNo = "AMX003", ExpiryDate = DateTime.Now.AddMonths(15), Quantity = 150, UnitPrice = 2000, SalePrice = 2500, Manufacturer = "Novartis", IsActive = true },
                        new Product { Name = "Vitamin C", Description = "Vitamin C supplement", BatchNo = "VTC004", ExpiryDate = DateTime.Now.AddMonths(24), Quantity = 300, UnitPrice = 1000, SalePrice = 1500, Manufacturer = "HealthPlus", IsActive = true },
                        new Product { Name = "Aspirin", Description = "Pain reliever and blood thinner", BatchNo = "ASP005", ExpiryDate = DateTime.Now.AddMonths(18), Quantity = 80, UnitPrice = 800, SalePrice = 1200, Manufacturer = "Bayer", IsActive = true },
                        new Product { Name = "Ibuprofen", Description = "Anti-inflammatory pain reliever", BatchNo = "IBU006", ExpiryDate = DateTime.Now.AddMonths(10), Quantity = 120, UnitPrice = 1200, SalePrice = 1800, Manufacturer = "Pfizer", IsActive = true }
                    };
                    context.Products.AddRange(products);
                    await context.SaveChangesAsync();
                }

                // Seed WarehouseItems (Products in Warehouses)
                if (!context.WarehouseItems.Any())
                {
                    var warehouses = await context.Warehouses.ToListAsync();
                    var products = await context.Products.ToListAsync();

                    var warehouseItems = new List<WarehouseItem>();

                    // Add products to MWANZA_SELLY warehouse
                    var mwanzaWarehouse = warehouses.FirstOrDefault(w => w.Name == "MWANZA_SELLY");
                    if (mwanzaWarehouse != null)
                    {
                        var malafin = products.FirstOrDefault(p => p.Name == "Malafin");
                        var panadol = products.FirstOrDefault(p => p.Name == "Panadol");
                        var amoxicillin = products.FirstOrDefault(p => p.Name == "Amoxicillin");
                        
                        if (malafin != null)
                            warehouseItems.Add(new WarehouseItem { WarehouseID = mwanzaWarehouse.WarehouseID, ProductID = malafin.ProductID, Quantity = 50, Location = "A1-Shelf-1" });
                        if (panadol != null)
                            warehouseItems.Add(new WarehouseItem { WarehouseID = mwanzaWarehouse.WarehouseID, ProductID = panadol.ProductID, Quantity = 75, Location = "A2-Shelf-2" });
                        if (amoxicillin != null)
                            warehouseItems.Add(new WarehouseItem { WarehouseID = mwanzaWarehouse.WarehouseID, ProductID = amoxicillin.ProductID, Quantity = 30, Location = "B1-Shelf-1" });
                    }

                    // Add products to DAR_KARIAKOO warehouse
                    var darWarehouse = warehouses.FirstOrDefault(w => w.Name == "DAR_KARIAKOO");
                    if (darWarehouse != null)
                    {
                        var vitaminC = products.FirstOrDefault(p => p.Name == "Vitamin C");
                        var aspirin = products.FirstOrDefault(p => p.Name == "Aspirin");
                        var malafin = products.FirstOrDefault(p => p.Name == "Malafin");
                        
                        if (vitaminC != null)
                            warehouseItems.Add(new WarehouseItem { WarehouseID = darWarehouse.WarehouseID, ProductID = vitaminC.ProductID, Quantity = 100, Location = "C1-Shelf-1" });
                        if (aspirin != null)
                            warehouseItems.Add(new WarehouseItem { WarehouseID = darWarehouse.WarehouseID, ProductID = aspirin.ProductID, Quantity = 25, Location = "C2-Shelf-2" });
                        if (malafin != null)
                            warehouseItems.Add(new WarehouseItem { WarehouseID = darWarehouse.WarehouseID, ProductID = malafin.ProductID, Quantity = 0, Location = "C3-Shelf-3" }); // Out of stock
                    }

                    // Add products to ARUSHA_CENTRAL warehouse
                    var arushaWarehouse = warehouses.FirstOrDefault(w => w.Name == "ARUSHA_CENTRAL");
                    if (arushaWarehouse != null)
                    {
                        var ibuprofen = products.FirstOrDefault(p => p.Name == "Ibuprofen");
                        var panadol = products.FirstOrDefault(p => p.Name == "Panadol");
                        
                        if (ibuprofen != null)
                            warehouseItems.Add(new WarehouseItem { WarehouseID = arushaWarehouse.WarehouseID, ProductID = ibuprofen.ProductID, Quantity = 60, Location = "D1-Shelf-1" });
                        if (panadol != null)
                            warehouseItems.Add(new WarehouseItem { WarehouseID = arushaWarehouse.WarehouseID, ProductID = panadol.ProductID, Quantity = 8, Location = "D2-Shelf-2" }); // Low stock
                    }

                    context.WarehouseItems.AddRange(warehouseItems);
                    await context.SaveChangesAsync();
                }

                // Seed Suppliers
                if (!context.Suppliers.Any())
                {
                    var suppliers = new[]
                    {
                        new Supplier { Name = "PharmaCorp Ltd", ContactPerson = "Dr. Sarah Wilson", Phone = "+255789123456", Email = "orders@pharmacorp.co.tz", Address = "Industrial Area, Dar es Salaam", TaxNumber = "TAX001", IsActive = true },
                        new Supplier { Name = "MediSupply Co", ContactPerson = "Mr. Ahmed Hassan", Phone = "+255712345678", Email = "supply@medisupply.com", Address = "Mwanza Commercial District", TaxNumber = "TAX002", IsActive = true },
                        new Supplier { Name = "Global Health Solutions", ContactPerson = "Ms. Linda Mwanza", Phone = "+255765432109", Email = "info@globalhealthtz.com", Address = "Arusha Business Center", TaxNumber = "TAX003", IsActive = true }
                    };
                    context.Suppliers.AddRange(suppliers);
                    await context.SaveChangesAsync();
                }

                // Seed Customers
                if (!context.Customers.Any())
                {
                    var customers = new[]
                    {
                        new Customer { Name = "John Mwalimu", Phone = "+255756123456", Email = "john.mwalimu@email.com", Address = "Sinza, Dar es Salaam", IsActive = true },
                        new Customer { Name = "Mary Josephine", Phone = "+255689234567", Email = "mary.josephine@email.com", Address = "Mwanza City Center", IsActive = true },
                        new Customer { Name = "Peter Kimani", Phone = "+255678345678", Email = "peter.kimani@email.com", Address = "Arusha Town", IsActive = true }
                    };
                    context.Customers.AddRange(customers);
                    await context.SaveChangesAsync();
                }

                Console.WriteLine("✅ Database seeded successfully with warehouses, products, and warehouse items!");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error seeding data: {ex.Message}");
                // Continue running the application even if seeding fails
            }
        }
    }
} 