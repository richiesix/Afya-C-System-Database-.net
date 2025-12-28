import { apiService } from './api';
import { Return, CreateReturnRequest, UpdateReturnRequest, ReturnReport, ReturnFilter, ReturnReason } from '../types';
import { AuditLogService } from './auditLogService';

export class ReturnService {
  private static readonly RETURNS_KEY = 'pharmacy_returns';

  // Get all returns
  static async getReturns(filter?: ReturnFilter): Promise<Return[]> {
    try {
      const returns = JSON.parse(localStorage.getItem(this.RETURNS_KEY) || '[]');
      console.log('ReturnService.getReturns - All returns from localStorage:', returns.length);

      if (!filter) {
        console.log('ReturnService.getReturns - No filter, returning all returns');
        return returns;
      }

      console.log('ReturnService.getReturns - Applying filter:', filter);

      const filteredReturns = returns.filter((ret: Return) => {
        // Date filter
        if (filter.startDate && ret.returnDate < filter.startDate) {
          console.log(`Return ${ret.id} filtered out: returnDate ${ret.returnDate} < startDate ${filter.startDate}`);
          return false;
        }
        if (filter.endDate && ret.returnDate > filter.endDate) {
          console.log(`Return ${ret.id} filtered out: returnDate ${ret.returnDate} > endDate ${filter.endDate}`);
          return false;
        }

        // Customer filter
        if (filter.customerId && ret.customerId !== filter.customerId) return false;

        // Status filter
        if (filter.status && ret.status !== filter.status) return false;

        // Product filter
        if (filter.productId) {
          const hasProduct = ret.items.some(item => item.productId === filter.productId);
          if (!hasProduct) return false;
        }

        // Reason filter
        if (filter.returnReason) {
          const hasReason = ret.items.some(item => item.returnReason === filter.returnReason);
          if (!hasReason) return false;
        }

        return true;
      }).sort((a: Return, b: Return) => new Date(b.returnDate).getTime() - new Date(a.returnDate).getTime());

      console.log('ReturnService.getReturns - Filtered returns:', filteredReturns.length);
      return filteredReturns;
    } catch (error) {
      console.error('Error fetching returns:', error);
      return [];
    }
  }

  // Get return by ID
  static async getReturn(id: string): Promise<Return | null> {
    try {
      const returns = await this.getReturns();
      return returns.find(ret => ret.id === id) || null;
    } catch (error) {
      console.error('Error fetching return:', error);
      return null;
    }
  }

