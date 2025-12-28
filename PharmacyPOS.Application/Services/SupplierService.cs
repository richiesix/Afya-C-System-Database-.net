using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Suppliers;
using PharmacyPOS.Domain;
using PharmacyPOS.Domain.Interfaces;

namespace PharmacyPOS.Application.Services
{
    public class SupplierService : ISupplierService
    {
        private readonly ISupplierRepository _repository;

        public SupplierService(ISupplierRepository repository)
        {
            _repository = repository;
        }

        public async Task<IEnumerable<SupplierDto>> GetAllAsync()
        {
            var suppliers = await _repository.GetAllAsync();
            return suppliers.Select(MapToDto);
        }

        public async Task<SupplierDto?> GetByIdAsync(int id)
        {
            var supplier = await _repository.GetByIdAsync(id);
            return supplier != null ? MapToDto(supplier) : null;
        }

        public async Task<SupplierDto> CreateAsync(CreateSupplierDto dto)
        {
            var supplier = new Supplier
            {
                Name = dto.Name,
                ContactPerson = dto.ContactPerson,
                Phone = dto.Phone,
                Email = dto.Email,
                Address = dto.Address,
                TaxNumber = dto.TaxNumber,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            var createdSupplier = await _repository.CreateAsync(supplier);
            return MapToDto(createdSupplier);
        }

        public async Task<SupplierDto> UpdateAsync(int id, UpdateSupplierDto dto)
        {
            var supplier = await _repository.GetByIdAsync(id);
            if (supplier == null)
                throw new Exception("Supplier not found");

            if (dto.Name != null) supplier.Name = dto.Name;
            if (dto.ContactPerson != null) supplier.ContactPerson = dto.ContactPerson;
            if (dto.Phone != null) supplier.Phone = dto.Phone;
            if (dto.Email != null) supplier.Email = dto.Email;
            if (dto.Address != null) supplier.Address = dto.Address;
            if (dto.TaxNumber != null) supplier.TaxNumber = dto.TaxNumber;
            if (dto.IsActive != null) supplier.IsActive = dto.IsActive.Value;
            
            supplier.UpdatedAt = DateTime.UtcNow;

            var updatedSupplier = await _repository.UpdateAsync(supplier);
            return MapToDto(updatedSupplier);
        }

        public async Task DeleteAsync(int id)
        {
            await _repository.DeleteAsync(id);
        }

        private static SupplierDto MapToDto(Supplier supplier)
        {
            return new SupplierDto
            {
                SupplierID = supplier.SupplierID,
                Name = supplier.Name,
                ContactPerson = supplier.ContactPerson,
                Phone = supplier.Phone,
                Email = supplier.Email,
                Address = supplier.Address,
                TaxNumber = supplier.TaxNumber,
                IsActive = supplier.IsActive,
                CreatedAt = supplier.CreatedAt,
                UpdatedAt = supplier.UpdatedAt
            };
        }
    }
} 