import axios, { AxiosResponse } from 'axios';
import { Sale, CreateSaleRequest } from '../types';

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

export class SalesService {
    /**
 * Get all sales
 */
    async getSales(warehouseId?: string): Promise<Sale[]> {
        try {
            let url = '/api/sales';
            if (warehouseId) {
                url += `?warehouseId=${warehouseId}`;
            }
            const response: AxiosResponse<Sale[]> = await apiClient.get(url);
            return response.data;
        } catch (error) {
            console.error('Error fetching sales:', error);
            throw new Error('Failed to fetch sales');
        }
    }

    /**
     * Get a single sale by ID
     */
    async getSale(id: string): Promise<Sale> {
        try {
            const response: AxiosResponse<Sale> = await apiClient.get(`/api/sales/${id}`);
            return response.data;
        } catch (error) {
            console.error(`Error fetching sale ${id}:`, error);
            throw new Error(`Failed to fetch sale ${id}`);
        }
    }

    /**
 * Create a new sale
 */
    async createSale(sale: CreateSaleRequest): Promise<Sale> {
        try {
            // Ensure warehouse information is included
            if (!sale.warehouseId) {
                throw new Error('Warehouse selection is required for sales');
            }

            // Map frontend data to backend DTO format
            const saleData = {
                UserID: sale.userID,
                CustomerID: sale.customerID ?? undefined, // Convert null to undefined for backend
                WarehouseID: sale.warehouseId,
                Discount: sale.discount || 0,
                SaleItems: sale.saleItems?.map(item => ({
                    ProductID: item.productID,
                    WarehouseID: sale.warehouseId, // Use the same warehouse for all items
                    Quantity: item.quantity,
                    UnitPrice: item.unitPrice
                })) || []
            };

            const response = await apiClient.post('/api/sales', saleData);
            return response.data;
        } catch (error) {
            console.error('Error creating sale:', error);
            throw new Error('Failed to create sale');
        }
    }

    /**
     * Update an existing sale
     */
    async updateSale(id: string, sale: Partial<CreateSaleRequest>): Promise<Sale> {
        try {
            const response = await apiClient.put(`/api/sales/${id}`, sale);
            return response.data;
        } catch (error) {
            console.error(`Error updating sale ${id}:`, error);
            throw new Error(`Failed to update sale ${id}`);
        }
    }

    /**
     * Delete a sale
     */
    async deleteSale(id: string): Promise<void> {
        try {
            await apiClient.delete(`/api/sales/${id}`);
        } catch (error) {
            console.error(`Error deleting sale ${id}:`, error);
            throw new Error(`Failed to delete sale ${id}`);
        }
    }

    /**
     * Get sales by date range
     */
    async getSalesByDateRange(startDate: string, endDate: string): Promise<Sale[]> {
        try {
            const response = await apiClient.get(`/api/sales/date-range?startDate=${startDate}&endDate=${endDate}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching sales by date range:', error);
            // Fallback to filtering all sales locally
            const allSales = await this.getSales();
            return allSales.filter(sale =>
                sale.date >= startDate && sale.date <= endDate
            );
        }
    }

    /**
     * Get sales by customer
     */
    async getSalesByCustomer(customerId: string): Promise<Sale[]> {
        try {
            const response = await apiClient.get(`/api/sales/customer/${customerId}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching sales by customer:', error);
            // Fallback to filtering all sales locally
            const allSales = await this.getSales();
            return allSales.filter(sale => sale.customerID === customerId);
        }
    }

    /**
     * Get daily sales for a specific date
     */
    async getDailySales(date: string): Promise<Sale[]> {
        try {
            const response = await apiClient.get(`/api/sales/daily/${date}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching daily sales:', error);
            // Fallback to filtering all sales locally
            const allSales = await this.getSales();
            return allSales.filter(sale => sale.date === date);
        }
    }

    /**
     * Get sales report
     */
    async getSalesReport(startDate: string, endDate: string): Promise<any> {
        try {
            const response = await apiClient.get(`/api/sales/report?startDate=${startDate}&endDate=${endDate}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching sales report:', error);
            throw new Error('Failed to fetch sales report');
        }
    }

    /**
     * Get top selling products
     */
    async getTopSellingProducts(limit: number = 10): Promise<any[]> {
        try {
            const response = await apiClient.get(`/api/sales/top-products?limit=${limit}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching top selling products:', error);
            throw new Error('Failed to fetch top selling products');
        }
    }
}

export const salesService = new SalesService();
export default salesService;
