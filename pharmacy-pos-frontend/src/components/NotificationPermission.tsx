import React, { useState, useEffect, useCallback } from 'react';
import { PushNotificationService } from '../services/pushNotificationService';
import type { NotificationPermission as NotificationPermissionType } from '../services/pushNotificationService';

interface NotificationPermissionProps {
  onPermissionChange?: (permission: NotificationPermissionType) => void;
  showTestButton?: boolean;
}

const NotificationPermission: React.FC<NotificationPermissionProps> = ({
  onPermissionChange,
  showTestButton = false
}) => {
  const [permission, setPermission] = useState<NotificationPermissionType>({ granted: false, denied: false, default: true });
  const [isLoading, setIsLoading] = useState(false);
  const [showBanner, setShowBanner] = useState(false);

  const checkPermissionStatus = useCallback(() => {
    const status = PushNotificationService.getPermissionStatus();
    setPermission(status);
    
    // Show banner if permission is default (not yet requested)
    setShowBanner(status.default);
    
    if (onPermissionChange) {
      onPermissionChange(status);
    }
  }, [onPermissionChange]);

  useEffect(() => {
    checkPermissionStatus();
  }, [checkPermissionStatus]);

  const handleRequestPermission = async () => {
    setIsLoading(true);
    try {
      const newPermission = await PushNotificationService.requestPermission();
      setPermission(newPermission);
      setShowBanner(false);
      
      if (onPermissionChange) {
        onPermissionChange(newPermission);
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestNotification = async () => {
    setIsLoading(true);
    try {
      await PushNotificationService.testNotification();
    } catch (error) {
      console.error('Error testing notification:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
  };

  if (!PushNotificationService.isSupported()) {
    return null; // Don't show anything if notifications aren't supported
  }

  if (permission.denied) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">
              Notifications Disabled
            </h3>
            <div className="mt-2 text-sm text-red-700">
              <p>
                You have denied notification permissions. To receive important alerts about low stock, 
                expiring products, and sales updates, please enable notifications in your browser settings.
              </p>
            </div>
            <div className="mt-4">
              <button
                type="button"
                onClick={handleRequestPermission}
                disabled={isLoading}
                className="bg-red-100 text-red-800 px-3 py-2 rounded-md text-sm font-medium hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
              >
                {isLoading ? 'Requesting...' : 'Try Again'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (permission.granted) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-green-800">
              Notifications Enabled
            </h3>
            <div className="mt-2 text-sm text-green-700">
              <p>
                You'll receive notifications for important alerts like low stock, expiring products, 
                and sales updates.
              </p>
            </div>
            {showTestButton && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={handleTestNotification}
                  disabled={isLoading}
                  className="bg-green-100 text-green-800 px-3 py-2 rounded-md text-sm font-medium hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                >
                  {isLoading ? 'Sending...' : 'Test Notification'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (showBanner) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <h3 className="text-sm font-medium text-blue-800">
              Enable Notifications
            </h3>
            <div className="mt-2 text-sm text-blue-700">
              <p>
                Get notified about important alerts like low stock, expiring products, 
                and sales updates to stay on top of your pharmacy operations.
              </p>
            </div>
            <div className="mt-4 flex space-x-3">
              <button
                type="button"
                onClick={handleRequestPermission}
                disabled={isLoading}
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {isLoading ? 'Requesting...' : 'Enable Notifications'}
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="bg-blue-100 text-blue-800 px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Dismiss
              </button>
            </div>
          </div>
          <div className="ml-auto pl-3">
            <div className="-mx-1.5 -my-1.5">
              <button
                type="button"
                onClick={handleDismiss}
                className="inline-flex bg-blue-50 rounded-md p-1.5 text-blue-500 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <span className="sr-only">Dismiss</span>
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default NotificationPermission; 