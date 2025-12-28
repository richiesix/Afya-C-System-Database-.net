import axios, { AxiosResponse } from 'axios';
import { Purchase, CreatePurchaseRequest } from '../types';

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

export class PurchaseService {
    /**
     * Get all purchases
     */
    async getPurchases(): Promise<Purchase[]> {
        try {
            const response: AxiosResponse<Purchase[]> = await apiClient.get('/api/purchases');
            return response.data;
        } catch (error) {
            console.error('Error fetching purchases:', error);
            throw new Error('Failed to fetch purchases');
        }
    }

    /**
     * Get a single purchase by ID
     */
    async getPurchase(id: string): Promise<Purchase> {
        try {
            const response: AxiosResponse<Purchase> = await apiClient.get(`/api/purchases/${id}`);
            return response.data;
        } catch (error) {
            console.error(`Error fetching purchase ${id}:`, error);
            throw new Error(`Failed to fetch purchase ${id}`);
        }
    }

    /**
     * Create a new purchase
     */
    async createPurchase(purchase: CreatePurchaseRequest): Promise<Purchase> {
        try {
            const response = await apiClient.post('/api/purchases', purchase);
            return response.data;
        } catch (error) {
            console.error('Error creating purchase:', error);
            throw new Error('Failed to create purchase');
        }
    }

    /**
     * Update an existing purchase
     */
    async updatePurchase(id: string, purchase: Partial<CreatePurchaseRequest>): Promise<Purchase> {
        try {
            const response = await apiClient.put(`/api/purchases/${id}`, purchase);
            return response.data;
        } catch (error) {
            console.error(`Error updating purchase ${id}:`, error);
            throw new Error(`Failed to update purchase ${id}`);
        }
    }

    /**
     * Delete a purchase
     */
    async deletePurchase(id: string): Promise<void> {
        try {
            await apiClient.delete(`/api/purchases/${id}`);
        } catch (error) {
            console.error(`Error deleting purchase ${id}:`, error);
            throw new Error(`Failed to delete purchase ${id}`);
        }
    }

    /**
     * Get purchases by date range
     */
    async getPurchasesByDateRange(startDate: string, endDate: string): Promise<Purchase[]> {
        try {
            const response = await apiClient.get(`/api/purchases/date-range?startDate=${startDate}&endDate=${endDate}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching purchases by date range:', error);
            // Fallback to filtering all purchases locally
            const allPurchases = await this.getPurchases();
            return allPurchases.filter(purchase =>
                purchase.date >= startDate && purchase.date <= endDate
            );
        }
    }

    /**
     * Get purchases by supplier
     */
    async getPurchasesBySupplier(supplierId: string): Promise<Purchase[]> {
        try {
            const response = await apiClient.get(`/api/purchases/supplier/${supplierId}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching purchases by supplier:', error);
            // Fallback to filtering all purchases locally
            const allPurchases = await this.getPurchases();
            return allPurchases.filter(purchase => purchase.supplierID === supplierId);
        }
    }

    /**
     * Get purchase report
     */
    async getPurchaseReport(startDate: string, endDate: string): Promise<any> {
        try {
            const response = await apiClient.get(`/api/purchases/report?startDate=${startDate}&endDate=${endDate}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching purchase report:', error);
            throw new Error('Failed to fetch purchase report');
        }
    }
}

export const purchaseService = new PurchaseService();
export default purchaseService;
