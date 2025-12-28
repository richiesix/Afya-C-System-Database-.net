import {
  LoginRequest,
  AuthResponse,
  Product,
  CreateProductRequest,
  UpdateProductRequest,
  Sale,
  CreateSaleRequest,
  Purchase,
  CreatePurchaseRequest,
  SalesReport,
  InventoryReport,

} from '../types';

class LocalStorageService {
  private readonly USERS_KEY = 'pharmacy_users';
  private readonly PRODUCTS_KEY = 'pharmacy_products';
  private readonly SALES_KEY = 'pharmacy_sales';
  private readonly PURCHASES_KEY = 'pharmacy_purchases';
  private readonly SUPPLIERS_KEY = 'pharmacy_suppliers';
  private readonly CUSTOMERS_KEY = 'pharmacy_customers';

  constructor() {
    // Only initialize data if it doesn't exist
    this.initializeData();
  }



  private initializeData() {
    // Initialize users if not exists
    if (!localStorage.getItem(this.USERS_KEY)) {
      const defaultUsers = [
        {
          userID: 1,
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
          userID: 2,
          username: 'pharmacist',
          password: 'pharmacist123',
          role: 'Pharmacist',
          firstName: 'Sarah',
          lastName: 'Johnson',
          email: 'pharmacist@pharmacy.com',
          phone: '555-0002',
          isActive: true
        },
        {
          userID: 3,
          username: 'cashier',
          password: 'cashier123',
          role: 'Cashier',
          firstName: 'Michael',
          lastName: 'Chen',
          email: 'cashier@pharmacy.com',
          phone: '555-0003',
          isActive: true
        }
      ];
      localStorage.setItem(this.USERS_KEY, JSON.stringify(defaultUsers));
    }

    // Initialize sample products if not exists
    if (!localStorage.getItem(this.PRODUCTS_KEY)) {
      const sampleProducts = [
        {
          id: 1,
          name: 'Paracetamol 500mg',
          description: 'Pain reliever and fever reducer',
          category: 'Analgesics',
          barcode: '1234567890123',
          batchNo: 'BATCH001',
          expiryDate: '2024-12-31',
          quantity: 100,
          unitPrice: 0.50,
          price: 1.00,
          minimumStockLevel: 10,
          supplierId: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 2,
          name: 'Amoxicillin 250mg',
          description: 'Antibiotic for bacterial infections',
          category: 'Antibiotics',
          barcode: '1234567890124',
          batchNo: 'BATCH002',
          expiryDate: '2024-11-30',
          quantity: 50,
          unitPrice: 2.00,
          price: 4.00,
          minimumStockLevel: 5,
          supplierId: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 3,
          name: 'Ibuprofen 400mg',
          description: 'Anti-inflammatory pain reliever',
          category: 'Analgesics',
          barcode: '1234567890125',
          batchNo: 'BATCH003',
          expiryDate: '2024-10-31',
          quantity: 75,
          unitPrice: 0.75,
          price: 1.50,
          minimumStockLevel: 15,
          supplierId: 2,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ];
      localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(sampleProducts));
    }

    // Initialize suppliers if not exists
    if (!localStorage.getItem(this.SUPPLIERS_KEY)) {
      const sampleSuppliers = [
        { id: 1, name: 'ABC Pharmaceuticals', contactInfo: 'abc@pharma.com', email: 'abc@pharma.com', phone: '555-1234', address: '123 Pharma St', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 2, name: 'XYZ Medical Supplies', contactInfo: 'xyz@medical.com', email: 'xyz@medical.com', phone: '555-5678', address: '456 Medical Ave', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];
      localStorage.setItem(this.SUPPLIERS_KEY, JSON.stringify(sampleSuppliers));
    }

    // Initialize customers if not exists
    if (!localStorage.getItem(this.CUSTOMERS_KEY)) {
      const sampleCustomers = [
        { id: 1, name: 'John Doe', phone: '123-456-7890', address: '123 Main St', email: 'john@example.com', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 2, name: 'Jane Smith', phone: '098-765-4321', address: '456 Oak Ave', email: 'jane@example.com', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 3, name: 'Mike Johnson', phone: '555-123-4567', address: '789 Pine Rd', email: 'mike@example.com', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 4, name: 'Sarah Wilson', phone: '555-987-6543', address: '321 Elm St', email: 'sarah@example.com', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      ];
      localStorage.setItem(this.CUSTOMERS_KEY, JSON.stringify(sampleCustomers));
    }

    // Initialize sample sales if not exists
    if (!localStorage.getItem(this.SALES_KEY)) {
      const sampleSales = [
        {
          saleID: 1,
          date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          totalAmount: 15.50,
          userID: 1,
          customerID: 1,
          discount: 0,
          saleItems: [
            {
              saleItemID: 1,
              productID: 1,
              productName: 'Paracetamol 500mg',
              quantity: 2,
              unitPrice: 1.00,
              totalPrice: 2.00
            },
            {
              saleItemID: 2,
              productID: 3,
              productName: 'Ibuprofen 400mg',
              quantity: 1,
              unitPrice: 1.50,
              totalPrice: 1.50
            }
          ]
        },
        {
          saleID: 2,
          date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          totalAmount: 8.00,
          userID: 2,
          customerID: 2,
          discount: 1.00,
          saleItems: [
            {
              saleItemID: 3,
              productID: 2,
              productName: 'Amoxicillin 250mg',
              quantity: 2,
              unitPrice: 4.00,
              totalPrice: 8.00
            }
          ]
        },
        {
          saleID: 3,
          date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          totalAmount: 12.00,
          userID: 1,
          customerID: 3,
          discount: 0,
          saleItems: [
            {
              saleItemID: 4,
              productID: 1,
              productName: 'Paracetamol 500mg',
              quantity: 3,
              unitPrice: 1.00,
              totalPrice: 3.00
            },
            {
              saleItemID: 5,
              productID: 3,
              productName: 'Ibuprofen 400mg',
              quantity: 2,
              unitPrice: 1.50,
              totalPrice: 3.00
            }
          ]
        }
      ];
      localStorage.setItem(this.SALES_KEY, JSON.stringify(sampleSales));
    }
  }

  // Authentication
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const users = JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
    const user = users.find((u: any) => u.username === credentials.username && u.password === credentials.password);

    if (!user) {
      throw new Error('Invalid username or password');
    }

    const token = btoa(`${user.username}:${user.role}:${Date.now()}`);
    const refreshToken = Math.random().toString(36).substring(2);

    return {
      Token: token,
      RefreshToken: refreshToken,
      ExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      Username: user.username,
      Role: user.role,
      UserID: user.userID
    };
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return JSON.parse(localStorage.getItem(this.PRODUCTS_KEY) || '[]');
  }

  async getProductsWithWarehouses(): Promise<any> {
    try {
      // Try API call first
      const token = localStorage.getItem('token');
      // Corrected endpoint to use the improved DTO-based method
      const response = await fetch('http://localhost:5001/api/products/with-warehouses-dto', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('API response received from /with-warehouses-dto:', data);
        return data;
      } else {
        console.error(`API call failed: ${response.status} ${response.statusText}`);
        throw new Error(`API call failed: ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      console.warn('API call failed, falling back to local storage:', error);

      // Ensure local storage has sample data
      this.initializeData();

      // Fallback to local storage
      const products = JSON.parse(localStorage.getItem(this.PRODUCTS_KEY) || '[]');
      console.log('Using fallback data from localStorage:', products);

      // Transform local storage data to match API format
      const transformedProducts = products.map((product: any) => ({
        id: product.id,
        name: product.name, // Use name to match frontend expectations
        description: product.description,
        category: product.category,
        barcode: product.barcode || product.batchNo,
        batchNo: product.batchNo,
        expiryDate: product.expiryDate,
        quantity: product.quantity,
        unitPrice: product.unitPrice,
        price: product.price,
        minimumStockLevel: product.minimumStockLevel,
        supplierId: product.supplierId,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
        warehouses: product.warehouses || []
      }));

      return { success: true, data: transformedProducts };
    }
  }

  async getProduct(id: string): Promise<Product> {
    const products = await this.getProducts();
    const product = products.find(p => p.id === id);
    if (!product) throw new Error('Product not found');
    return product;
  }

  async createProduct(product: CreateProductRequest): Promise<Product> {
    try {
      console.log('Creating product with data:', product);

      // Validate required fields
      if (!product.name || !product.batchNo || !product.expiryDate || product.quantity < 0 || product.unitPrice <= 0 || product.price <= 0) {
        throw new Error('Missing required fields: name, batchNo, expiryDate, quantity, unitPrice, price');
      }

      // Validate warehouse assignment
      if (!product.warehouseId || product.warehouseId === "0") {
        throw new Error('Warehouse assignment is required');
      }

      // Try API call first
      const token = localStorage.getItem('token');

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
        Manufacturer: '', // Default empty string since not in frontend interface
        RequiresPrescription: false, // Default false since not in frontend interface
        WarehouseId: product.warehouseId // Ensure proper casing
      };

      console.log('Sending product data to API:', productData);

      const response = await fetch('http://localhost:5001/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify(productData),
      });

      console.log('API response status:', response.status);

      if (response.ok) {
        const createdProduct = await response.json();
        console.log('Product created successfully via API:', createdProduct);
        console.log('Warehouses in response:', createdProduct.Warehouses);

        // Backend already handles warehouse assignment during product creation
        // No need to create separate warehouse inventory assignment

        // Map the response back to our Product interface
        const mappedProduct: Product = {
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

        return mappedProduct;
      } else {
        const errorText = await response.text();
        console.error('API creation failed:', response.status, errorText);
        throw new Error(`API creation failed: ${response.status} - ${errorText}`);
      }
    } catch (error) {
      console.error('Error creating product:', error);

      // Fallback to local storage
      alert('Could not connect to the server. Saving the product locally. Your data will be synced when you are back online.');
      console.warn('Falling back to local storage...');

      const products = await this.getProducts();
      const newProduct: Product = {
        id: (Math.max(...products.map(p => parseInt(p.id)), 0) + 1).toString(),
        name: product.name,
        description: product.description || '',
        category: product.category || 'General',
        barcode: product.barcode || product.batchNo,
        batchNo: product.batchNo,
        expiryDate: product.expiryDate,
        quantity: product.quantity,
        unitPrice: product.unitPrice,
        price: product.price,
        minimumStockLevel: product.minimumStockLevel || 10,
        supplierId: product.supplierId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        warehouses: []
      };

      products.push(newProduct);
      localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(products));

      // Create warehouse inventory assignment in localStorage
      if (product.warehouseId && product.warehouseId !== "0") {
        try {
          await this.createWarehouseInventoryAssignment(newProduct.id, product.warehouseId, product.quantity || 0);
        } catch (error) {
          console.error('Failed to create warehouse inventory assignment in localStorage:', error);
        }
      }

      console.log('Product created successfully in localStorage:', newProduct);
      return newProduct;
    }
  }

  // Create warehouse inventory assignment
  async createWarehouseInventoryAssignment(productId: string, warehouseId: string, quantity: number): Promise<void> {
    try {
      // Try API call first
      const token = localStorage.getItem('token');
      const response = await fetch('/api/warehouse/inventory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          productId,
          warehouseId,
          quantity,
          minStockLevel: 10,
          maxStockLevel: 100,
          reorderPoint: 20
        }),
      });

      if (!response.ok) {
        throw new Error(`API warehouse inventory creation failed: ${response.status}`);
      }
    } catch (error) {
      console.warn('API warehouse inventory creation failed, falling back to local storage:', error);

      // Fallback to localStorage
      const warehouseInventoryKey = 'warehouse_inventory';
      const existingInventory = JSON.parse(localStorage.getItem(warehouseInventoryKey) || '[]');

      const newInventoryItem = {
        id: Math.max(...existingInventory.map((item: any) => item.id), 0) + 1,
        productId,
        warehouseId,
        quantity,
        minStockLevel: 10,
        maxStockLevel: 100,
        reorderPoint: 20,
        lastUpdated: new Date().toISOString()
      };

      existingInventory.push(newInventoryItem);
      localStorage.setItem(warehouseInventoryKey, JSON.stringify(existingInventory));
    }
  }

  async getProductWarehouseAssignments(id: string): Promise<any[]> {
    try {
      // Try API call first
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/products/${id}/warehouse-assignments`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Warehouse assignments received:', result);
        return result.data || [];
      } else {
        console.error(`Warehouse assignments API call failed: ${response.status} ${response.statusText}`);
        throw new Error(`API call failed: ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      console.warn('Warehouse assignments API call failed, falling back to local storage:', error);

      // Fallback to local storage - return empty array for now
      return [];
    }
  }

  async updateProduct(id: string, product: UpdateProductRequest): Promise<Product> {
    try {
      // Try API call first
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify(product),
      });

      if (response.ok) {
        return await response.json();
      } else {
        throw new Error(`API update failed: ${response.status}`);
      }
    } catch (error) {
      console.warn('API update failed, falling back to local storage:', error);

      // Fallback to local storage
      const products = await this.getProducts();
      const productIndex = products.findIndex(p => p.id === id);

      if (productIndex === -1) {
        throw new Error('Product not found');
      }

      // Update the product in local storage
      const updatedProduct = {
        ...products[productIndex],
        ...product,
        supplierId: product.supplierId ? product.supplierId.toString() : product.supplierId,
        updatedAt: new Date().toISOString()
      };

      products[productIndex] = updatedProduct;
      localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(products));

      return updatedProduct;
    }
  }

  async deleteProduct(id: string): Promise<void> {
    const products = await this.getProducts();
    const filteredProducts = products.filter(p => p.id !== id);
    localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(filteredProducts));
  }

  // Sales
  async getSales(): Promise<Sale[]> {
    const sales = JSON.parse(localStorage.getItem(this.SALES_KEY) || '[]');
    console.log('getSales called, returning:', sales);
    return sales;
  }

  async getSale(id: string): Promise<Sale> {
    const sales = await this.getSales();
    const sale = sales.find(s => s.saleID === id);
    if (!sale) throw new Error('Sale not found');
    return sale;
  }

  async createSale(sale: CreateSaleRequest | any): Promise<Sale> {
    try {
      const sales = await this.getSales();
      const products = await this.getProducts();

      // Validate sale data
      if (!sale || (!sale.saleItems && !sale.items)) {
        throw new Error('Invalid sale data: missing items');
      }

      // Handle both CreateSaleRequest and CreateSaleDto formats
      const saleItems = (sale.saleItems || sale.items || []).map((item: any) => {
        if (!item || typeof item.quantity !== 'number' || typeof item.unitPrice !== 'number') {
          throw new Error('Invalid sale item data');
        }

        const product = products.find(p => p.id === (item.productID || item.productId));
        return {
          saleItemID: Math.random(),
          productID: item.productID || item.productId,
          productName: product?.name || 'Unknown Product',
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.quantity * item.unitPrice
        };
      });

      if (saleItems.length === 0) {
        throw new Error('No items in sale');
      }

      const newSale: Sale = {
        saleID: (Math.max(...sales.map((s: Sale) => parseInt(s.saleID)), 0) + 1).toString(),
        date: new Date().toISOString().split('T')[0],
        totalAmount: saleItems.reduce((sum: number, item: any) => sum + item.totalPrice, 0) - (sale.discount || 0),
        userID: sale.userID || 1, // Default user ID if not provided
        customerID: sale.customerID || sale.customerId || null,
        discount: sale.discount || 0,
        saleItems
      };

      sales.push(newSale);
      localStorage.setItem(this.SALES_KEY, JSON.stringify(sales));

      // Update product quantities
      const updatedProducts = products.map(product => {
        const saleItem = saleItems.find((item: any) => item.productID === product.id);
        if (saleItem) {
          return { ...product, quantity: Math.max(0, product.quantity - saleItem.quantity) };
        }
        return product;
      });
      localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(updatedProducts));

      return newSale;
    } catch (error) {
      console.error('Error creating sale:', error);
      throw error;
    }
  }

  // Purchases
  async getPurchases(): Promise<Purchase[]> {
    return JSON.parse(localStorage.getItem(this.PURCHASES_KEY) || '[]');
  }

  async createPurchase(purchase: CreatePurchaseRequest): Promise<Purchase> {
    const purchases = await this.getPurchases();
    const products = await this.getProducts();
    const suppliers = JSON.parse(localStorage.getItem(this.SUPPLIERS_KEY) || '[]');

    const purchaseItems = purchase.purchaseItems.map(item => {
      const product = products.find(p => p.id === item.productID);
      return {
        purchaseItemID: Math.random().toString(),
        productID: item.productID,
        productName: product?.name || 'Unknown Product',
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        expiryDate: item.expiryDate,
        totalPrice: item.quantity * item.unitPrice
      };
    });

    const supplier = suppliers.find((s: any) => s.id === purchase.supplierID);

    const newPurchase: Purchase = {
      id: (Math.max(...purchases.map(p => parseInt(p.id) || 0), 0) + 1).toString(),
      purchaseID: (Math.max(...purchases.map(p => parseInt(p.purchaseID) || 0), 0) + 1).toString(),
      date: new Date().toISOString().split('T')[0],
      supplierID: purchase.supplierID,
      supplierName: supplier?.name,
      totalAmount: purchaseItems.reduce((sum: number, item: any) => sum + item.totalPrice, 0),
      purchaseItems
    };

    purchases.push(newPurchase);
    localStorage.setItem(this.PURCHASES_KEY, JSON.stringify(purchases));

    // Update product quantities
    const updatedProducts = products.map(product => {
      const purchaseItem = purchaseItems.find((item: any) => item.productID === product.id);
      if (purchaseItem) {
        return { ...product, quantity: product.quantity + purchaseItem.quantity };
      }
      return product;
    });
    localStorage.setItem(this.PRODUCTS_KEY, JSON.stringify(updatedProducts));

    return newPurchase;
  }

  async createWarehouse(warehouse: any): Promise<any> {
    try {
      console.log('Creating warehouse with data:', warehouse);

      // For now, we'll make a direct API call to the backend
      // This should be replaced with actual API integration
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5001'}/api/Warehouse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(warehouse)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('Warehouse created successfully:', result);

      // The backend returns { success: true, data: warehouse }
      // We need to return the result as-is for the warehouseService to handle
      return result;
    } catch (error) {
      console.error('Error creating warehouse:', error);
      throw error;
    }
  }

  // Reports
  async getSalesReport(startDate: string, endDate: string): Promise<SalesReport> {
    const sales = await this.getSales();
    const filteredSales = sales.filter(sale =>
      sale.date >= startDate && sale.date <= endDate
    );

    const totalSales = filteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const totalTransactions = filteredSales.length;
    const averageTransactionValue = totalTransactions > 0 ? totalSales / totalTransactions : 0;

    // Group by date for daily sales
    const dailySalesMap = new Map<string, { totalSales: number; transactionCount: number }>();
    filteredSales.forEach(sale => {
      const existing = dailySalesMap.get(sale.date) || { totalSales: 0, transactionCount: 0 };
      dailySalesMap.set(sale.date, {
        totalSales: existing.totalSales + sale.totalAmount,
        transactionCount: existing.transactionCount + 1
      });
    });

    const dailySales = Array.from(dailySalesMap.entries()).map(([date, data]) => ({
      date,
      totalSales: data.totalSales,
      transactionCount: data.transactionCount
    }));

    // Top products
    const productSales = new Map<string, { quantitySold: number; totalRevenue: number }>();
    filteredSales.forEach(sale => {
      sale.saleItems.forEach(item => {
        const existing = productSales.get(item.productName) || { quantitySold: 0, totalRevenue: 0 };
        productSales.set(item.productName, {
          quantitySold: existing.quantitySold + item.quantity,
          totalRevenue: existing.totalRevenue + item.totalPrice
        });
      });
    });

    const topProducts = Array.from(productSales.entries())
      .map(([productName, data]) => ({
        productName,
        quantitySold: data.quantitySold,
        totalRevenue: data.totalRevenue
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 10);

    return {
      startDate,
      endDate,
      totalSales,
      totalTransactions,
      averageTransactionValue,
      dailySales,
      topProducts
    };
  }

  async getInventoryReport(): Promise<InventoryReport> {
    const products = await this.getProducts();
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const lowStockProducts = products
      .filter(p => p.quantity <= 10)
      .map(p => ({
        productName: p.name,
        batchNo: p.batchNo,
        currentStock: p.quantity,
        minimumStock: 10,
        unitPrice: p.unitPrice,
        totalValue: p.quantity * p.unitPrice
      }));

    const expiringProducts = products
      .filter(p => new Date(p.expiryDate) <= thirtyDaysFromNow)
      .map(p => {
        const expiryDate = new Date(p.expiryDate);
        const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return {
          productName: p.name,
          batchNo: p.batchNo,
          expiryDate: p.expiryDate,
          daysUntilExpiry,
          currentStock: p.quantity,
          unitPrice: p.unitPrice,
          totalValue: p.quantity * p.unitPrice
        };
      });

    return {
      totalProducts: products.length,
      lowStockCount: lowStockProducts.length,
      expiringCount: expiringProducts.length,
      totalInventoryValue: products.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0),
      lowStockProducts,
      expiringProducts
    };
  }

  // Utility methods
  async getSuppliers() {
    return JSON.parse(localStorage.getItem(this.SUPPLIERS_KEY) || '[]');
  }

  async getWarehouses() {
    // For now, return empty array since we're using the real API
    // This method is here for compatibility with the apiService.get() method
    return [];
  }

  async updateWarehouse(url: string, data: any): Promise<any> {
    try {
      console.log('Updating warehouse with URL:', url, 'Data:', data);
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5001'}${url}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();
      console.log('Warehouse updated successfully:', result);
      return result;
    } catch (error) {
      console.error('Error updating warehouse:', error);
      throw error;
    }
  }

  async deleteWarehouse(url: string): Promise<void> {
    try {
      console.log('Deleting warehouse with URL:', url);
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5001'}${url}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      console.log('Warehouse deleted successfully');
    } catch (error) {
      console.error('Error deleting warehouse:', error);
      throw error;
    }
  }

  async getCustomers() {
    const customers = JSON.parse(localStorage.getItem(this.CUSTOMERS_KEY) || '[]');
    console.log('getCustomers called, returning:', customers);
    return customers;
  }

  async getDailySales(date: string): Promise<Sale[]> {
    const sales = await this.getSales();
    return sales.filter(sale => sale.date === date);
  }

  // HTTP-like methods for compatibility
  async get(url: string): Promise<any> {
    if (url.includes('/api/products')) {
      return this.getProducts();
    } else if (url.includes('/api/customers')) {
      return this.getCustomers();
    } else if (url.includes('/api/sales')) {
      return this.getSales();
    } else if (url.includes('/api/purchases')) {
      return this.getPurchases();
    } else if (url.includes('/api/suppliers')) {
      return this.getSuppliers();
    } else if (url.includes('/api/Warehouse')) {
      return this.getWarehouses();
    }
    throw new Error(`Endpoint not found: ${url}`);
  }

  async post(url: string, data: any): Promise<any> {
    if (url.includes('/api/products')) {
      return this.createProduct(data);
    } else if (url.includes('/api/sales')) {
      return this.createSale(data);
    } else if (url.includes('/api/purchases')) {
      return this.createPurchase(data);
    } else if (url.includes('/api/Warehouse')) {
      return this.createWarehouse(data);
    }
    throw new Error(`Endpoint not found: ${url}`);
  }

  async put(url: string, data: any): Promise<any> {
    if (url.includes('/api/products/')) {
      const id = url.split('/').pop() || '0';
      return this.updateProduct(id, data);
    } else if (url.includes('/api/Warehouse/')) {
      return this.updateWarehouse(url, data);
    }
    throw new Error(`Endpoint not found: ${url}`);
  }

  async delete(url: string): Promise<void> {
    if (url.includes('/api/products/')) {
      const id = url.split('/').pop() || '0';
      return this.deleteProduct(id);
    } else if (url.includes('/api/Warehouse/')) {
      return this.deleteWarehouse(url);
    }
    throw new Error(`Endpoint not found: ${url}`);
  }

  // Reset user data with full names (for testing)
  resetUserData(): void {
    const defaultUsers = [
      {
        userID: 1,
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
        userID: 2,
        username: 'pharmacist',
        password: 'pharmacist123',
        role: 'Pharmacist',
        firstName: 'Sarah',
        lastName: 'Johnson',
        email: 'pharmacist@pharmacy.com',
        phone: '555-0002',
        isActive: true
      },
      {
        userID: 3,
        username: 'cashier',
        password: 'cashier123',
        role: 'Cashier',
        firstName: 'Michael',
        lastName: 'Chen',
        email: 'cashier@pharmacy.com',
        phone: '555-0003',
        isActive: true
      }
    ];
    localStorage.setItem(this.USERS_KEY, JSON.stringify(defaultUsers));
    console.log('User data reset with full names');
  }
}

export const apiService = new LocalStorageService();

// Create axios-like API interface for compatibility
export const api = {
  get: async (url: string) => {
    const response = await apiService.get(url);
    return { data: response };
  },
  post: async (url: string, data: any) => {
    const response = await apiService.post(url, data);
    return { data: response };
  },
  put: async (url: string, data: any) => {
    const response = await apiService.put(url, data);
    return { data: response };
  },
  delete: async (url: string) => {
    await apiService.delete(url);
    return { data: null };
  }
}; 