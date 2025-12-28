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

export interface Supplier {
    id: number;
    name: string;
    contactInfo?: string;
    email?: string;
    phone?: string;
    address?: string;
    createdAt: string;
    updatedAt: string;
    // Smart features
    performance?: {
        totalOrders: number;
        onTimeDelivery: number;
        qualityRating: number;
        lastOrderDate?: string;
    };
    status?: 'active' | 'inactive' | 'pending';
    category?: string;
}

export interface CreateSupplierRequest {
    name: string;
    contactInfo?: string;
    email?: string;
    phone?: string;
    address?: string;
    status?: 'active' | 'inactive' | 'pending';
    category?: string;
}

export interface UpdateSupplierRequest {
    name?: string;
    contactInfo?: string;
    email?: string;
    phone?: string;
    address?: string;
    status?: 'active' | 'inactive' | 'pending';
    category?: string;
}

export class SupplierService {
    /**
     * Get all suppliers
     */
    async getSuppliers(): Promise<Supplier[]> {
        try {
            const response: AxiosResponse<Supplier[]> = await apiClient.get('/api/suppliers');
            return response.data;
        } catch (error) {
            console.error('Error fetching suppliers:', error);
            throw new Error('Failed to fetch suppliers');
        }
    }

    /**
     * Get a single supplier by ID
     */
    async getSupplier(id: number): Promise<Supplier> {
        try {
            const response: AxiosResponse<Supplier> = await apiClient.get(`/api/suppliers/${id}`);
            return response.data;
        } catch (error) {
            console.error(`Error fetching supplier ${id}:`, error);
            throw new Error(`Failed to fetch supplier ${id}`);
        }
    }

    /**
     * Create a new supplier
     */
    async createSupplier(supplier: CreateSupplierRequest): Promise<Supplier> {
        try {
            const response = await apiClient.post('/api/suppliers', supplier);
            return response.data;
        } catch (error) {
            console.error('Error creating supplier:', error);
            throw new Error('Failed to create supplier');
        }
    }

    /**
     * Update an existing supplier
     */
    async updateSupplier(id: number, supplier: UpdateSupplierRequest): Promise<Supplier> {
        try {
            const response = await apiClient.put(`/api/suppliers/${id}`, supplier);
            return response.data;
        } catch (error) {
            console.error(`Error updating supplier ${id}:`, error);
            throw new Error(`Failed to update supplier ${id}`);
        }
    }

    /**
     * Delete a supplier
     */
    async deleteSupplier(id: number): Promise<void> {
        try {
            await apiClient.delete(`/api/suppliers/${id}`);
        } catch (error) {
            console.error(`Error deleting supplier ${id}:`, error);
            throw new Error(`Failed to delete supplier ${id}`);
        }
    }

    /**
     * Search suppliers by name, contact info, or email
     */
    async searchSuppliers(query: string): Promise<Supplier[]> {
        try {
            const response = await apiClient.get(`/api/suppliers/search?q=${encodeURIComponent(query)}`);
            return response.data;
        } catch (error) {
            console.error('Error searching suppliers:', error);
            // If search endpoint doesn't exist, filter locally
            const suppliers = await this.getSuppliers();
            return suppliers.filter(supplier =>
                supplier.name.toLowerCase().includes(query.toLowerCase()) ||
                supplier.contactInfo?.toLowerCase().includes(query.toLowerCase()) ||
                supplier.email?.toLowerCase().includes(query.toLowerCase())
            );
        }
    }

    /**
     * Get supplier performance metrics
     */
    async getSupplierPerformance(id: number): Promise<Supplier['performance']> {
        try {
            const response = await apiClient.get(`/api/suppliers/${id}/performance`);
            return response.data;
        } catch (error) {
            console.error(`Error fetching supplier performance ${id}:`, error);
            // Return default performance if endpoint doesn't exist
            return {
                totalOrders: 0,
                onTimeDelivery: 0,
                qualityRating: 0
            };
        }
    }
}

export const supplierService = new SupplierService();
export default supplierService;
