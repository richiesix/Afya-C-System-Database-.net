using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Sales;
using PharmacyPOS.Domain;
using PharmacyPOS.Domain.Interfaces;

namespace PharmacyPOS.Application.Services
{
    public class SaleService : ISaleService
    {
        private readonly ISaleRepository _saleRepository;
        private readonly IProductRepository _productRepository;
        public SaleService(ISaleRepository saleRepository, IProductRepository productRepository)
        {
            _saleRepository = saleRepository;
            _productRepository = productRepository;
        }

        public async Task<IEnumerable<SaleDto>> GetAllAsync()
        {
            var sales = await _saleRepository.GetAllAsync();
            return sales.Select(MapToDto);
        }

        public async Task<SaleDto?> GetByIdAsync(int id)
        {
            var sale = await _saleRepository.GetByIdAsync(id);
            return sale != null ? MapToDto(sale) : null;
        }

        public async Task<IEnumerable<SaleDto>> GetDailySalesAsync(DateTime date)
        {
            var sales = await _saleRepository.GetDailySalesAsync(date);
            return sales.Select(MapToDto);
        }

        public async Task<SaleDto> CreateAsync(CreateSaleDto dto)
        {
            // Validate products and check warehouse stock
            var saleItems = new List<SaleItem>();
            decimal totalAmount = 0;

            foreach (var itemDto in dto.SaleItems)
            {
                var product = await _productRepository.GetByIdAsync(itemDto.ProductID);
                if (product == null)
                    throw new Exception($"Product with ID {itemDto.ProductID} not found");

                // Note: Warehouse stock validation will be handled by DataRelationshipService
                // We don't update product quantity here anymore - it's handled in the service layer

                var saleItem = new SaleItem
                {
                    ProductID = itemDto.ProductID,
                    WarehouseID = itemDto.WarehouseID,
                    Quantity = itemDto.Quantity,
                    UnitPrice = itemDto.UnitPrice
                };
                saleItems.Add(saleItem);
                totalAmount += itemDto.Quantity * itemDto.UnitPrice;
            }

            // Apply discount
            totalAmount -= dto.Discount;

            var sale = new Sale
            {
                Date = DateTime.Now,
                UserID = dto.UserID,
                CustomerID = dto.CustomerID,
                WarehouseID = dto.WarehouseID,
                Discount = dto.Discount,
                TotalAmount = totalAmount,
                SaleItems = saleItems
            };

            await _saleRepository.AddAsync(sale);
            return MapToDto(sale);
        }

        private static SaleDto MapToDto(Sale sale)
        {
            return new SaleDto
            {
                SaleID = sale.SaleID,
                Date = sale.Date,
                TotalAmount = sale.TotalAmount,
                UserID = sale.UserID,
                CustomerID = sale.CustomerID,
                WarehouseID = sale.WarehouseID,
                Discount = sale.Discount,
                CustomerName = sale.Customer?.Name,
                Username = sale.User?.Username,
                WarehouseName = sale.Warehouse?.Name,
                SaleItems = sale.SaleItems?.Select(si => new SaleItemDto
                {
                    SaleItemID = si.SaleItemID,
                    ProductID = si.ProductID,
                    WarehouseID = si.WarehouseID,
                    ProductName = si.Product?.Name ?? "",
                    WarehouseName = si.Warehouse?.Name ?? "",
                    Quantity = si.Quantity,
                    UnitPrice = si.UnitPrice,
                    TotalPrice = si.Quantity * si.UnitPrice
                }).ToList() ?? new List<SaleItemDto>()
            };
        }
    }
}