import axios from 'axios';
import {
  Warehouse,
  CreateWarehouseRequest,
  UpdateWarehouseRequest,
  WarehouseInventory,
  WarehouseInventoryRequest,
  WarehouseReport,
  WarehouseFilter,
  WarehouseProduct
} from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5002';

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

class WarehouseService {
  private static readonly WAREHOUSES_STORAGE_KEY = 'warehouses';

  // Clear any cached data to force fresh fetch
  clearCache(): void {
    // This method can be used to clear any future caching mechanisms
    console.log('WarehouseService cache cleared');
  }

  // Warehouse CRUD Operations
  async getWarehouses(filter?: WarehouseFilter): Promise<Warehouse[]> {
    try {
      console.log('WarehouseService: Fetching warehouses from API...');

      // Build query parameters
      const params = new URLSearchParams();
      if (filter?.status) params.append('status', filter.status);

      const response = await apiClient.get(`/api/warehouses?${params.toString()}`);
      console.log('WarehouseService: API response:', response.data);

      if (response.data.success && response.data.data) {
        // Transform backend data to frontend format
        const warehouses: Warehouse[] = response.data.data.map((wh: any) => ({
          id: wh._id, // MongoDB uses _id
          name: wh.name,
          code: wh.name.substring(0, 3).toUpperCase(), // Generate code from name
          address: wh.address || '',
          city: wh.city || '',
          state: wh.state || '',
          zipCode: wh.zipCode || '',
          country: wh.country || 'Kenya',
          phone: wh.phone || '',
          email: wh.email || '',
          manager: wh.manager || '',
          capacity: wh.capacity || 1000,
          status: wh.status || 'active',
          createdAt: wh.createdAt,
          updatedAt: wh.updatedAt
        }));

        console.log('WarehouseService: Transformed warehouses:', warehouses.length);
        return warehouses;
      }
      throw new Error('API response unsuccessful');
    } catch (error) {
      console.error('Error fetching warehouses from API:', error);
      console.log('No warehouses available - please create warehouses in Administration Panel');
      return [];
    }
  }

  // Force refresh warehouses from all sources
  async refreshWarehouses(): Promise<Warehouse[]> {
    console.log('Force refreshing warehouses...');
    this.clearCache();
    return this.getWarehouses();
  }

  // Get only active warehouses
  async getActiveWarehouses(): Promise<Warehouse[]> {
    try {
      console.log('WarehouseService: Fetching active warehouses from API...');
      const response = await apiClient.get('/api/warehouses/active');
      console.log('WarehouseService: Active warehouses API response:', response.data);

      if (response.data.success && response.data.data) {
        // Transform backend data to frontend format
        const warehouses: Warehouse[] = response.data.data.map((wh: any) => ({
          id: wh._id, // MongoDB uses _id
          name: wh.name,
          code: wh.name.substring(0, 3).toUpperCase(), // Generate code from name
          address: wh.address || '',
          city: wh.city || '',
          state: wh.state || '',
          zipCode: wh.zipCode || '',
          country: wh.country || 'Kenya',
          phone: wh.phone || '',
          email: wh.email || '',
          manager: wh.manager || '',
          capacity: wh.capacity || 1000,
          status: wh.status || 'active',
          createdAt: wh.createdAt,
          updatedAt: wh.updatedAt
        }));

        console.log('WarehouseService: Active warehouses:', warehouses.length);
        return warehouses;
      }
      throw new Error('API response unsuccessful');
    } catch (error) {
      console.error('Error fetching active warehouses from API:', error);
      return [];
    }
  }

  async getWarehouse(id: string): Promise<Warehouse> {
    try {
      const response = await apiClient.get(`/api/warehouses/${id}`);
      if (response.data.success && response.data.data) {
        const wh = response.data.data;
        return {
          id: wh._id,
          name: wh.name,
          code: wh.name.substring(0, 3).toUpperCase(),
          address: wh.address || '',
          city: wh.city || '',
          state: wh.state || '',
          zipCode: wh.zipCode || '',
          country: wh.country || 'Kenya',
          phone: wh.phone || '',
          email: wh.email || '',
          manager: wh.manager || '',
          capacity: wh.capacity || 1000,
          status: wh.status || 'active',
          createdAt: wh.createdAt,
          updatedAt: wh.updatedAt
        };
      }
      throw new Error('API response unsuccessful');
    } catch (error) {
      console.error('Error fetching warehouse:', error);
      throw error;
    }
  }

