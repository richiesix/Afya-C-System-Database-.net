import axios, { AxiosResponse } from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

// Create axios instance with default config
const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add request interceptor to include auth token
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        console.error('API Error:', error.response?.data || error.message);
        return Promise.reject(error);
    }
);

export interface Customer {
    id: string;
    name: string;
    phone?: string;
    address?: string;
    email?: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateCustomerRequest {
    name: string;
    phone?: string;
    address?: string;
    email?: string;
}

export interface UpdateCustomerRequest {
    name?: string;
    phone?: string;
    address?: string;
    email?: string;
}

export class CustomerService {
    /**
     * Get all customers
     */
    async getCustomers(): Promise<Customer[]> {
        try {
            const response: AxiosResponse<Customer[]> = await apiClient.get('/api/customers');
            return response.data;
        } catch (error) {
            console.error('Error fetching customers:', error);
            throw new Error('Failed to fetch customers');
        }
    }

    /**
     * Get a single customer by ID
     */
    async getCustomer(id: string): Promise<Customer> {
        try {
            const response: AxiosResponse<Customer> = await apiClient.get(`/api/customers/${id}`);
            return response.data;
        } catch (error) {
            console.error(`Error fetching customer ${id}:`, error);
            throw new Error(`Failed to fetch customer ${id}`);
        }
    }

    /**
     * Create a new customer
     */
    async createCustomer(customer: CreateCustomerRequest): Promise<Customer> {
        try {
            const response = await apiClient.post('/api/customers', customer);
            return response.data;
        } catch (error) {
            console.error('Error creating customer:', error);
            throw new Error('Failed to create customer');
        }
    }

    /**
     * Update an existing customer
     */
    async updateCustomer(id: string, customer: UpdateCustomerRequest): Promise<Customer> {
        try {
            const response = await apiClient.put(`/api/customers/${id}`, customer);
            return response.data;
        } catch (error) {
            console.error(`Error updating customer ${id}:`, error);
            throw new Error(`Failed to update customer ${id}`);
        }
    }

    /**
     * Delete a customer
     */
    async deleteCustomer(id: string): Promise<void> {
        try {
            await apiClient.delete(`/api/customers/${id}`);
        } catch (error) {
            console.error(`Error deleting customer ${id}:`, error);
            throw new Error(`Failed to delete customer ${id}`);
        }
    }

    /**
     * Search customers by name, phone, or email
     */
    async searchCustomers(query: string): Promise<Customer[]> {
        try {
            const response = await apiClient.get(`/api/customers/search?q=${encodeURIComponent(query)}`);
            return response.data;
        } catch (error) {
            console.error('Error searching customers:', error);
            // If search endpoint doesn't exist, filter locally
            const customers = await this.getCustomers();
            return customers.filter(customer =>
                customer.name.toLowerCase().includes(query.toLowerCase()) ||
                customer.phone?.toLowerCase().includes(query.toLowerCase()) ||
                customer.email?.toLowerCase().includes(query.toLowerCase())
            );
        }
    }
}

export const customerService = new CustomerService();
export default customerService;
