import axios, { AxiosResponse } from 'axios';
import { Product, CreateProductRequest, UpdateProductRequest } from '../types';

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

export class ProductService {
    /**
 * Get all products
 */
    async getProducts(warehouseId?: string): Promise<Product[]> {
        try {
            let url = '/api/products';
            if (warehouseId) {
                url += `?warehouseId=${warehouseId}`;
            }
            const response: AxiosResponse<Product[]> = await apiClient.get(url);
            return response.data;
        } catch (error) {
            console.error('Error fetching products:', error);
            throw new Error('Failed to fetch products');
        }
    }

    /**
     * Get products with warehouse information
     */
    async getProductsWithWarehouses(): Promise<any> {
        try {
            const response = await apiClient.get('/api/products/with-warehouses-dto');
            return response.data;
        } catch (error) {
            console.error('Error fetching products with warehouses:', error);
            throw new Error('Failed to fetch products with warehouse information');
        }
    }

    /**
     * Get a single product by ID
     */
    async getProduct(id: string): Promise<Product> {
        try {
            const response: AxiosResponse<Product> = await apiClient.get(`/api/products/${id}`);
            return response.data;
        } catch (error) {
            console.error(`Error fetching product ${id}:`, error);
            throw new Error(`Failed to fetch product ${id}`);
        }
    }

    /**
     * Create a new product
     */
    async createProduct(product: CreateProductRequest): Promise<Product> {
        try {
            // Map frontend data to backend DTO format
            const productData = {
                Name: product.name,
                Description: product.description || '',
                BatchNo: product.batchNo,
                ExpiryDate: new Date(product.expiryDate).toISOString(),
                Quantity: product.quantity,
                MinimumStockLevel: product.minimumStockLevel || 10,
                UnitPrice: product.unitPrice,
                SalePrice: product.price,
                Category: product.category || 'General',
                Manufacturer: '',
                RequiresPrescription: false,
                WarehouseId: product.warehouseId
            };

            const response = await apiClient.post('/api/products', productData);

            // Map response back to frontend format
            const createdProduct = response.data;
            return {
                id: createdProduct.ProductID || createdProduct.id,
                name: createdProduct.Name || createdProduct.name,
                description: createdProduct.Description || createdProduct.description || '',
                category: createdProduct.Category || createdProduct.category || 'General',
                barcode: createdProduct.BatchNo || createdProduct.barcode || '',
                batchNo: createdProduct.BatchNo || createdProduct.batchNo || '',
                expiryDate: createdProduct.ExpiryDate || createdProduct.expiryDate || new Date().toISOString().split('T')[0],
                quantity: createdProduct.Quantity || createdProduct.quantity || 0,
                unitPrice: createdProduct.UnitPrice || createdProduct.unitPrice || 0,
                price: createdProduct.SalePrice || createdProduct.price || 0,
                minimumStockLevel: createdProduct.MinimumStockLevel || createdProduct.minimumStockLevel || 10,
                supplierId: createdProduct.SupplierID || createdProduct.supplierId,
                createdAt: createdProduct.CreatedAt || createdProduct.createdAt || new Date().toISOString(),
                updatedAt: createdProduct.UpdatedAt || createdProduct.updatedAt || new Date().toISOString(),
                warehouses: createdProduct.Warehouses || []
            };
        } catch (error) {
            console.error('Error creating product:', error);
            throw new Error('Failed to create product');
        }
    }

    /**
     * Update an existing product
     */
    async updateProduct(id: string, product: UpdateProductRequest): Promise<Product> {
        try {
            const response = await apiClient.put(`/api/products/${id}`, product);
            return response.data;
        } catch (error) {
            console.error(`Error updating product ${id}:`, error);
            throw new Error(`Failed to update product ${id}`);
        }
    }

    /**
     * Delete a product
     */
    async deleteProduct(id: string): Promise<void> {
        try {
            await apiClient.delete(`/api/products/${id}`);
        } catch (error) {
            console.error(`Error deleting product ${id}:`, error);
            throw new Error(`Failed to delete product ${id}`);
        }
    }

    /**
     * Get warehouse assignments for a product
     */
    async getProductWarehouseAssignments(id: string): Promise<any[]> {
        try {
            const response = await apiClient.get(`/api/products/${id}/warehouse-assignments`);
            return response.data.data || [];
        } catch (error) {
            console.error(`Error fetching warehouse assignments for product ${id}:`, error);
            throw new Error(`Failed to fetch warehouse assignments for product ${id}`);
        }
    }
}

export const productService = new ProductService();
export default productService;
