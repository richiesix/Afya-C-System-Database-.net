import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { notificationService, Notification, AlertSummary } from '../services/notificationService';

// Use a simple SVG for the bell icon to avoid missing module issues and ensure palette compliance
const BellIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    viewBox="0 0 24 24"
    aria-hidden="true"
    style={{ color: '#1e293b' }} // navy/slate/blue-gray
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0a3 3 0 01-6 0m6 0H9"
    />
  </svg>
);

const NotificationBell: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [alerts, setAlerts] = useState<AlertSummary | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      loadNotifications();
      loadAlerts();

      // Subscribe to real-time notifications
      const unsubscribeNotifications = notificationService.subscribeToNotifications(
        (newNotifications) => {
          setNotifications(newNotifications);
          setUnreadCount(newNotifications.length);
        },
        30000 // Poll every 30 seconds
      );

      // Subscribe to real-time alerts
      const unsubscribeAlerts = notificationService.subscribeToAlerts(
        (newAlerts) => {
          setAlerts(newAlerts);
        },
        60000 // Poll every minute
      );

      return () => {
        unsubscribeNotifications();
        unsubscribeAlerts();
      };
    }
  }, [user]);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const unreadNotifications = await notificationService.getNotifications({ isRead: false });
      setNotifications(unreadNotifications);
      setUnreadCount(unreadNotifications.length);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAlerts = async () => {
    try {
      const alertSummary = await notificationService.getAlerts();
      setAlerts(alertSummary);
    } catch (error) {
      console.error('Error loading alerts:', error);
    }
  };

  const markAsRead = async (notificationId: number) => {
    try {
      await notificationService.markAsRead(notificationId);
      await loadNotifications();
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead(user?.userID ? parseInt(user.userID) : undefined);
      await loadNotifications();
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'warning':
        return '⚠️';
      case 'error':
        return '🚨';
      case 'success':
        return '✅';
      case 'info':
        return 'ℹ️';
      default:
        return '🔔';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'warning':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'error':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'success':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'info':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'inventory':
        return '📦';
      case 'sales':
        return '💰';
      case 'financial':
        return '💳';
      case 'returns':
        return '🔄';
      case 'system':
        return '⚙️';
      default:
        return '📢';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const totalAlerts = alerts?.totalAlerts || 0;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors duration-200"
        aria-label="Notifications"
      >
        <BellIcon className="h-6 w-6" />
        {(unreadCount > 0 || totalAlerts > 0) && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
            {unreadCount + totalAlerts > 99 ? '99+' : unreadCount + totalAlerts}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-96 overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Notifications & Alerts</h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  Mark all as read
                </button>
              )}
            </div>

            {/* Alert Summary */}
            {alerts && totalAlerts > 0 && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-red-800">Active Alerts:</span>
                  <span className="text-red-600">{totalAlerts}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                  {alerts.lowStockCount > 0 && (
                    <div className="text-orange-600">📦 {alerts.lowStockCount} Low Stock</div>
                  )}
                  {alerts.expiringCount > 0 && (
                    <div className="text-red-600">⚠️ {alerts.expiringCount} Expiring</div>
                  )}
                  {alerts.pendingReturns > 0 && (
                    <div className="text-blue-600">🔄 {alerts.pendingReturns} Pending Returns</div>
                  )}
                  {alerts.pendingExpenses > 0 && (
                    <div className="text-purple-600">💳 {alerts.pendingExpenses} Pending Expenses</div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="p-2">
            {loading ? (
              <div className="text-center py-8 text-gray-500">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-sm mt-2">Loading notifications...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">🔔</div>
                <p className="text-sm">No unread notifications</p>
              </div>
            ) : (
              <div className="space-y-2">
                {notifications.slice(0, 10).map((notification) => (
                  <div
                    key={notification.notificationID}
                    className={`p-3 rounded-lg border transition-colors duration-200 cursor-pointer hover:bg-gray-50 ${notification.isRead ? 'opacity-75' : ''
                      } ${getNotificationColor(notification.type)}`}
                    onClick={() => markAsRead(notification.notificationID)}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="text-lg">{getNotificationIcon(notification.type)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {notification.title}
                          </p>
                          <span className="text-xs text-gray-400">
                            {getCategoryIcon(notification.category)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-2">
                          {formatTimeAgo(notification.createdAt)}
                        </p>
                      </div>
                      {!notification.isRead && (
                        <div className="w-2 h-2 bg-red-500 rounded-full flex-shrink-0 mt-1"></div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {notifications.length > 10 && (
            <div className="p-3 border-t border-gray-200">
              <button className="w-full text-sm text-blue-600 hover:text-blue-800 font-medium">
                View all notifications
              </button>
            </div>
          )}
        </div>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default NotificationBell; 