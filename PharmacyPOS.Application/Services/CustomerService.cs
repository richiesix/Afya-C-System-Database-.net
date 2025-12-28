using PharmacyPOS.Application.Interfaces;
using PharmacyPOS.Application.Customers;
using PharmacyPOS.Domain;
using PharmacyPOS.Domain.Interfaces;

namespace PharmacyPOS.Application.Services
{
    public class CustomerService : ICustomerService
    {
        private readonly ICustomerRepository _repository;

        public CustomerService(ICustomerRepository repository)
        {
            _repository = repository;
        }

        public async Task<IEnumerable<CustomerDto>> GetAllAsync()
        {
            var customers = await _repository.GetAllAsync();
            return customers.Select(MapToDto);
        }

        public async Task<CustomerDto?> GetByIdAsync(int id)
        {
            var customer = await _repository.GetByIdAsync(id);
            return customer != null ? MapToDto(customer) : null;
        }

        public async Task<CustomerDto> CreateAsync(CreateCustomerDto dto)
        {
            var customer = new Customer
            {
                Name = dto.Name,
                Phone = dto.Phone,
                Email = dto.Email,
                Address = dto.Address,
                DateOfBirth = dto.DateOfBirth,
                Gender = dto.Gender,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            var createdCustomer = await _repository.CreateAsync(customer);
            return MapToDto(createdCustomer);
        }

        public async Task<CustomerDto> UpdateAsync(int id, UpdateCustomerDto dto)
        {
            var customer = await _repository.GetByIdAsync(id);
            if (customer == null)
                throw new Exception("Customer not found");

            if (dto.Name != null) customer.Name = dto.Name;
            if (dto.Phone != null) customer.Phone = dto.Phone;
            if (dto.Email != null) customer.Email = dto.Email;
            if (dto.Address != null) customer.Address = dto.Address;
            if (dto.DateOfBirth != null) customer.DateOfBirth = dto.DateOfBirth.Value;
            if (dto.Gender != null) customer.Gender = dto.Gender;
            if (dto.IsActive != null) customer.IsActive = dto.IsActive.Value;
            
            customer.UpdatedAt = DateTime.UtcNow;

            var updatedCustomer = await _repository.UpdateAsync(customer);
            return MapToDto(updatedCustomer);
        }

        public async Task DeleteAsync(int id)
        {
            await _repository.DeleteAsync(id);
        }

        private static CustomerDto MapToDto(Customer customer)
        {
            return new CustomerDto
            {
                CustomerID = customer.CustomerID,
                Name = customer.Name,
                Phone = customer.Phone,
                Email = customer.Email,
                Address = customer.Address,
                DateOfBirth = customer.DateOfBirth,
                Gender = customer.Gender,
                IsActive = customer.IsActive,
                CreatedAt = customer.CreatedAt,
                UpdatedAt = customer.UpdatedAt
            };
        }
    }
} 