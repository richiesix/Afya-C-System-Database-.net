export interface AuditLogEntry {
  id: string;
  timestamp: Date;
  userId: string;
  username: string;
  fullName?: string;
  action: string;
  category: AuditCategory;
  level: AuditLevel;
  details: string;
  resourceType?: string;
  resourceId?: string;
  oldValue?: any;
  newValue?: any;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  metadata?: Record<string, any>;
  module?: string;
  subCategory?: string;
  impact?: 'low' | 'medium' | 'high' | 'critical';
  affectedItems?: number;
  monetaryValue?: number;
  location?: string;
  deviceInfo?: string;
}

export const AuditCategory = {
  AUTHENTICATION: 'authentication',
  INVENTORY: 'inventory',
  SALES: 'sales',
  PURCHASES: 'purchases',
  RETURNS: 'returns',
  REPORTS: 'reports',
  SETTINGS: 'settings',
  SECURITY: 'security',
  SYSTEM: 'system',
  USER_MANAGEMENT: 'user_management',
  DATA_EXPORT: 'data_export',
  DATA_IMPORT: 'data_import',
  CUSTOMER_MANAGEMENT: 'customer_management',
  SUPPLIER_MANAGEMENT: 'supplier_management',
  FINANCIAL: 'financial',
  ANALYTICS: 'analytics',
  NOTIFICATIONS: 'notifications',
  BACKUP_RESTORE: 'backup_restore'
} as const;

export const AuditLevel = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical'
} as const;

export type AuditCategory = typeof AuditCategory[keyof typeof AuditCategory];
export type AuditLevel = typeof AuditLevel[keyof typeof AuditLevel];

export interface AuditLogFilter {
  startDate?: Date;
  endDate?: Date;
  userId?: string;
  username?: string;
  category?: AuditCategory;
  level?: AuditLevel;
  action?: string;
  resourceType?: string;
  module?: string;
  subCategory?: string;
  impact?: 'low' | 'medium' | 'high' | 'critical';
  limit?: number;
  offset?: number;
}

export interface AuditLogStats {
  totalEntries: number;
  entriesByCategory: Record<AuditCategory, number>;
  entriesByLevel: Record<AuditLevel, number>;
  entriesByUser: Record<string, number>;
  entriesByModule: Record<string, number>;
  entriesByImpact: Record<string, number>;
  recentActivity: AuditLogEntry[];
  inventoryChanges: {
    total: number;
    additions: number;
    reductions: number;
    adjustments: number;
    value: number;
  };
  salesActivity: {
    total: number;
    completed: number;
    cancelled: number;
    value: number;
  };
  userActivity: {
    total: number;
    logins: number;
    actions: number;
    errors: number;
  };
}

export class AuditLogService {
  private static readonly STORAGE_KEY = 'audit_logs';
  private static readonly MAX_LOCAL_LOGS = 2000;

  // Helper function to get user full name
  private static getUserFullName(userId: string, username: string): string {
    try {
      const users = JSON.parse(localStorage.getItem('pharmacy_users') || '[]');
      const user = users.find((u: any) => u.userID.toString() === userId || u.username === username);

      if (user && user.firstName && user.lastName) {
        return `${user.firstName} ${user.lastName}`;
      } else if (user && user.firstName) {
        return user.firstName;
      } else if (user && user.lastName) {
        return user.lastName;
      }

      return username; // Fallback to username if no name found
    } catch (error) {
      console.warn('Error getting user full name:', error);
      return username; // Fallback to username
    }
  }

