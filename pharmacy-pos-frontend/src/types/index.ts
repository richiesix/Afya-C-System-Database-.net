// Authentication Types
export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  Token: string;
  RefreshToken: string;
  ExpiresAt: string;
  Username: string;
  Role: string;
  UserID: number;
}

export interface User {
  password: string;
  userID: string;
  username: string;
  role: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  isActive?: boolean;
}

// Product Types
export interface Product {
  id: string;
  name: string;
  description?: string;
  category?: string;
  barcode: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  unitPrice: number;
  price: number;
  minimumStockLevel: number;
  supplierId?: string;
  createdAt: string;
  updatedAt: string;
  warehouses?: Array<{
    id: string;
    name: string;
    quantity: number;
  }>;
}

export interface CreateProductRequest {
  name: string;
  description?: string;
  category?: string;
  barcode: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  unitPrice: number;
  price: number;
  minimumStockLevel: number;
  supplierId?: string;
  warehouseId: string;
}

export interface UpdateProductRequest {
  name?: string;
  description?: string;
  barcode?: string;
  batchNo?: string;
  expiryDate?: string;
  quantity?: number;
  unitPrice?: number;
  price?: number;
  minimumStockLevel?: number;
  supplierId?: string;
  warehouseAssignments?: WarehouseAssignmentRequest[];
}

export interface WarehouseAssignmentRequest {
  warehouseItemID?: string; // null for new assignments
  warehouseID: string;
  quantity: number;
  location?: string;
  minStockLevel: number;
  maxStockLevel: number;
  reorderPoint: number;
  isDeleted: boolean;
}