  // Create new return
  static async createReturn(returnData: CreateReturnRequest): Promise<Return> {
    try {
      const returns = await this.getReturns();
      const customers = await apiService.getCustomers();
      const sales = await apiService.getSales();
      const products = await apiService.getProducts();

      const customer = customers.find((c: any) => c.id === returnData.customerId);
      const originalSale = sales.find(s => s.saleID === returnData.originalSaleId);

      if (!customer) throw new Error('Customer not found');
      if (!originalSale) throw new Error('Original sale not found');

      // Calculate refund amount
      let totalRefundAmount = 0;
      const returnItems = returnData.items.map(item => {
        const product = products.find(p => p.id === item.productId);
        if (!product) throw new Error(`Product ${item.productId} not found`);

        const itemRefundAmount = product.price * item.quantity;
        totalRefundAmount += itemRefundAmount;

        return {
          id: Math.random().toString(),
          returnId: '0', // Will be set below
          productId: item.productId,
          productName: product.name,
          quantity: item.quantity,
          originalPrice: product.price,
          returnReason: item.returnReason,
          condition: item.condition,
          notes: item.notes
        };
      });

      const newReturn: Return = {
        id: (Math.max(...returns.map(r => parseInt(r.id)), 0) + 1).toString(),
        returnNumber: `RET-${Date.now()}`,
        customerId: returnData.customerId,
        customerName: customer.name,
        originalSaleId: returnData.originalSaleId,
        returnDate: new Date().toISOString().split('T')[0],
        totalAmount: totalRefundAmount,
        refundAmount: returnData.refundMethod === 'exchange' ? 0 : totalRefundAmount,
        refundMethod: returnData.refundMethod,
        status: 'pending',
        items: returnItems.map(item => ({ ...item, returnId: (Math.max(...returns.map(r => parseInt(r.id)), 0) + 1).toString() })),
        notes: returnData.notes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      returns.push(newReturn);
      localStorage.setItem(this.RETURNS_KEY, JSON.stringify(returns));

      // Log the return creation
      await AuditLogService.logDataManagement('system', 'return', 'created', `Created return ${newReturn.returnNumber} for customer ${customer.name}`, newReturn.id.toString());

      return newReturn;
    } catch (error) {
      console.error('Error creating return:', error);
      throw error;
    }
  }

  // Update return
  static async updateReturn(id: string, updateData: UpdateReturnRequest): Promise<Return> {
    try {
      const returns = await this.getReturns();
      const returnIndex = returns.findIndex(r => r.id === id);

      if (returnIndex === -1) throw new Error('Return not found');

      const updatedReturn = {
        ...returns[returnIndex],
        ...updateData,
        updatedAt: new Date().toISOString()
      };

      returns[returnIndex] = updatedReturn;
      localStorage.setItem(this.RETURNS_KEY, JSON.stringify(returns));

      // Log the return update
      await AuditLogService.logDataManagement('system', 'return', 'updated', `Updated return ${updatedReturn.returnNumber} status to ${updateData.status}`, updatedReturn.id.toString());

      return updatedReturn;
    } catch (error) {
      console.error('Error updating return:', error);
      throw error;
    }
  }

  // Delete return
  static async deleteReturn(id: string): Promise<void> {
    try {
      const returns = await this.getReturns();
      const returnToDelete = returns.find(r => r.id === id);
      const filteredReturns = returns.filter(r => r.id !== id);
      localStorage.setItem(this.RETURNS_KEY, JSON.stringify(filteredReturns));

      // Log the return deletion
      if (returnToDelete) {
        await AuditLogService.logDataManagement('system', 'return', 'deleted', `Deleted return ${returnToDelete.returnNumber}`, returnToDelete.id.toString());
      }
    } catch (error) {
      console.error('Error deleting return:', error);
      throw error;
    }
  }

  // Process return (approve/reject)
  static async processReturn(id: string, status: 'approved' | 'rejected', processedBy: string, notes?: string): Promise<Return> {
    try {
      const returnData = await this.getReturn(id);
      if (!returnData) throw new Error('Return not found');

      const updateData: UpdateReturnRequest = {
        status,
        notes: notes || returnData.notes
      };

      if (status === 'approved') {
        updateData.refundAmount = returnData.totalAmount;
      }

      const updatedReturn = await this.updateReturn(id, updateData);

      // Update the return with processing details
      const returns = await this.getReturns();
      const returnIndex = returns.findIndex(r => r.id === id);

      if (returnIndex !== -1) {
        returns[returnIndex] = {
          ...updatedReturn,
          processedBy,
          processedDate: new Date().toISOString()
        };
        localStorage.setItem(this.RETURNS_KEY, JSON.stringify(returns));
      }

      // Log the return processing
      await AuditLogService.logDataManagement('system', 'return', 'processed', `Processed return ${returnData.returnNumber} as ${status}`, returnData.id.toString());

      return returns[returnIndex];
    } catch (error) {
      console.error('Error processing return:', error);
      throw error;
    }
  }

  // Get return statistics
  static async getReturnStats(): Promise<{
    totalReturns: number;
    pendingReturns: number;
    approvedReturns: number;
    rejectedReturns: number;
    totalRefundAmount: number;
    averageRefundAmount: number;
  }> {
    try {
      const returns = await this.getReturns();

      const totalReturns = returns.length;
      const pendingReturns = returns.filter(r => r.status === 'pending').length;
      const approvedReturns = returns.filter(r => r.status === 'approved').length;
      const rejectedReturns = returns.filter(r => r.status === 'rejected').length;
      const totalRefundAmount = returns.reduce((sum, r) => sum + r.refundAmount, 0);
      const averageRefundAmount = totalReturns > 0 ? totalRefundAmount / totalReturns : 0;

      return {
        totalReturns,
        pendingReturns,
        approvedReturns,
        rejectedReturns,
        totalRefundAmount,
        averageRefundAmount
      };
    } catch (error) {
      console.error('Error getting return stats:', error);
      return {
        totalReturns: 0,
        pendingReturns: 0,
        approvedReturns: 0,
        rejectedReturns: 0,
        totalRefundAmount: 0,
        averageRefundAmount: 0
      };
    }
  }

  // Generate return report
  static async generateReturnReport(startDate: string, endDate: string): Promise<ReturnReport> {
    try {
      console.log('ReturnService.generateReturnReport called with:', { startDate, endDate });

      const returns = await this.getReturns({ startDate, endDate });
      console.log('Filtered returns:', returns.length);

      const totalReturns = returns.length;
      const totalRefundAmount = returns.reduce((sum, r) => sum + r.refundAmount, 0);

      // Returns by reason
      const returnsByReason: Record<ReturnReason, number> = {
        defective_product: 0,
        wrong_item: 0,
        expired_product: 0,
        damaged_during_transport: 0,
        customer_change_of_mind: 0,
        allergic_reaction: 0,
        side_effects: 0,
        quality_issue: 0,
        other: 0
      };
      returns.forEach(ret => {
        ret.items.forEach(item => {
          returnsByReason[item.returnReason] = (returnsByReason[item.returnReason] || 0) + 1;
        });
      });

      // Returns by status
      const returnsByStatus: Record<string, number> = {};
      returns.forEach(ret => {
        returnsByStatus[ret.status] = (returnsByStatus[ret.status] || 0) + 1;
      });

      // Returns by customer
      const customerReturns = new Map<string, { name: string; count: number; amount: number }>();
      returns.forEach(ret => {
        const existing = customerReturns.get(ret.customerId) || { name: ret.customerName, count: 0, amount: 0 };
        customerReturns.set(ret.customerId, {
          name: ret.customerName,
          count: existing.count + 1,
          amount: existing.amount + ret.refundAmount
        });
      });

      const returnsByCustomer = Array.from(customerReturns.entries()).map(([customerId, data]) => ({
        customerId,
        customerName: data.name,
        returnCount: data.count,
        totalRefundAmount: data.amount
      }));

      // Returns by product
      const productReturns = new Map<string, { name: string; count: number; quantity: number }>();
      returns.forEach(ret => {
        ret.items.forEach(item => {
          const existing = productReturns.get(item.productId) || { name: item.productName, count: 0, quantity: 0 };
          productReturns.set(item.productId, {
            name: item.productName,
            count: existing.count + 1,
            quantity: existing.quantity + item.quantity
          });
        });
      });

      const returnsByProduct = Array.from(productReturns.entries()).map(([productId, data]) => ({
        productId,
        productName: data.name,
        returnCount: data.count,
        totalQuantity: data.quantity
      }));

      // Monthly returns
      const monthlyReturns = new Map<string, { count: number; amount: number }>();
      returns.forEach(ret => {
        const month = ret.returnDate.substring(0, 7); // YYYY-MM
        const existing = monthlyReturns.get(month) || { count: 0, amount: 0 };
        monthlyReturns.set(month, {
          count: existing.count + 1,
          amount: existing.amount + ret.refundAmount
        });
      });

      const monthlyReturnsArray = Array.from(monthlyReturns.entries()).map(([month, data]) => ({
        month,
        returnCount: data.count,
        refundAmount: data.amount
      }));

      return {
        totalReturns,
        totalRefundAmount,
        returnsByReason,
        returnsByStatus,
        returnsByCustomer,
        returnsByProduct,
        monthlyReturns: monthlyReturnsArray
      };
    } catch (error) {
      console.error('Error generating return report:', error);
      return {
        totalReturns: 0,
        totalRefundAmount: 0,
        returnsByReason: {
          defective_product: 0,
          wrong_item: 0,
          expired_product: 0,
          damaged_during_transport: 0,
          customer_change_of_mind: 0,
          allergic_reaction: 0,
          side_effects: 0,
          quality_issue: 0,
          other: 0
        },
        returnsByStatus: {},
        returnsByCustomer: [],
        returnsByProduct: [],
        monthlyReturns: []
      };
    }
  }

  // Get returns by customer
  static async getReturnsByCustomer(customerId: string): Promise<Return[]> {
    try {
      return await this.getReturns({ customerId });
    } catch (error) {
      console.error('Error fetching customer returns:', error);
      return [];
    }
  }

  // Get returns by sale
  static async getReturnsBySale(saleId: string): Promise<Return[]> {
    try {
      const returns = await this.getReturns();
      return returns.filter(r => r.originalSaleId === saleId);
    } catch (error) {
      console.error('Error fetching sale returns:', error);
      return [];
    }
  }

  // Export returns data
  static async exportReturns(filter?: ReturnFilter, format: 'json' | 'csv' = 'json'): Promise<string> {
    try {
      const returns = await this.getReturns(filter);

      if (format === 'csv') {
        const headers = ['Return ID', 'Return Number', 'Customer', 'Date', 'Status', 'Refund Amount', 'Items'];
        const rows = returns.map(ret => [
          ret.id,
          ret.returnNumber,
          ret.customerName,
          ret.returnDate,
          ret.status,
          ret.refundAmount,
          ret.items.map(item => `${item.productName} (${item.quantity})`).join('; ')
        ]);

        return [headers, ...rows].map(row => row.join(',')).join('\n');
      }

      return JSON.stringify(returns, null, 2);
    } catch (error) {
      console.error('Error exporting returns:', error);
      throw error;
    }
  }
} 