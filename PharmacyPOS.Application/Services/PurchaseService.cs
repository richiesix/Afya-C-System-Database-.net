using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Purchases;
using PharmacyPOS.Domain;
using PharmacyPOS.Domain.Interfaces;

namespace PharmacyPOS.Application.Services
{
    public class PurchaseService : IPurchaseService
    {
        private readonly IPurchaseRepository _purchaseRepository;
        private readonly IProductRepository _productRepository;
        public PurchaseService(IPurchaseRepository purchaseRepository, IProductRepository productRepository)
        {
            _purchaseRepository = purchaseRepository;
            _productRepository = productRepository;
        }

        public async Task<IEnumerable<PurchaseDto>> GetAllAsync()
        {
            var purchases = await _purchaseRepository.GetAllAsync();
            return purchases.Select(MapToDto);
        }

        public async Task<PurchaseDto?> GetByIdAsync(int id)
        {
            var purchase = await _purchaseRepository.GetByIdAsync(id);
            return purchase != null ? MapToDto(purchase) : null;
        }

        public async Task<PurchaseDto> CreateAsync(CreatePurchaseDto dto)
        {
            var purchaseItems = new List<PurchaseItem>();
            decimal totalAmount = 0;

            foreach (var itemDto in dto.PurchaseItems)
            {
                var product = await _productRepository.GetByIdAsync(itemDto.ProductID);
                if (product == null)
                    throw new Exception($"Product with ID {itemDto.ProductID} not found");

                // Update product quantity
                product.Quantity += itemDto.Quantity;
                await _productRepository.UpdateAsync(product);

                var purchaseItem = new PurchaseItem
                {
                    ProductID = itemDto.ProductID,
                    Quantity = itemDto.Quantity,
                    UnitPrice = itemDto.UnitPrice,
                    ExpiryDate = itemDto.ExpiryDate
                };
                purchaseItems.Add(purchaseItem);
                totalAmount += itemDto.Quantity * itemDto.UnitPrice;
            }

            var purchase = new Purchase
            {
                Date = DateTime.Now,
                SupplierID = dto.SupplierID,
                TotalAmount = totalAmount,
                PurchaseItems = purchaseItems
            };

            await _purchaseRepository.AddAsync(purchase);
            return MapToDto(purchase);
        }

        private static PurchaseDto MapToDto(Purchase purchase)
        {
            return new PurchaseDto
            {
                PurchaseID = purchase.PurchaseID,
                Date = purchase.Date,
                SupplierID = purchase.SupplierID,
                TotalAmount = purchase.TotalAmount,
                SupplierName = purchase.Supplier?.Name,
                PurchaseItems = purchase.PurchaseItems?.Select(pi => new PurchaseItemDto
                {
                    PurchaseItemID = pi.PurchaseItemID,
                    ProductID = pi.ProductID,
                    ProductName = pi.Product?.Name ?? "",
                    Quantity = pi.Quantity,
                    UnitPrice = pi.UnitPrice,
                    ExpiryDate = pi.ExpiryDate,
                    TotalPrice = pi.Quantity * pi.UnitPrice
                }).ToList() ?? new List<PurchaseItemDto>()
            };
        }
    }
} 