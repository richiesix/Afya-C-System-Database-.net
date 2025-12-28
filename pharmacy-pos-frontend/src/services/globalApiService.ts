import { Product, Sale, Purchase, Supplier, Customer, User } from '../types';

// Global API Service - replaces localStorage with global API calls
class GlobalApiService {
    private readonly API_BASE_URL = process.env.REACT_APP_GLOBAL_API_URL || 'http://localhost:5001/api/GlobalData';

    // Generic API call helper
    private async apiCall(endpoint: string, options: RequestInit = {}) {
        try {
            const response = await fetch(`${this.API_BASE_URL}${endpoint}`, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers,
                },
                ...options,
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
            }

            return await response.json();
        } catch (err) {
            console.error('API call failed:', err);
            throw err;
        }
    }

    // Generic data operations
    private async getData(key: string): Promise<any> {
        try {
            const response = await this.apiCall(`/${encodeURIComponent(key)}`);
            return response.success ? response.data.value : null;
        } catch (error) {
            console.error(`Error fetching ${key}:`, error);
            return null;
        }
    }

    private async setData(key: string, value: any, modifiedBy: string = 'user'): Promise<boolean> {
        try {
            const response = await this.apiCall('', {
                method: 'POST',
                body: JSON.stringify({ key, value, modifiedBy }),
            });
            return response.success;
        } catch (error) {
            console.error(`Error saving ${key}:`, error);
            return false;
        }
    }

    // Product operations
    async getProducts(): Promise<Product[]> {
        const products = await this.getData('products');
        return products || [];
    }

    async setProducts(products: Product[], modifiedBy: string = 'user'): Promise<boolean> {
        return await this.setData('products', products, modifiedBy);
    }

    async addProduct(product: Partial<Product> & { warehouseId?: number }, modifiedBy: string = 'user'): Promise<boolean> {
        const products = await this.getProducts();
        const warehouses = await this.getWarehouses();

        // Create warehouse assignment if warehouseId is provided
        let warehouseAssignments: any[] = [];
        if (product.warehouseId) {
            const warehouse = warehouses.find(w => w.id === product.warehouseId);
            if (warehouse) {
                warehouseAssignments = [{
                    id: warehouse.id,
                    name: warehouse.name,
                    quantity: product.quantity || 0
                }];
            }
        }

        const newProduct: Product = {
            ...product,
            id: (Math.max(...products.map(p => parseInt(p.id) || 0), 0) + 1).toString(),
            warehouses: warehouseAssignments,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        } as Product;

        // Remove warehouseId from the final product as it's not part of the Product interface
        delete (newProduct as any).warehouseId;

        products.push(newProduct);
        return await this.setProducts(products, modifiedBy);
    }

    async updateProduct(id: string, product: Partial<Product>, modifiedBy: string = 'user'): Promise<boolean> {
        const products = await this.getProducts();
        const index = products.findIndex(p => p.id === id);
        if (index === -1) return false;

        products[index] = {
            ...products[index],
            ...product,
            updatedAt: new Date().toISOString()
        };
        return await this.setProducts(products, modifiedBy);
    }

    async deleteProduct(id: string, modifiedBy: string = 'user'): Promise<boolean> {
        const products = await this.getProducts();
        const filteredProducts = products.filter(p => p.id !== id);
        return await this.setProducts(filteredProducts, modifiedBy);
    }

    // Sales operations
    async getSales(): Promise<Sale[]> {
        const sales = await this.getData('sales');
        return sales || [];
    }

    async setSales(sales: Sale[], modifiedBy: string = 'user'): Promise<boolean> {
        return await this.setData('sales', sales, modifiedBy);
    }

    async addSale(sale: Sale, modifiedBy: string = 'user'): Promise<boolean> {
        const sales = await this.getSales();
        const newSale = {
            ...sale,
            id: (Math.max(...sales.map((s: any) => (s && typeof s.id === 'string' ? parseInt(s.id) : 0)), 0) + 1).toString(),
            createdAt: new Date().toISOString()
        };
        sales.push(newSale);
        return await this.setSales(sales, modifiedBy);
    }

    // Purchase operations
    async getPurchases(): Promise<Purchase[]> {
        const purchases = await this.getData('purchases');
        return purchases || [];
    }

    async setPurchases(purchases: Purchase[], modifiedBy: string = 'user'): Promise<boolean> {
        return await this.setData('purchases', purchases, modifiedBy);
    }

    async addPurchase(purchase: Purchase, modifiedBy: string = 'user'): Promise<boolean> {
        const purchases = await this.getPurchases();
        const newPurchase = {
            ...purchase,
            id: (Math.max(...purchases.map(p => parseInt(p.id) || 0), 0) + 1).toString(),
            createdAt: new Date().toISOString()
        };
        purchases.push(newPurchase);
        return await this.setPurchases(purchases, modifiedBy);
    }

    // Supplier operations
    async getSuppliers(): Promise<Supplier[]> {
        const suppliers = await this.getData('suppliers');
        return suppliers || [];
    }

    async setSuppliers(suppliers: Supplier[], modifiedBy: string = 'user'): Promise<boolean> {
        return await this.setData('suppliers', suppliers, modifiedBy);
    }

    async addSupplier(supplier: Supplier, modifiedBy: string = 'user'): Promise<boolean> {
        const suppliers = await this.getSuppliers();
        const newSupplier = {
            ...supplier,
            id: (Math.max(...suppliers.map(s => parseInt(s.id) || 0), 0) + 1).toString(),
            createdAt: new Date().toISOString()
        };
        suppliers.push(newSupplier);
        return await this.setSuppliers(suppliers, modifiedBy);
    }

    // Customer operations
    async getCustomers(): Promise<Customer[]> {
        const customers = await this.getData('customers');
        return customers || [];
    }

    async setCustomers(customers: Customer[], modifiedBy: string = 'user'): Promise<boolean> {
        return await this.setData('customers', customers, modifiedBy);
    }

    async addCustomer(customer: Customer, modifiedBy: string = 'user'): Promise<boolean> {
        const customers = await this.getCustomers();
        const newCustomer = {
            ...customer,
            id: (Math.max(...customers.map(c => parseInt(c.id) || 0), 0) + 1).toString(),
            createdAt: new Date().toISOString()
        };
        customers.push(newCustomer);
        return await this.setCustomers(customers, modifiedBy);
    }

    // User operations
    async getUsers(): Promise<User[]> {
        const users = await this.getData('users');
        return users || [];
    }

    async setUsers(users: User[], modifiedBy: string = 'user'): Promise<boolean> {
        return await this.setData('users', users, modifiedBy);
    }

    // Warehouse operations
    async getWarehouses(): Promise<any[]> {
        const warehouses = await this.getData('warehouses');
        return warehouses || [];
    }

    async setWarehouses(warehouses: any[], modifiedBy: string = 'user'): Promise<boolean> {
        return await this.setData('warehouses', warehouses, modifiedBy);
    }

    async addWarehouse(warehouse: any, modifiedBy: string = 'user'): Promise<boolean> {
        const warehouses = await this.getWarehouses();
        const newWarehouse = {
            ...warehouse,
            id: Math.max(...warehouses.map(w => w.id || 0), 0) + 1,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        warehouses.push(newWarehouse);
        return await this.setWarehouses(warehouses, modifiedBy);
    }

    // Authentication
    async authenticateUser(username: string, password: string): Promise<User | null> {
        const users = await this.getUsers();
        const user = users.find(u => u.username === username && u.password === password && u.isActive);
        return user || null;
    }

    // Initialize default data if not exists
    async initializeDefaultData(): Promise<void> {
        try {
            // Check if users exist
            const users = await this.getUsers();
            if (users.length === 0) {
                const defaultUsers: User[] = [
                    {
                        userID: '1',
                        username: 'admin',
                        password: 'admin123',
                        role: 'Admin',
                        firstName: 'John',
                        lastName: 'Administrator',
                        email: 'admin@pharmacy.com',
                        phone: '555-0001',
                        isActive: true
                    },
                    {
                        userID: '2',
                        username: 'pharmacist',
                        password: 'pharmacist123',
                        role: 'Pharmacist',
                        firstName: 'Jane',
                        lastName: 'Pharmacist',
                        email: 'pharmacist@pharmacy.com',
                        phone: '555-0002',
                        isActive: true
                    }
                ];
                await this.setUsers(defaultUsers, 'system');
                console.log('Default users initialized');
            }

            // Check if warehouses exist
            const warehouses = await this.getWarehouses();
            if (warehouses.length === 0) {
                const defaultWarehouses = [
                    {
                        id: '1',
                        name: 'Main Warehouse',
                        location: 'Building A',
                        address: '123 Main St',
                        contactPerson: 'John Doe',
                        phone: '555-0001',
                        email: 'main@warehouse.com',
                        isActive: true
                    }
                ];
                await this.setWarehouses(defaultWarehouses, 'system');
                console.log('Default warehouses initialized');
            }

            // Check if products exist
            const products = await this.getProducts();
            if (products.length === 0) {
                const defaultProducts: Product[] = [
                    {
                        id: '1',
                        name: 'Paracetamol 500mg',
                        description: 'Pain reliever',
                        category: 'Pain Relief',
                        barcode: 'BATCH001',
                        batchNo: 'BATCH001',
                        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                        quantity: 100,
                        unitPrice: 0.50,
                        price: 1.00,
                        minimumStockLevel: 10,
                        supplierId: '1',
                        warehouses: [
                            {
                                id: '1',
                                name: 'Main Warehouse',
                                quantity: 100
                            }
                        ],
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                    },
                    {
                        id: '2',
                        name: 'Amoxicillin 250mg',
                        description: 'Antibiotic',
                        category: 'Antibiotics',
                        barcode: 'BATCH002',
                        batchNo: 'BATCH002',
                        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                        quantity: 50,
                        unitPrice: 2.00,
                        price: 4.00,
                        minimumStockLevel: 5,
                        supplierId: '1',
                        warehouses: [
                            {
                                id: '1',
                                name: 'Main Warehouse',
                                quantity: 50
                            }
                        ],
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                    }
                ];
                await this.setProducts(defaultProducts, 'system');
                console.log('Default products initialized');
            }
        } catch (error) {
            console.error('Error initializing default data:', error);
        }
    }
}

// Export singleton instance
export const globalApiService = new GlobalApiService();
export default globalApiService;
