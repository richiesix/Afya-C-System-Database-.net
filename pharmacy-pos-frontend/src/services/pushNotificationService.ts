export interface NotificationTemplate {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: any;
  actions?: NotificationAction[];
  requireInteraction?: boolean;
  silent?: boolean;
}

export interface NotificationAction {
  action: string;
  title: string;
  icon?: string;
}

export interface NotificationPermission {
  granted: boolean;
  denied: boolean;
  default: boolean;
}

export class PushNotificationService {
  private static readonly NOTIFICATION_TYPES = {
    LOW_STOCK: 'low_stock',
    EXPIRING_PRODUCT: 'expiring_product',
    SALES_UPDATE: 'sales_update',
    SYSTEM_ALERT: 'system_alert',
    INVENTORY_UPDATE: 'inventory_update',
    PURCHASE_ORDER: 'purchase_order'
  } as const;

  private static readonly DEFAULT_ICON = '/favicon.ico';
  private static readonly DEFAULT_BADGE = '/favicon.ico';

  // Check if notifications are supported
  static isSupported(): boolean {
    return 'Notification' in window && 'serviceWorker' in navigator;
  }

  // Request notification permission
  static async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) {
      return { granted: false, denied: false, default: true };
    }

    try {
      const permission = await Notification.requestPermission();
      return {
        granted: permission === 'granted',
        denied: permission === 'denied',
        default: permission === 'default'
      };
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return { granted: false, denied: false, default: true };
    }
  }

  // Get current permission status
  static getPermissionStatus(): NotificationPermission {
    if (!this.isSupported()) {
      return { granted: false, denied: false, default: true };
    }

    const permission = Notification.permission;
    return {
      granted: permission === 'granted',
      denied: permission === 'denied',
      default: permission === 'default'
    };
  }

  // Show a notification
  static async showNotification(template: NotificationTemplate): Promise<Notification | null> {
    if (!this.isSupported() || !this.getPermissionStatus().granted) {
      console.warn('Notifications not supported or permission not granted');
      return null;
    }

    try {
      const notificationOptions: NotificationOptions = {
        body: template.body,
        icon: template.icon || this.DEFAULT_ICON,
        badge: template.badge || this.DEFAULT_BADGE,
        tag: template.tag,
        data: template.data,
        requireInteraction: template.requireInteraction || false,
        silent: template.silent || false
      };

      const notification = new Notification(template.title, notificationOptions);

      // Add click handler
      notification.onclick = (event) => {
        event.preventDefault();
        this.handleNotificationClick(notification);
      };

      return notification;
    } catch (error) {
      console.error('Error showing notification:', error);
      return null;
    }
  }

  // Notification templates for different types
  static getLowStockTemplate(product: any): NotificationTemplate {
    return {
      title: 'Low Stock Alert',
      body: `${product.name} is running low (${product.quantity} remaining)`,
      tag: this.NOTIFICATION_TYPES.LOW_STOCK,
      data: { productId: product.id, type: 'low_stock' },
      requireInteraction: true,
      actions: [
        {
          action: 'view',
          title: 'View Product',
          icon: '/icons/view.png'
        },
        {
          action: 'order',
          title: 'Order More',
          icon: '/icons/order.png'
        }
      ]
    };
  }

  static getExpiringProductTemplate(product: any): NotificationTemplate {
    const daysUntilExpiry = Math.ceil((new Date(product.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    
    return {
      title: 'Product Expiring Soon',
      body: `${product.name} expires in ${daysUntilExpiry} days`,
      tag: this.NOTIFICATION_TYPES.EXPIRING_PRODUCT,
      data: { productId: product.id, type: 'expiring_product', daysUntilExpiry },
      requireInteraction: true,
      actions: [
        {
          action: 'view',
          title: 'View Product',
          icon: '/icons/view.png'
        },
        {
          action: 'discount',
          title: 'Apply Discount',
          icon: '/icons/discount.png'
        }
      ]
    };
  }

  static getSalesUpdateTemplate(sale: any): NotificationTemplate {
    return {
      title: 'New Sale Completed',
      body: `Sale #${sale.saleID} - $${sale.totalAmount.toFixed(2)}`,
      tag: this.NOTIFICATION_TYPES.SALES_UPDATE,
      data: { saleId: sale.saleID, type: 'sales_update' },
      requireInteraction: false
    };
  }

  static getSystemAlertTemplate(alert: any): NotificationTemplate {
    return {
      title: 'System Alert',
      body: alert.message,
      tag: this.NOTIFICATION_TYPES.SYSTEM_ALERT,
      data: { alertId: alert.id, type: 'system_alert' },
      requireInteraction: alert.priority === 'high'
    };
  }

  static getInventoryUpdateTemplate(update: any): NotificationTemplate {
    return {
      title: 'Inventory Updated',
      body: `${update.productName} quantity updated to ${update.newQuantity}`,
      tag: this.NOTIFICATION_TYPES.INVENTORY_UPDATE,
      data: { productId: update.productId, type: 'inventory_update' },
      requireInteraction: false
    };
  }

  static getPurchaseOrderTemplate(order: any): NotificationTemplate {
    return {
      title: 'Purchase Order Received',
      body: `Order #${order.orderId} from ${order.supplierName}`,
      tag: this.NOTIFICATION_TYPES.PURCHASE_ORDER,
      data: { orderId: order.orderId, type: 'purchase_order' },
      requireInteraction: true,
      actions: [
        {
          action: 'view',
          title: 'View Order',
          icon: '/icons/view.png'
        },
        {
          action: 'approve',
          title: 'Approve',
          icon: '/icons/approve.png'
        }
      ]
    };
  }

  // Handle notification click
  private static handleNotificationClick(notification: Notification): void {
    const data = notification.data;
    
    if (!data) return;

    // Close the notification
    notification.close();

    // Navigate based on notification type
    switch (data.type) {
      case 'low_stock':
      case 'expiring_product':
        window.focus();
        window.location.href = `/inventory?product=${data.productId}`;
        break;
      case 'sales_update':
        window.focus();
        window.location.href = `/sales`;
        break;
      case 'inventory_update':
        window.focus();
        window.location.href = `/inventory`;
        break;
      case 'purchase_order':
        window.focus();
        window.location.href = `/purchase`;
        break;
      case 'system_alert':
        window.focus();
        window.location.href = `/dashboard`;
        break;
    }
  }

  // Handle notification action
  private static handleNotificationAction(event: any, notification: Notification): void {
    const action = event.action;
    const data = notification.data;

    if (!data) return;

    // Close the notification
    notification.close();

    // Handle different actions
    switch (action) {
      case 'view':
        this.handleNotificationClick(notification);
        break;
      case 'order':
        window.focus();
        window.location.href = `/purchase?product=${data.productId}`;
        break;
      case 'discount':
        window.focus();
        window.location.href = `/inventory?product=${data.productId}&action=discount`;
        break;
      case 'approve':
        window.focus();
        window.location.href = `/purchase?order=${data.orderId}&action=approve`;
        break;
    }
  }

  // Show multiple notifications
  static async showMultipleNotifications(templates: NotificationTemplate[]): Promise<Notification[]> {
    const notifications: Notification[] = [];
    
    for (const template of templates) {
      const notification = await this.showNotification(template);
      if (notification) {
        notifications.push(notification);
      }
    }

    return notifications;
  }

  // Clear all notifications
  static clearAllNotifications(): void {
    if ('getNotifications' in navigator.serviceWorker) {
      (navigator.serviceWorker as any).getNotifications().then((notifications: any[]) => {
        notifications.forEach((notification: any) => notification.close());
      });
    }
  }

  // Schedule a notification for later
  static scheduleNotification(template: NotificationTemplate, delay: number): void {
    setTimeout(() => {
      this.showNotification(template);
    }, delay);
  }

  // Check if user has enabled notifications for specific types
  static isNotificationEnabled(type: string): boolean {
    const preferences = JSON.parse(localStorage.getItem('user_preferences') || '{}');
    const notificationSettings = preferences.notifications || {};
    
    switch (type) {
      case 'low_stock':
        return notificationSettings.lowStock !== false;
      case 'expiring_product':
        return notificationSettings.expiringProducts !== false;
      case 'sales_update':
        return notificationSettings.salesReports !== false;
      default:
        return true;
    }
  }

  // Show notification only if enabled for that type
  static async showNotificationIfEnabled(template: NotificationTemplate): Promise<Notification | null> {
    const type = template.data?.type;
    
    if (type && !this.isNotificationEnabled(type)) {
      return null;
    }

    return this.showNotification(template);
  }

  // Test notification
  static async testNotification(): Promise<Notification | null> {
    const template: NotificationTemplate = {
      title: 'Test Notification',
      body: 'This is a test notification from Afya Club POS',
      tag: 'test',
      data: { type: 'test' },
      requireInteraction: false
    };

    return this.showNotification(template);
  }
} 