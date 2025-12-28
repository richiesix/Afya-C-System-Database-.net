import { apiService } from './api';

export interface Notification {
  notificationID: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  category: 'inventory' | 'sales' | 'financial' | 'returns' | 'system';
  userID?: number;
  productID?: number;
  saleID?: number;
  purchaseID?: number;
  returnID?: number;
  expenseID?: number;
  isRead: boolean;
  isActive: boolean;
  createdAt: string;
  readAt?: string;
  expiresAt?: string;
  productName?: string;
  saleNumber?: number;
  purchaseNumber?: number;
  returnNumber?: string;
  expenseNumber?: string;
}

export interface AlertSummary {
  lowStockCount: number;
  expiringCount: number;
  pendingReturns: number;
  pendingExpenses: number;
  unreadNotifications: number;
  totalAlerts: number;
}

export interface DashboardNotifications {
  notifications: Notification[];
  alerts: AlertSummary;
}

class NotificationService {
  // Get all notifications with optional filters
  async getNotifications(params?: {
    userId?: number;
    type?: string;
    category?: string;
    isRead?: boolean;
  }): Promise<Notification[]> {
    const queryParams = new URLSearchParams();
    if (params?.userId) queryParams.append('userId', params.userId.toString());
    if (params?.type) queryParams.append('type', params.type);
    if (params?.category) queryParams.append('category', params.category);
    if (params?.isRead !== undefined) queryParams.append('isRead', params.isRead.toString());

    const response = await apiService.get(`/notifications?${queryParams.toString()}`);
    return response.data;
  }

  // Get unread notification count
  async getUnreadCount(userId?: number): Promise<number> {
    const queryParams = userId ? `?userId=${userId}` : '';
    const response = await apiService.get(`/notifications/unread${queryParams}`);
    return response.data;
  }

  // Get specific notification
  async getNotification(id: number): Promise<Notification> {
    const response = await apiService.get(`/notifications/${id}`);
    return response.data;
  }

  // Mark notification as read
  async markAsRead(id: number): Promise<void> {
    await apiService.put(`/notifications/${id}/read`, {});
  }

  // Mark all notifications as read
  async markAllAsRead(userId?: number): Promise<void> {
    const queryParams = userId ? `?userId=${userId}` : '';
    await apiService.put(`/notifications/read-all${queryParams}`, {});
  }

  // Delete notification
  async deleteNotification(id: number): Promise<void> {
    await apiService.delete(`/notifications/${id}`);
  }

  // Generate notifications (Admin/Manager only)
  async generateNotifications(): Promise<{ message: string }> {
    const response = await apiService.post('/notifications/generate', {});
    return response.data;
  }

  // Get alerts summary
  async getAlerts(): Promise<AlertSummary> {
    const response = await apiService.get('/notifications/alerts');
    return response.data;
  }

  // Get dashboard notifications with real-time updates
  async getDashboardNotifications(): Promise<DashboardNotifications> {
    const response = await apiService.get('/notifications/dashboard');
    return response.data;
  }

  // Get dashboard notifications from dashboard endpoint
  async getDashboardNotificationsFromDashboard(): Promise<DashboardNotifications> {
    const response = await apiService.get('/dashboard/notifications');
    return response.data;
  }

  // Subscribe to real-time notifications (WebSocket simulation with polling)
  subscribeToNotifications(callback: (notifications: Notification[]) => void, interval = 30000): () => void {
    let isSubscribed = true;
    
    const pollNotifications = async () => {
      if (!isSubscribed) return;
      
      try {
        const notifications = await this.getNotifications({ isRead: false });
        callback(notifications);
      } catch (error) {
        console.error('Error polling notifications:', error);
      }
    };

    // Initial poll
    pollNotifications();
    
    // Set up polling interval
    const intervalId = setInterval(pollNotifications, interval);
    
    // Return unsubscribe function
    return () => {
      isSubscribed = false;
      clearInterval(intervalId);
    };
  }

  // Subscribe to alerts (WebSocket simulation with polling)
  subscribeToAlerts(callback: (alerts: AlertSummary) => void, interval = 60000): () => void {
    let isSubscribed = true;
    
    const pollAlerts = async () => {
      if (!isSubscribed) return;
      
      try {
        const alerts = await this.getAlerts();
        callback(alerts);
      } catch (error) {
        console.error('Error polling alerts:', error);
      }
    };

    // Initial poll
    pollAlerts();
    
    // Set up polling interval
    const intervalId = setInterval(pollAlerts, interval);
    
    // Return unsubscribe function
    return () => {
      isSubscribed = false;
      clearInterval(intervalId);
    };
  }
}

export const notificationService = new NotificationService(); 