  async createWarehouse(data: CreateWarehouseRequest): Promise<Warehouse> {
    try {
      console.log('warehouseService.createWarehouse called with:', data);

      // Map frontend data to backend format
      const backendData = {
        name: data.name,
        location: data.city + ', ' + data.state,
        description: data.address, // Use address as description
        address: data.address,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
        country: data.country,
        phone: data.phone,
        email: data.email,
        manager: data.manager,
        capacity: data.capacity,
        status: 'active'
      };

      console.log('Sending to API:', backendData);
      const response = await apiClient.post('/api/warehouses', backendData);
      console.log('API response:', response.data);

      if (response.data.success && response.data.data) {
        // Map backend response to frontend format
        const wh = response.data.data;
        const warehouse: Warehouse = {
          id: wh._id,
          name: wh.name,
          code: data.code || wh.name.substring(0, 3).toUpperCase(),
          address: wh.address || '',
          city: wh.city || '',
          state: wh.state || '',
          zipCode: wh.zipCode || '',
          country: wh.country || 'Kenya',
          phone: wh.phone || '',
          email: wh.email || '',
          manager: wh.manager || '',
          capacity: wh.capacity || 1000,
          status: wh.status || 'active',
          createdAt: wh.createdAt,
          updatedAt: wh.updatedAt
        };

        // Dispatch event to notify other components
        window.dispatchEvent(new CustomEvent('warehouseCreated', {
          detail: { warehouse }
        }));

        return warehouse;
      }
      throw new Error('API response unsuccessful');
    } catch (error) {
      console.error('Error creating warehouse via API:', error);
      throw error;
    }
  }

  async updateWarehouse(id: string, data: UpdateWarehouseRequest): Promise<Warehouse> {
    try {
      const backendData = {
        name: data.name,
        location: data.city + ', ' + data.state,
        description: data.address,
        address: data.address,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
        country: data.country,
        phone: data.phone,
        email: data.email,
        manager: data.manager,
        capacity: data.capacity,
        status: data.status
      };

      const response = await apiClient.put(`/api/warehouses/${id}`, backendData);
      if (response.data.success && response.data.data) {
        const wh = response.data.data;
        const warehouse: Warehouse = {
          id: wh._id,
          name: wh.name,
          code: data.code || wh.name.substring(0, 3).toUpperCase(),
          address: wh.address || '',
          city: wh.city || '',
          state: wh.state || '',
          zipCode: wh.zipCode || '',
          country: wh.country || 'Kenya',
          phone: wh.phone || '',
          email: wh.email || '',
          manager: wh.manager || '',
          capacity: wh.capacity || 1000,
          status: wh.status || 'active',
          createdAt: wh.createdAt,
          updatedAt: wh.updatedAt
        };

        // Dispatch event to notify other components
        window.dispatchEvent(new CustomEvent('warehouseUpdated', {
          detail: { warehouse }
        }));

        return warehouse;
      }
      throw new Error('API response unsuccessful');
    } catch (error) {
      console.error('Error updating warehouse:', error);
      throw error;
    }
  }

  async deleteWarehouse(id: string): Promise<void> {
    try {
      await apiClient.delete(`/api/warehouses/${id}`);
      // Dispatch event to notify other components
      window.dispatchEvent(new CustomEvent('warehouseDeleted', {
        detail: { warehouseId: id }
      }));
    } catch (error) {
      console.error('Error deleting warehouse:', error);
      throw error;
    }
  }

  // Warehouse Inventory Operations
  async getWarehouseInventory(warehouseId: string): Promise<WarehouseInventory[]> {
    try {
      const response = await apiClient.get(`/api/Warehouse/${warehouseId}/inventory`);
      if (response.data.success && response.data.data) {
        // Map backend response to frontend format
        const inventory = response.data.data.inventory.map((item: any) => ({
          id: item.id,
          warehouseId: item.warehouseId,
          productId: item.productId,
          quantity: item.quantityInStock,
          minStockLevel: 10, // Default or get from product
          maxStockLevel: 100, // Default or get from product
          reorderPoint: 20, // Default or get from product
          lastUpdated: item.lastUpdated,
          product: {
            id: item.productId,
            name: item.productName,
            price: item.unitPrice,
            expiryDate: item.expiryDate,
            batchNo: item.batchNumber,
            category: item.category
          }
        }));
        return inventory;
      }
      throw new Error('API response unsuccessful');
    } catch (error) {
      console.error('Error fetching warehouse inventory:', error);
      return [];
    }
  }