// Sale Types
export interface SaleItem {
  saleItemID: string;
  productID: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Sale {
  saleID: string;
  date: string;
  totalAmount: number;
  userID: string;
  customerID?: string;
  discount: number;
  customerName?: string;
  username?: string;
  saleItems: SaleItem[];
}

export interface CreateSaleItemRequest {
  productID: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateSaleRequest {
  userID: string;
  customerID?: string | null;
  warehouseId: string;
  discount: number;
  saleItems: CreateSaleItemRequest[];
}

export interface CreateSaleDto {
  customerId?: string | null;
  warehouseId?: string;
  items: {
    productId: string;
    quantity: number;
    unitPrice: number;
    warehouseInventoryId?: string;
  }[];
  discount: number;
  paymentMethod: 'cash' | 'card' | 'mobile';
  totalAmount: number;
}

// Purchase Types
export interface PurchaseItem {
  purchaseItemID: string;
  productID: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  expiryDate: string;
  totalPrice: number;
}

export interface Purchase {
  id: string;
  purchaseID: string;
  date: string;
  supplierID: string;
  totalAmount: number;
  supplierName?: string;
  purchaseItems: PurchaseItem[];
}

export interface CreatePurchaseItemRequest {
  productID: string;
  quantity: number;
  unitPrice: number;
  expiryDate: string;
}

export interface CreatePurchaseRequest {
  supplierID: string;
  purchaseItems: CreatePurchaseItemRequest[];
}

export interface CreatePurchaseDto {
  supplierId: string;
  items: {
    productId: string;
    quantity: number;
    unitPrice: number;
    expiryDate: string;
  }[];
  totalAmount: number;
}

// Report Types
export interface DailySales {
  date: string;
  totalSales: number;
  transactionCount: number;
}

export interface TopProduct {
  productName: string;
  quantitySold: number;
  totalRevenue: number;
}

export interface SalesReport {
  startDate: string;
  endDate: string;
  totalSales: number;
  totalTransactions: number;
  averageTransactionValue: number;
  dailySales: DailySales[];
  topProducts: TopProduct[];
}

export interface LowStockProduct {
  productName: string;
  batchNo: string;
  currentStock: number;
  minimumStock: number;
  unitPrice: number;
  totalValue: number;
}

export interface ExpiringProduct {
  productName: string;
  batchNo: string;
  expiryDate: string;
  daysUntilExpiry: number;
  currentStock: number;
  unitPrice: number;
  totalValue: number;
}

export interface InventoryReport {
  totalProducts: number;
  lowStockCount: number;
  expiringCount: number;
  totalInventoryValue: number;
  lowStockProducts: LowStockProduct[];
  expiringProducts: ExpiringProduct[];
}

// Supplier and Customer Types
export interface Supplier {
  id: string;
  name: string;
  contactInfo?: string;
  email?: string;
  phone?: string;
  address?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  email?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnItem {
  id: string;
  returnId: string;
  productId: string;
  productName: string;
  quantity: number;
  originalPrice: number;
  returnReason: ReturnReason;
  condition: 'good' | 'damaged' | 'expired' | 'opened';
  notes?: string;
}

export interface Return {
  id: string;
  returnNumber: string;
  customerId: string;
  customerName: string;
  originalSaleId: string;
  returnDate: string;
  totalAmount: number;
  refundAmount: number;
  refundMethod: 'cash' | 'credit' | 'exchange';
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  items: ReturnItem[];
  notes?: string;
  processedBy?: string;
  processedDate?: string;
  createdAt: string;
  updatedAt: string;
}

export type ReturnReason =
  | 'defective_product'
  | 'wrong_item'
  | 'expired_product'
  | 'damaged_during_transport'
  | 'customer_change_of_mind'
  | 'allergic_reaction'
  | 'side_effects'
  | 'quality_issue'
  | 'other';

export interface CreateReturnRequest {
  customerId: string;
  originalSaleId: string;
  items: {
    productId: string;
    quantity: number;
    returnReason: ReturnReason;
    condition: 'good' | 'damaged' | 'expired' | 'opened';
    notes?: string;
  }[];
  refundMethod: 'cash' | 'credit' | 'exchange';
  notes?: string;
}

export interface UpdateReturnRequest {
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  refundAmount?: number;
  notes?: string;
}

export interface ReturnReport {
  totalReturns: number;
  totalRefundAmount: number;
  returnsByReason: Record<ReturnReason, number>;
  returnsByStatus: Record<string, number>;
  returnsByCustomer: Array<{
    customerId: string;
    customerName: string;
    returnCount: number;
    totalRefundAmount: number;
  }>;
  returnsByProduct: Array<{
    productId: string;
    productName: string;
    returnCount: number;
    totalQuantity: number;
  }>;
  monthlyReturns: Array<{
    month: string;
    returnCount: number;
    refundAmount: number;
  }>;
}

export interface ReturnFilter {
  startDate?: string;
  endDate?: string;
  customerId?: string;
  status?: string;
  returnReason?: ReturnReason;
  productId?: string;
}

// Warehouse Management Types
export interface Warehouse {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  phone: string;
  email: string;
  manager: string;
  capacity: number;
  status?: 'active' | 'inactive' | 'maintenance';
  createdAt: string;
  updatedAt: string;
}

export interface WarehouseInventory {
  id: string;
  warehouseId: string;
  productId: string;
  quantity: number;
  minStockLevel: number;
  maxStockLevel: number;
  reorderPoint: number;
  lastUpdated: string;
  product?: Product;
  warehouse?: Warehouse;
}

export interface CreateWarehouseRequest {
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  phone: string;
  email: string;
  manager: string;
  capacity: number;
  status?: 'active' | 'inactive' | 'maintenance';
}

export interface UpdateWarehouseRequest extends Partial<CreateWarehouseRequest> {
  status?: 'active' | 'inactive' | 'maintenance';
}

export interface WarehouseInventoryRequest {
  warehouseId: string;
  productId: string;
  quantity: number;
  minStockLevel: number;
  maxStockLevel: number;
  reorderPoint: number;
  location?: string;
}

export interface WarehouseReport {
  totalWarehouses: number;
  activeWarehouses: number;
  totalInventoryValue: number;
  lowStockItems: number;
  warehousesByStatus: Record<string, number>;
  topProductsByWarehouse: Array<{
    warehouseName: string;
    productName: string;
    quantity: number;
  }>;
  warehouseUtilization: Array<{
    warehouseName: string;
    utilizationPercentage: number;
    totalCapacity: number;
    usedCapacity: number;
  }>;
}

export interface WarehouseFilter {
  status?: string;
  city?: string;
  manager?: string;
  search?: string;
}

export interface WarehouseProduct {
  id: string;
  productId: string;
  productName: string;
  batchNo: string;
  price: number;
  unitPrice: number;
  quantity: number;
  expiryDate: string;
  warehouseId: string;
  warehouseName: string;
  location: string;
  category: string;
  isLowStock: boolean;
  daysUntilExpiry: number;
}

// Interface for managing warehouse assignments in Edit Product form
export interface ProductWarehouseAssignment {
  id?: string; // Optional for new assignments
  warehouseId: string;
  warehouseName: string;
  quantity: number;
  expiryDate: string;
  batchNo: string;
  location?: string;
  minStockLevel: number;
  maxStockLevel: number;
  reorderPoint: number;
  isNew?: boolean; // Flag for new assignments
  isDeleted?: boolean; // Flag for deleted assignments
}

// Enhanced interface for edit product with warehouse assignments
export interface EditProductWithWarehouses {
  product: Product;
  warehouseAssignments: ProductWarehouseAssignment[];
} 