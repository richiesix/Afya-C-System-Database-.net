using PharmacyPOS.Application.Products;

namespace PharmacyPOS.Application.Interfaces
{
    public interface IProductService
    {
        Task<IEnumerable<ProductDto>> GetAllAsync();
        Task<ProductDto?> GetByIdAsync(int id);
        Task<ProductDto> CreateAsync(CreateProductDto dto);
        Task<ProductDto> UpdateAsync(int id, UpdateProductDto dto);
        Task DeleteAsync(int id);
        Task<IEnumerable<WarehouseProductDto>> GetWarehouseProductsAsync(int warehouseId, string query = "");
    }
} 