  async addInventoryItem(data: WarehouseInventoryRequest): Promise<WarehouseInventory> {
    try {
      const warehouseItemData = {
        WarehouseID: data.warehouseId,
        ProductID: data.productId,
        Quantity: data.quantity,
        Location: data.location || ''
      };
      const response = await apiClient.post('/api/Warehouse/items', warehouseItemData);
      return {
        id: response.data.warehouseItemID,
        warehouseId: response.data.warehouseID,
        productId: response.data.productID,
        quantity: response.data.quantity,
        minStockLevel: data.minStockLevel,
        maxStockLevel: data.maxStockLevel,
        reorderPoint: data.reorderPoint,
        lastUpdated: response.data.lastUpdated
      };
    } catch (error) {
      console.error('Error adding inventory item:', error);
      throw error;
    }
  }

  async updateInventoryItem(id: string, data: Partial<WarehouseInventoryRequest>): Promise<WarehouseInventory> {
    try {
      const warehouseItemData = {
        Quantity: data.quantity,
        Location: data.location || ''
      };
      const response = await apiClient.put(`/api/Warehouse/items/${id}`, warehouseItemData);
      if (response.data.success && response.data.data) {
        return {
          id: response.data.data.warehouseItemID,
          warehouseId: response.data.data.warehouseID,
          productId: response.data.data.productID,
          quantity: response.data.data.quantity,
          minStockLevel: data.minStockLevel || 10,
          maxStockLevel: data.maxStockLevel || 100,
          reorderPoint: data.reorderPoint || 20,
          lastUpdated: response.data.data.lastUpdated
        };
      }
      throw new Error('Update response unsuccessful');
    } catch (error) {
      console.error('Error updating inventory item:', error);
      throw error;
    }
  }

  async deleteInventoryItem(id: string): Promise<void> {
    try {
      await apiClient.delete(`/api/Warehouse/items/${id}`);
    } catch (error) {
      console.error('Error deleting inventory item:', error);
      throw error;
    }
  }

  // Warehouse Reports
  async generateWarehouseReport(): Promise<WarehouseReport> {
    try {
      const response = await apiClient.get('/api/Warehouse/analytics');
      if (response.data.success && response.data.data) {
        const report: WarehouseReport = {
          totalWarehouses: response.data.data.totalWarehouses,
          activeWarehouses: response.data.data.activeWarehouses,
          totalInventoryValue: response.data.data.totalInventoryValue,
          lowStockItems: response.data.data.lowStockItems,
          warehousesByStatus: response.data.data.warehousesByStatus,
          topProductsByWarehouse: response.data.data.topProductsByWarehouse,
          warehouseUtilization: response.data.data.warehouseUtilization
        };
        return report;
      }
      throw new Error('API response unsuccessful');
    } catch (error) {
      console.error('Error generating warehouse report:', error);
      return {
        totalWarehouses: 0,
        activeWarehouses: 0,
        totalInventoryValue: 0,
        lowStockItems: 0,
        warehousesByStatus: {},
        topProductsByWarehouse: [],
        warehouseUtilization: []
      };
    }
  }