  // Create a new audit log entry
  static async logEntry(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): Promise<void> {
    try {
      const fullEntry: AuditLogEntry = {
        ...entry,
        id: this.generateId(),
        timestamp: new Date(),
        fullName: entry.fullName || this.getUserFullName(entry.userId, entry.username),
        metadata: {
          ...entry.metadata,
          userAgent: navigator.userAgent,
          timestamp: new Date().toISOString(),
          sessionId: this.getSessionId()
        }
      };

      // Store locally for immediate access
      this.storeLocally(fullEntry);

      // Send to backend for persistence
      await this.sendToBackend(fullEntry);
    } catch (error) {
      console.error('Error logging audit entry:', error);
      // Fallback to local storage only
      this.storeLocally({
        ...entry,
        id: this.generateId(),
        timestamp: new Date(),
        fullName: entry.fullName || this.getUserFullName(entry.userId, entry.username)
      });
    }
  }

  static async logLogin(userId: string, username: string, success: boolean, details?: string): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: success ? 'login_success' : 'login_failed',
      category: 'authentication',
      level: success ? 'info' : 'warning',
      details: details || (success ? 'User logged in successfully' : 'Login attempt failed'),
      module: 'auth',
      subCategory: 'login',
      impact: success ? 'low' : 'medium',
      metadata: { success, loginTime: new Date().toISOString() }
    });
  }

  static async logLogout(userId: string, username: string): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'logout',
      category: 'authentication',
      level: 'info',
      details: 'User logged out',
      module: 'auth',
      subCategory: 'logout',
      impact: 'low'
    });
  }

  static async logPasswordChange(userId: string, username: string, success: boolean): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'password_changed',
      category: 'security',
      level: 'info',
      details: success ? 'Password changed successfully' : 'Password change failed',
      module: 'auth',
      subCategory: 'password',
      impact: 'high',
      metadata: { success }
    });
  }

  static async logProductCreated(userId: string, username: string, product: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'product_created',
      category: 'inventory',
      level: 'info',
      details: `Product "${product.name}" created with initial stock of ${product.quantity}`,
      resourceType: 'product',
      resourceId: product.id,
      module: 'inventory',
      subCategory: 'product_management',
      impact: 'medium',
      affectedItems: 1,
      monetaryValue: product.quantity * product.unitPrice,
      newValue: product
    });
  }

  static async logProductUpdated(userId: string, username: string, product: any, oldValue: any): Promise<void> {
    const changes = this.detectChanges(oldValue, product);
    await this.logEntry({
      userId,
      username,
      action: 'product_updated',
      category: 'inventory',
      level: 'info',
      details: `Product "${product.name}" updated - Changes: ${changes.join(', ')}`,
      resourceType: 'product',
      resourceId: product.id,
      module: 'inventory',
      subCategory: 'product_management',
      impact: 'medium',
      affectedItems: 1,
      oldValue,
      newValue: product,
      metadata: { changes }
    });
  }

  static async logProductDeleted(userId: string, username: string, product: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'product_deleted',
      category: 'inventory',
      level: 'warning',
      details: `Product "${product.name}" deleted from inventory`,
      resourceType: 'product',
      resourceId: product.id,
      module: 'inventory',
      subCategory: 'product_management',
      impact: 'high',
      affectedItems: 1,
      monetaryValue: product.quantity * product.unitPrice,
      oldValue: product,
      metadata: {
        deletedAt: new Date().toISOString(),
        finalStock: product.quantity,
        finalValue: product.quantity * product.unitPrice
      }
    });
  }

  static async logStockAdjustment(userId: string, username: string, product: any, oldQuantity: number, newQuantity: number, reason: string): Promise<void> {
    const change = newQuantity - oldQuantity;
    const impact = Math.abs(change) > 50 ? 'high' : Math.abs(change) > 20 ? 'medium' : 'low';

    await this.logEntry({
      userId,
      username,
      action: 'stock_adjusted',
      category: 'inventory',
      level: 'info',
      details: `Stock adjusted for "${product.name}": ${oldQuantity} → ${newQuantity} (${change > 0 ? '+' : ''}${change}) - Reason: ${reason}`,
      resourceType: 'product',
      resourceId: product.id,
      module: 'inventory',
      subCategory: 'stock_management',
      impact,
      affectedItems: Math.abs(change),
      monetaryValue: Math.abs(change) * product.unitPrice,
      oldValue: { quantity: oldQuantity },
      newValue: { quantity: newQuantity },
      metadata: { reason, change, changeType: change > 0 ? 'addition' : 'reduction' }
    });
  }

  static async logLowStockAlert(userId: string, username: string, product: any, currentQuantity: number): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'low_stock_alert',
      category: 'inventory',
      level: 'warning',
      details: `Low stock alert for "${product.name}" - Current: ${currentQuantity}, Minimum: ${product.minimumStockLevel}`,
      resourceType: 'product',
      resourceId: product.id,
      module: 'inventory',
      subCategory: 'alerts',
      impact: 'medium',
      affectedItems: currentQuantity,
      metadata: { currentQuantity, minimumStockLevel: product.minimumStockLevel }
    });
  }

  static async logExpiryAlert(userId: string, username: string, product: any, daysUntilExpiry: number): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'expiry_alert',
      category: 'inventory',
      level: 'warning',
      details: `Expiry alert for "${product.name}" - Expires in ${daysUntilExpiry} days`,
      resourceType: 'product',
      resourceId: product.id,
      module: 'inventory',
      subCategory: 'alerts',
      impact: 'medium',
      affectedItems: product.quantity,
      metadata: { daysUntilExpiry, expiryDate: product.expiryDate }
    });
  }

  static async logSaleCreated(userId: string, username: string, sale: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'sale_created',
      category: 'sales',
      level: 'info',
      details: `Sale #${sale.saleID} created - Total: $${sale.totalAmount.toFixed(2)}, Items: ${sale.saleItems?.length || 0}`,
      resourceType: 'sale',
      resourceId: sale.saleID,
      module: 'pos',
      subCategory: 'transaction',
      impact: 'medium',
      affectedItems: sale.saleItems?.length || 0,
      monetaryValue: sale.totalAmount,
      newValue: sale,
      metadata: {
        customerId: sale.customerID,
        itemCount: sale.saleItems?.length || 0,
        discount: sale.discount || 0
      }
    });
  }

  static async logSaleCancelled(userId: string, username: string, sale: any, reason: string): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'sale_cancelled',
      category: 'sales',
      level: 'warning',
      details: `Sale #${sale.saleID} cancelled - Reason: ${reason}`,
      resourceType: 'sale',
      resourceId: sale.saleID,
      module: 'pos',
      subCategory: 'transaction',
      impact: 'high',
      affectedItems: sale.saleItems?.length || 0,
      monetaryValue: sale.totalAmount,
      oldValue: sale,
      metadata: { reason, cancelledAt: new Date().toISOString() }
    });
  }

  static async logSaleRefunded(userId: string, username: string, sale: any, refundAmount: number, reason: string): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'sale_refunded',
      category: 'sales',
      level: 'warning',
      details: `Sale #${sale.saleID} refunded - Amount: $${refundAmount.toFixed(2)}, Reason: ${reason}`,
      resourceType: 'sale',
      resourceId: sale.saleID,
      module: 'pos',
      subCategory: 'refund',
      impact: 'high',
      monetaryValue: refundAmount,
      oldValue: sale,
      metadata: { reason, refundAmount, refundedAt: new Date().toISOString() }
    });
  }

  static async logReturnCreated(userId: string, username: string, returnData: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'return_created',
      category: 'returns',
      level: 'info',
      details: `Return #${returnData.id} created for customer ${returnData.customerName} - Items: ${returnData.items?.length || 0}`,
      resourceType: 'return',
      resourceId: returnData.id,
      module: 'returns',
      subCategory: 'return_management',
      impact: 'medium',
      affectedItems: returnData.items?.length || 0,
      monetaryValue: returnData.totalAmount,
      newValue: returnData,
      metadata: {
        customerId: returnData.customerId,
        itemCount: returnData.items?.length || 0,
        refundMethod: returnData.refundMethod
      }
    });
  }

  static async logReturnProcessed(userId: string, username: string, returnData: any, status: string, notes?: string): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'return_processed',
      category: 'returns',
      level: status === 'approved' ? 'info' : 'warning',
      details: `Return #${returnData.id} ${status} - Customer: ${returnData.customerName}`,
      resourceType: 'return',
      resourceId: returnData.id,
      module: 'returns',
      subCategory: 'return_processing',
      impact: status === 'approved' ? 'high' : 'medium',
      affectedItems: returnData.items?.length || 0,
      monetaryValue: returnData.totalAmount,
      oldValue: returnData,
      metadata: {
        status,
        notes,
        processedAt: new Date().toISOString(),
        inventoryUpdated: status === 'approved'
      }
    });
  }

  static async logPurchaseCreated(userId: string, username: string, purchase: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'purchase_created',
      category: 'purchases',
      level: 'info',
      details: `Purchase order #${purchase.purchaseID} created - Total: $${purchase.totalAmount?.toFixed(2) || '0.00'}`,
      resourceType: 'purchase',
      resourceId: purchase.purchaseID,
      module: 'purchases',
      subCategory: 'order_management',
      impact: 'medium',
      affectedItems: purchase.purchaseItems?.length || 0,
      monetaryValue: purchase.totalAmount || 0,
      newValue: purchase,
      metadata: {
        supplierId: purchase.supplierId,
        itemCount: purchase.purchaseItems?.length || 0
      }
    });
  }

  static async logPurchaseReceived(userId: string, username: string, purchase: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'purchase_received',
      category: 'purchases',
      level: 'info',
      details: `Purchase order #${purchase.purchaseID} received - Inventory updated`,
      resourceType: 'purchase',
      resourceId: purchase.purchaseID,
      module: 'purchases',
      subCategory: 'receiving',
      impact: 'high',
      affectedItems: purchase.purchaseItems?.length || 0,
      monetaryValue: purchase.totalAmount || 0,
      oldValue: purchase,
      metadata: {
        receivedAt: new Date().toISOString(),
        inventoryUpdated: true
      }
    });
  }

  static async logCustomerCreated(userId: string, username: string, customer: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'customer_created',
      category: 'customer_management',
      level: 'info',
      details: `Customer "${customer.name}" created`,
      resourceType: 'customer',
      resourceId: customer.id,
      module: 'customers',
      subCategory: 'customer_management',
      impact: 'low',
      affectedItems: 1,
      newValue: customer
    });
  }

  static async logCustomerUpdated(userId: string, username: string, customer: any, oldValue: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'customer_updated',
      category: 'customer_management',
      level: 'info',
      details: `Customer "${customer.name}" updated`,
      resourceType: 'customer',
      resourceId: customer.id,
      module: 'customers',
      subCategory: 'customer_management',
      impact: 'low',
      affectedItems: 1,
      oldValue,
      newValue: customer
    });
  }

  static async logSupplierCreated(userId: string, username: string, supplier: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'supplier_created',
      category: 'supplier_management',
      level: 'info',
      details: `Supplier "${supplier.name}" created`,
      resourceType: 'supplier',
      resourceId: supplier.id,
      module: 'suppliers',
      subCategory: 'supplier_management',
      impact: 'low',
      affectedItems: 1,
      newValue: supplier
    });
  }

  static async logPaymentReceived(userId: string, username: string, amount: number, method: string, reference: string): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'payment_received',
      category: 'financial',
      level: 'info',
      details: `Payment received - Amount: $${amount.toFixed(2)}, Method: ${method}`,
      resourceType: 'payment',
      resourceId: reference,
      module: 'finance',
      subCategory: 'payments',
      impact: 'medium',
      monetaryValue: amount,
      metadata: { method, reference }
    });
  }

  static async logExpenseRecorded(userId: string, username: string, expense: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'expense_recorded',
      category: 'financial',
      level: 'info',
      details: `Expense recorded - ${expense.description}: $${expense.amount.toFixed(2)}`,
      resourceType: 'expense',
      resourceId: expense.id,
      module: 'finance',
      subCategory: 'expenses',
      impact: 'medium',
      monetaryValue: expense.amount,
      newValue: expense
    });
  }

  static async logReportGenerated(userId: string, username: string, reportType: string, parameters: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'report_generated',
      category: 'reports',
      level: 'info',
      details: `${reportType} report generated`,
      resourceType: 'report',
      resourceId: `${reportType}_${Date.now()}`,
      module: 'reports',
      subCategory: 'report_generation',
      impact: 'low',
      metadata: { reportType, parameters }
    });
  }

  static async logReportExported(userId: string, username: string, reportType: string, format: string): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'report_exported',
      category: 'reports',
      level: 'info',
      details: `${reportType} report exported as ${format}`,
      resourceType: 'report',
      resourceId: `${reportType}_export_${Date.now()}`,
      module: 'reports',
      subCategory: 'report_export',
      impact: 'low',
      metadata: { reportType, format }
    });
  }

  static async logAnalyticsViewed(userId: string, username: string, analyticsType: string, filters: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'analytics_viewed',
      category: 'analytics',
      level: 'info',
      details: `${analyticsType} analytics viewed`,
      resourceType: 'analytics',
      resourceId: `${analyticsType}_${Date.now()}`,
      module: 'analytics',
      subCategory: 'analytics_viewing',
      impact: 'low',
      metadata: { analyticsType, filters }
    });
  }

  static async logSystemBackup(userId: string, username: string, backupType: string, success: boolean): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'system_backup',
      category: 'backup_restore',
      level: success ? 'info' : 'error',
      details: `${backupType} backup ${success ? 'completed' : 'failed'}`,
      resourceType: 'backup',
      resourceId: `backup_${Date.now()}`,
      module: 'system',
      subCategory: 'backup',
      impact: 'high',
      metadata: { backupType, success }
    });
  }

  static async logDataImport(userId: string, username: string, importType: string, recordCount: number, success: boolean): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'data_import',
      category: 'data_import',
      level: success ? 'info' : 'error',
      details: `${importType} import ${success ? 'completed' : 'failed'} - ${recordCount} records`,
      resourceType: 'import',
      resourceId: `import_${Date.now()}`,
      module: 'system',
      subCategory: 'data_import',
      impact: 'high',
      affectedItems: recordCount,
      metadata: { importType, recordCount, success }
    });
  }

  static async logDataExport(userId: string, username: string, exportType: string, recordCount: number): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'data_export',
      category: 'data_export',
      level: 'info',
      details: `${exportType} export completed - ${recordCount} records`,
      resourceType: 'export',
      resourceId: `export_${Date.now()}`,
      module: 'system',
      subCategory: 'data_export',
      impact: 'medium',
      affectedItems: recordCount,
      metadata: { exportType, recordCount }
    });
  }

  static async logSecurityEvent(userId: string, username: string, action: string, details: string, level: AuditLevel = 'warning'): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action,
      category: 'security',
      level,
      details,
      module: 'security',
      subCategory: 'security_events',
      impact: level === 'critical' ? 'critical' : level === 'error' ? 'high' : 'medium',
      metadata: { securityEvent: true }
    });
  }

  static async logUnauthorizedAccess(userId: string, username: string, resource: string, action: string): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'unauthorized_access',
      category: 'security',
      level: 'warning',
      details: `Unauthorized access attempt to ${resource} - Action: ${action}`,
      resourceType: resource,
      module: 'security',
      subCategory: 'access_control',
      impact: 'high',
      metadata: { resource, attemptedAction: action }
    });
  }

  static async logUserCreated(userId: string, username: string, newUser: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'user_created',
      category: 'user_management',
      level: 'info',
      details: `User "${newUser.username}" created with role ${newUser.role}`,
      resourceType: 'user',
      resourceId: newUser.userID,
      module: 'admin',
      subCategory: 'user_management',
      impact: 'high',
      affectedItems: 1,
      newValue: newUser
    });
  }

  static async logUserUpdated(userId: string, username: string, updatedUser: any, oldValue: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'user_updated',
      category: 'user_management',
      level: 'info',
      details: `User "${updatedUser.username}" updated`,
      resourceType: 'user',
      resourceId: updatedUser.userID,
      module: 'admin',
      subCategory: 'user_management',
      impact: 'high',
      affectedItems: 1,
      oldValue,
      newValue: updatedUser
    });
  }

  static async logUserDeleted(userId: string, username: string, deletedUser: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'user_deleted',
      category: 'user_management',
      level: 'warning',
      details: `User "${deletedUser.username}" deleted`,
      resourceType: 'user',
      resourceId: deletedUser.userID,
      module: 'admin',
      subCategory: 'user_management',
      impact: 'critical',
      affectedItems: 1,
      oldValue: deletedUser
    });
  }

  static async logNotificationSent(userId: string, username: string, notificationType: string, recipient: string, success: boolean): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'notification_sent',
      category: 'notifications',
      level: success ? 'info' : 'warning',
      details: `${notificationType} notification ${success ? 'sent' : 'failed'} to ${recipient}`,
      resourceType: 'notification',
      resourceId: `notification_${Date.now()}`,
      module: 'notifications',
      subCategory: 'notification_sending',
      impact: 'low',
      metadata: { notificationType, recipient, success }
    });
  }

  static async logSettingsChanged(userId: string, username: string, setting: string, oldValue: any, newValue: any): Promise<void> {
    await this.logEntry({
      userId,
      username,
      action: 'settings_changed',
      category: 'settings',
      level: 'info',
      details: `Setting "${setting}" changed`,
      resourceType: 'setting',
      resourceId: setting,
      module: 'admin',
      subCategory: 'settings',
      impact: 'medium',
      oldValue,
      newValue,
      metadata: { setting }
    });
  }

  static async logUserManagement(userId: string, action: string, details: string, targetUserId?: number): Promise<void> {
    await this.logEntry({
      userId,
      username: 'system',
      action,
      category: 'user_management',
      level: 'info',
      details,
      module: 'admin',
      subCategory: 'user_management',
      impact: 'medium',
      metadata: { targetUserId }
    });
  }

  static async logSettingsChange(userId: string, username: string, setting: string, oldValue: any, newValue: any): Promise<void> {
    await this.logSettingsChanged(userId, username, setting, oldValue, newValue);
  }

  static async logStaffIssue(userId: string, action: string, details: string, issueId?: string): Promise<void> {
    await this.logEntry({
      userId,
      username: 'system',
      action,
      category: 'system',
      level: 'warning',
      details,
      module: 'admin',
      subCategory: 'staff_issues',
      impact: 'medium',
      metadata: { issueId }
    });
  }

  static async logDataManagement(userId: string, resourceType: string, action: string, details: string, resourceId?: string): Promise<void> {
    await this.logEntry({
      userId,
      username: 'system',
      action,
      category: 'system',
      level: 'info',
      details,
      resourceType,
      resourceId,
      module: 'system',
      subCategory: 'data_management',
      impact: 'medium'
    });
  }

  static async logSystemEvent(action: string, details: string, level: AuditLevel = 'info'): Promise<void> {
    await this.logEntry({
      userId: 'system',
      username: 'system',
      action,
      category: 'system',
      level,
      details,
      module: 'system',
      subCategory: 'system_events',
      impact: level === 'critical' ? 'critical' : level === 'error' ? 'high' : 'medium'
    });
  }

  static async getAuditLogs(filter: AuditLogFilter = {}): Promise<AuditLogEntry[]> {
    try {
      // Note: Backend audit logging is not implemented yet
      // This is a placeholder for future implementation
      console.log('Getting audit logs (backend not implemented, using local storage)');

      // Uncomment when backend audit logging is implemented:
      // const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5001'}/api/audit-logs`, {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //   },
      //   body: JSON.stringify(filter)
      // });

      // if (response.ok) {
      //   return await response.json();
      // }
    } catch (error) {
      console.warn('Backend audit logs unavailable, using local storage:', error);
    }

    // Fallback to local storage (current implementation)
    return this.getLocalAuditLogs(filter);
  }

  static async getAuditLogStats(): Promise<AuditLogStats> {
    const logs = await this.getAuditLogs();

    const stats: AuditLogStats = {
      totalEntries: logs.length,
      entriesByCategory: {} as Record<AuditCategory, number>,
      entriesByLevel: {} as Record<AuditLevel, number>,
      entriesByUser: {},
      entriesByModule: {},
      entriesByImpact: {},
      recentActivity: logs.slice(-10).reverse(),
      inventoryChanges: {
        total: 0,
        additions: 0,
        reductions: 0,
        adjustments: 0,
        value: 0
      },
      salesActivity: {
        total: 0,
        completed: 0,
        cancelled: 0,
        value: 0
      },
      userActivity: {
        total: 0,
        logins: 0,
        actions: 0,
        errors: 0
      }
    };

    logs.forEach(log => {
      stats.entriesByCategory[log.category] = (stats.entriesByCategory[log.category] || 0) + 1;

      stats.entriesByLevel[log.level] = (stats.entriesByLevel[log.level] || 0) + 1;

      stats.entriesByUser[log.username] = (stats.entriesByUser[log.username] || 0) + 1;

      if (log.module) {
        stats.entriesByModule[log.module] = (stats.entriesByModule[log.module] || 0) + 1;
      }

      if (log.impact) {
        stats.entriesByImpact[log.impact] = (stats.entriesByImpact[log.impact] || 0) + 1;
      }

      if (log.category === 'inventory' && log.action === 'stock_adjusted') {
        stats.inventoryChanges.total++;
        if (log.metadata?.changeType === 'addition') {
          stats.inventoryChanges.additions++;
        } else if (log.metadata?.changeType === 'reduction') {
          stats.inventoryChanges.reductions++;
        }
        stats.inventoryChanges.adjustments++;
        stats.inventoryChanges.value += log.monetaryValue || 0;
      }

      if (log.category === 'sales') {
        stats.salesActivity.total++;
        if (log.action === 'sale_created') {
          stats.salesActivity.completed++;
          stats.salesActivity.value += log.monetaryValue || 0;
        } else if (log.action === 'sale_cancelled') {
          stats.salesActivity.cancelled++;
        }
      }

      if (log.category === 'authentication') {
        stats.userActivity.total++;
        if (log.action === 'login_success') {
          stats.userActivity.logins++;
        }
      } else if (log.level === 'error') {
        stats.userActivity.errors++;
      } else {
        stats.userActivity.actions++;
      }
    });

    return stats;
  }

  static async exportAuditLogs(filter: AuditLogFilter = {}): Promise<string> {
    const logs = await this.getAuditLogs(filter);
    return JSON.stringify(logs, null, 2);
  }

  static async clearOldLogs(daysToKeep: number = 30): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const logs = await this.getAuditLogs();
    const filteredLogs = logs.filter(log => new Date(log.timestamp) > cutoffDate);

    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filteredLogs));
  }

  private static getSampleAuditLogs(): AuditLogEntry[] {
    const now = new Date();
    return [
      {
        id: '1',
        timestamp: new Date(now.getTime() - 1000 * 60 * 5),
        userId: '1',
        username: 'admin',
        action: 'login_success',
        category: 'authentication',
        level: 'info',
        details: 'User logged in successfully',
        module: 'auth',
        subCategory: 'login',
        impact: 'low'
      },
      {
        id: '2',
        timestamp: new Date(now.getTime() - 1000 * 60 * 10),
        userId: '2',
        username: 'pharmacist',
        action: 'sale_created',
        category: 'sales',
        level: 'info',
        details: 'Sale #123 created - Total: $45.50, Items: 3',
        resourceType: 'sale',
        resourceId: '123',
        module: 'pos',
        subCategory: 'transaction',
        impact: 'medium',
        affectedItems: 3,
        monetaryValue: 45.50
      },
      {
        id: '3',
        timestamp: new Date(now.getTime() - 1000 * 60 * 15),
        userId: '1',
        username: 'admin',
        action: 'stock_adjusted',
        category: 'inventory',
        level: 'info',
        details: 'Stock adjusted for "Paracetamol 500mg": 95 → 100 (+5)',
        resourceType: 'product',
        resourceId: '1',
        module: 'inventory',
        subCategory: 'stock_management',
        impact: 'low',
        affectedItems: 5,
        monetaryValue: 2.50
      }
    ];
  }

  private static generateId(): string {
    return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private static storeLocally(entry: AuditLogEntry): void {
    try {
      const existingLogs = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '[]');
      existingLogs.push(entry);

      if (existingLogs.length > this.MAX_LOCAL_LOGS) {
        existingLogs.splice(0, existingLogs.length - this.MAX_LOCAL_LOGS);
      }

      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(existingLogs));
    } catch (error) {
      console.error('Error storing audit log locally:', error);
    }
  }

  private static async sendToBackend(entry: AuditLogEntry): Promise<void> {
    try {
      // Note: Backend audit logging is not implemented yet
      // This is a placeholder for future implementation
      console.log('Audit log entry (backend not implemented):', entry);

      // Uncomment when backend audit logging is implemented:
      // await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5001'}/api/audit-logs`, {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //   },
      //   body: JSON.stringify(entry)
      // });
    } catch (error) {
      console.warn('Failed to send audit log to backend:', error);
    }
  }

  private static getLocalAuditLogs(filter: AuditLogFilter): AuditLogEntry[] {
    try {
      const logs = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '[]');
      return this.filterLogs(logs, filter);
    } catch (error) {
      console.error('Error reading local audit logs:', error);
      return this.getSampleAuditLogs();
    }
  }

  private static filterLogs(logs: AuditLogEntry[], filter: AuditLogFilter): AuditLogEntry[] {
    return logs.filter(log => {
      if (filter.startDate && new Date(log.timestamp) < filter.startDate) return false;
      if (filter.endDate && new Date(log.timestamp) > filter.endDate) return false;
      if (filter.userId && log.userId !== filter.userId) return false;
      if (filter.username && log.username !== filter.username) return false;
      if (filter.category && log.category !== filter.category) return false;
      if (filter.level && log.level !== filter.level) return false;
      if (filter.action && log.action !== filter.action) return false;
      if (filter.resourceType && log.resourceType !== filter.resourceType) return false;
      if (filter.module && log.module !== filter.module) return false;
      if (filter.subCategory && log.subCategory !== filter.subCategory) return false;
      if (filter.impact && log.impact !== filter.impact) return false;
      return true;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  private static detectChanges(oldValue: any, newValue: any): string[] {
    const changes: string[] = [];
    if (!oldValue || !newValue) return changes;

    const fields = ['name', 'description', 'category', 'quantity', 'unitPrice', 'price', 'minimumStockLevel'];
    fields.forEach(field => {
      if (oldValue[field] !== newValue[field]) {
        changes.push(`${field}: ${oldValue[field]} → ${newValue[field]}`);
      }
    });

    return changes;
  }

  private static getSessionId(): string {
    let sessionId = sessionStorage.getItem('audit_session_id');
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('audit_session_id', sessionId);
    }
    return sessionId;
  }
} 