  // Product Search in Warehouse
  async searchProducts(warehouseId: string, query: string = ''): Promise<{
    products: WarehouseProduct[];
    message?: string;
    type?: 'success' | 'warning' | 'error' | 'info';
  }> {
    try {
      const response = await apiClient.get(`/api/products/search?warehouseId=${warehouseId}&query=${encodeURIComponent(query)}`);
      console.log('Search response:', response.data);

      if (response.data.success && response.data.data) {
        const products = response.data.data.map((item: any) => ({
          id: item.productID,
          productId: item.productID,
          productName: item.productName,
          batchNo: item.batchNumber,
          price: item.price,
          unitPrice: item.unitPrice,
          quantity: item.availableQty,
          expiryDate: item.expiryDate,
          warehouseId: item.warehouseID,
          warehouseName: item.warehouseName,
          location: item.location,
          category: item.category,
          isLowStock: item.isLowStock,
          daysUntilExpiry: item.daysUntilExpiry
        }));

        // Analyze results for better user feedback
        if (products.length === 0) {
          // Check if we should search all warehouses to see if product exists elsewhere
          try {
            const allProductsResponse = await apiClient.get('/api/products');
            if (allProductsResponse.data && Array.isArray(allProductsResponse.data)) {
              const matchingProducts = allProductsResponse.data.filter((product: any) =>
                product.name && product.name.toLowerCase().includes(query.toLowerCase())
              );

              if (matchingProducts.length > 0) {
                return {
                  products: [],
                  message: `Product "${query}" exists but is not assigned to this warehouse. Try selecting a different warehouse or contact admin for restocking.`,
                  type: 'warning'
                };
              }
            }
          } catch (error) {
            console.warn('Could not check other warehouses:', error);
          }

          return {
            products: [],
            message: `No products found matching "${query}". Check spelling or try different keywords.`,
            type: 'info'
          };
        }

        // Filter in-stock vs out-of-stock
        const inStockProducts = products.filter((p: WarehouseProduct) => p.quantity > 0);
        const outOfStockProducts = products.filter((p: WarehouseProduct) => p.quantity === 0);

        if (inStockProducts.length === 0 && outOfStockProducts.length > 0) {
          return {
            products: outOfStockProducts,
            message: `Found ${outOfStockProducts.length} matching product(s) but all are out of stock in this warehouse.`,
            type: 'warning'
          };
        }

        if (outOfStockProducts.length > 0) {
          return {
            products: inStockProducts,
            message: `Found ${inStockProducts.length} in-stock products. ${outOfStockProducts.length} matching product(s) are out of stock.`,
            type: 'success'
          };
        }

        return {
          products: inStockProducts,
          message: `Found ${inStockProducts.length} matching product(s) in stock.`,
          type: 'success'
        };
      }

      throw new Error('API response unsuccessful');
    } catch (error) {
      console.error('Error searching products:', error);
      return {
        products: [],
        message: 'Error searching products. Please try again or contact support.',
        type: 'error'
      };
    }
  }

  // Get warehouse inventory for a specific product
  async getWarehouseInventoryByProduct(productId: string): Promise<WarehouseInventory[]> {
    try {
      // First try to get from API
      const response = await apiClient.get(`/api/Warehouse/inventory/product/${productId}`);
      if (response.data.success && response.data.data) {
        return response.data.data.map((item: any) => ({
          id: item.id,
          warehouseId: item.warehouseId,
          productId: item.productId,
          quantity: item.quantity,
          minStockLevel: item.minStockLevel || 10,
          maxStockLevel: item.maxStockLevel || 100,
          reorderPoint: item.reorderPoint || 20,
          lastUpdated: item.lastUpdated,
          warehouse: {
            id: item.warehouseId,
            name: item.warehouseName,
            code: item.warehouseCode || '',
            address: item.warehouseAddress || '',
            city: item.warehouseCity || '',
            state: item.warehouseState || '',
            zipCode: '',
            country: '',
            phone: '',
            email: '',
            manager: '',
            capacity: 0,
            status: 'active',
            createdAt: '',
            updatedAt: ''
          }
        }));
      }

      // Fallback: get all warehouses and check inventory
      const warehouses = await this.getWarehouses();
      const inventoryPromises = warehouses.map(async (warehouse) => {
        try {
          const warehouseInventory = await this.getWarehouseInventory(warehouse.id);
          const productInventory = warehouseInventory.find(item => item.productId === productId);
          if (productInventory) {
            return {
              ...productInventory,
              warehouse: warehouse
            };
          }
          return null;
        } catch (error) {
          console.error(`Error fetching inventory for warehouse ${warehouse.id}:`, error);
          return null;
        }
      });

      const inventoryResults = await Promise.all(inventoryPromises);
      return inventoryResults.filter(item => item !== null) as WarehouseInventory[];

    } catch (error) {
      console.error('Error fetching warehouse inventory by product:', error);
      return [];
    }
  }

  // Get all products in warehouse (new method)
  async getAllWarehouseProducts(warehouseId: string): Promise<WarehouseProduct[]> {
    try {
      const response = await apiClient.get(`/api/products/search?warehouseId=${warehouseId}`);
      if (response.data.success && response.data.data) {
        return response.data.data.map((item: any) => ({
          id: item.productID,
          productId: item.productID,
          productName: item.productName,
          batchNo: item.batchNumber,
          price: item.price,
          unitPrice: item.unitPrice,
          quantity: item.availableQty,
          expiryDate: item.expiryDate,
          warehouseId: item.warehouseID,
          warehouseName: item.warehouseName,
          location: item.location,
          category: item.category,
          isLowStock: item.isLowStock,
          daysUntilExpiry: item.daysUntilExpiry
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting all warehouse products:', error);
      return [];
    }
  }
}

export const warehouseService = new WarehouseService(); 