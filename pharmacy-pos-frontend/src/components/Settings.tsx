import React, { useState, useEffect } from 'react';
import { useAccessibility } from '../hooks/useAccessibility';
import AccessibleButton from './AccessibleButton';
import NotificationPermission from './NotificationPermission';
import { UserPreferencesService, UserPreferences } from '../services/userPreferencesService';
import { PushNotificationService } from '../services/pushNotificationService';
import { AuditLogService } from '../services/auditLogService';
import { DataBackupService, BackupConfig } from '../services/dataBackupService';
import { useAuth } from '../contexts/AuthContext';


const Settings: React.FC = () => {
  const { announceSuccess, announceError } = useAccessibility();
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<UserPreferences>(UserPreferencesService.getPreferences());
  const [backupConfig, setBackupConfig] = useState<BackupConfig>(DataBackupService.getBackupConfig());
  const [isLoading, setIsLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<'general' | 'notifications' | 'display' | 'security' | 'accessibility' | 'backup'>('general');

  useEffect(() => {
    // Apply current preferences on mount
    UserPreferencesService.applyTheme(preferences.theme);
    UserPreferencesService.applyAccessibilitySettings(preferences.accessibility);
  }, [preferences.accessibility, preferences.theme]);

  const handlePreferenceChange = async <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    const oldValue = preferences[key];
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);
    UserPreferencesService.savePreferences(updated);
    announceSuccess('Setting updated');
    
    // Log settings change
    if (user) {
      await AuditLogService.logSettingsChanged(
        user.userID.toString(),
        user.username,
        key,
        oldValue,
        value
      );
    }
  };

  const handleNestedPreferenceChange = async (
    section: keyof UserPreferences,
    key: string,
    value: any
  ) => {
    const sectionData = preferences[section] as Record<string, any>;
    const oldValue = sectionData[key];
    const updatedSection = { ...sectionData, [key]: value };
    const updated = { ...preferences, [section]: updatedSection };
    setPreferences(updated);
    UserPreferencesService.savePreferences(updated);
    announceSuccess('Setting updated');
    
    // Log settings change
    if (user) {
      await AuditLogService.logSettingsChanged(
        user.userID.toString(),
        user.username,
        `${section}.${key}`,
        oldValue,
        value
      );
    }
  };

  const handleResetSettings = async () => {
    setIsLoading(true);
    try {
      const oldPreferences = preferences;
      UserPreferencesService.resetPreferences();
      setPreferences(UserPreferencesService.getPreferences());
      announceSuccess('Settings reset to defaults');
      
      // Log settings reset
      if (user) {
        await AuditLogService.logSettingsChanged(
          user.userID.toString(),
          user.username,
          'all_settings',
          oldPreferences,
          UserPreferencesService.getPreferences()
        );
      }
    } catch (error) {
      announceError('Failed to reset settings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportSettings = async () => {
    try {
      const settingsJson = UserPreferencesService.exportPreferences();
      const blob = new Blob([settingsJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pharmacy-settings.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      announceSuccess('Settings exported successfully');
      
      // Log data export
      if (user) {
        await AuditLogService.logDataExport(
          user.userID.toString(),
          user.username,
          'settings',
          Object.keys(preferences).length
        );
      }
    } catch (error) {
      announceError('Failed to export settings');
    }
  };

  const handleImportSettings = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const settingsJson = e.target?.result as string;
          const success = UserPreferencesService.importPreferences(settingsJson);
          if (success) {
            const newPreferences = UserPreferencesService.getPreferences();
            setPreferences(newPreferences);
            announceSuccess('Settings imported successfully');
            
            // Log data import
            if (user) {
              await AuditLogService.logDataImport(
                user.userID.toString(),
                user.username,
                'settings',
                Object.keys(newPreferences).length,
                true
              );
            }
          } else {
            announceError('Invalid settings file');
            
            // Log failed import
            if (user) {
              await AuditLogService.logDataImport(
                user.userID.toString(),
                user.username,
                'settings',
                0,
                false
              );
            }
          }
        } catch (error) {
          announceError('Failed to import settings');
          
          // Log failed import
          if (user) {
            await AuditLogService.logDataImport(
              user.userID.toString(),
              user.username,
              'settings',
              0,
              false
            );
          }
        }
      };
      reader.readAsText(file);
    }
  };

  const handleBackupConfigChange = async (key: keyof BackupConfig, value: any) => {
    const oldValue = backupConfig[key];
    const updated = { ...backupConfig, [key]: value };
    setBackupConfig(updated);
    DataBackupService.saveBackupConfig(updated);
    announceSuccess('Backup setting updated');
    
    // Log backup config change
    if (user) {
      await AuditLogService.logSettingsChanged(
        user.userID.toString(),
        user.username,
        `backup.${key}`,
        oldValue,
        value
      );
    }
  };

  const sections = [
    { id: 'general', label: 'General', icon: '⚙️' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'display', label: 'Display', icon: '🖥️' },
    { id: 'security', label: 'Security', icon: '🔒' },
    { id: 'accessibility', label: 'Accessibility', icon: '♿' },
    { id: 'backup', label: 'Backup', icon: '💾' }
  ] as const;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Customize your application preferences and system settings</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Settings</h2>
              </div>
              <nav className="p-2">
                {[
                  { id: 'general', label: 'General', icon: '⚙️' },
                  { id: 'notifications', label: 'Notifications', icon: '🔔' },
                  { id: 'display', label: 'Display', icon: '🎨' },
                  { id: 'security', label: 'Security', icon: '🔒' },
                  { id: 'accessibility', label: 'Accessibility', icon: '♿' },
                  { id: 'backup', label: 'Backup & Restore', icon: '💾' }
                ].map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id as any)}
                    className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                      activeSection === section.id
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <span className="mr-3">{section.icon}</span>
                    {section.label}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
              <div className="p-6">
                {/* General Settings */}
                {activeSection === 'general' && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">General Settings</h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Language</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Select your preferred language</p>
                        </div>
                        <select
                          value={preferences.language}
                          onChange={(e) => handlePreferenceChange('language', e.target.value as 'en' | 'fr')}
                          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="en">English</option>
                          <option value="fr">French</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Notifications Settings */}
                {activeSection === 'notifications' && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Notification Settings</h3>
                    
                    <NotificationPermission />
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Email Notifications</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Receive notifications via email</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={preferences.notifications.email}
                            onChange={(e) => handleNestedPreferenceChange('notifications', 'email', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Push Notifications</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Receive browser push notifications</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={preferences.notifications.push}
                            onChange={(e) => handleNestedPreferenceChange('notifications', 'push', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Low Stock Alerts</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Get notified when products are low in stock</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={preferences.notifications.lowStock}
                            onChange={(e) => handleNestedPreferenceChange('notifications', 'lowStock', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* Display Settings */}
                {activeSection === 'display' && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Display Settings</h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Theme</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Choose your preferred theme</p>
                        </div>
                        <select
                          value={preferences.theme}
                          onChange={(e) => handlePreferenceChange('theme', e.target.value as 'light' | 'dark' | 'auto')}
                          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="light">Light</option>
                          <option value="dark">Dark</option>
                          <option value="auto">Auto</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Compact Mode</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Use compact layout for more content</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={preferences.display.compactMode}
                            onChange={(e) => handleNestedPreferenceChange('display', 'compactMode', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* Security Settings */}
                {activeSection === 'security' && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Security Settings</h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Session Timeout</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Set automatic logout time</p>
                        </div>
                        <select
                          value={preferences.security.sessionTimeout}
                          onChange={(e) => handleNestedPreferenceChange('security', 'sessionTimeout', parseInt(e.target.value))}
                          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        >
                          <option value={15}>15 minutes</option>
                          <option value={30}>30 minutes</option>
                          <option value={60}>1 hour</option>
                          <option value={120}>2 hours</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Two-Factor Authentication</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Add extra security to your account</p>
                        </div>
                        <AccessibleButton
                          variant="secondary"
                          size="sm"
                          aria-label="Enable two-factor authentication"
                        >
                          Enable 2FA
                        </AccessibleButton>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Password Policy</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Configure password requirements</p>
                        </div>
                        <AccessibleButton
                          variant="secondary"
                          size="sm"
                          aria-label="Configure password policy"
                        >
                          Configure
                        </AccessibleButton>
                      </div>
                    </div>
                  </div>
                )}

                {/* Accessibility Settings */}
                {activeSection === 'accessibility' && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Accessibility Settings</h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">High Contrast</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Increase contrast for better visibility</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={preferences.accessibility.highContrast}
                            onChange={(e) => handleNestedPreferenceChange('accessibility', 'highContrast', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Screen Reader Support</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Enable enhanced screen reader support</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={preferences.accessibility.screenReader}
                            onChange={(e) => handleNestedPreferenceChange('accessibility', 'screenReader', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Keyboard Navigation</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Enable enhanced keyboard navigation</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={preferences.accessibility.keyboardNav}
                            onChange={(e) => handleNestedPreferenceChange('accessibility', 'keyboardNav', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* Backup & Restore Settings */}
                {activeSection === 'backup' && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Backup & Restore</h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Auto Backup</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Automatically backup data</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={backupConfig.autoBackup}
                            onChange={(e) => handleBackupConfigChange('autoBackup', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Backup Frequency</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">How often to create backups</p>
                        </div>
                        <select
                          value={backupConfig.backupInterval === 24 ? 'daily' : backupConfig.backupInterval === 168 ? 'weekly' : 'monthly'}
                          onChange={(e) => {
                            const interval = e.target.value === 'daily' ? 24 : e.target.value === 'weekly' ? 168 : 720;
                            handleBackupConfigChange('backupInterval', interval);
                          }}
                          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">Retention Period</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">How long to keep backups</p>
                        </div>
                        <select
                          value={backupConfig.retentionDays}
                          onChange={(e) => handleBackupConfigChange('retentionDays', parseInt(e.target.value))}
                          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        >
                          <option value={7}>7 days</option>
                          <option value={30}>30 days</option>
                          <option value={90}>90 days</option>
                          <option value={365}>1 year</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex space-x-4">
                      <AccessibleButton
                        onClick={handleExportSettings}
                        variant="secondary"
                        aria-label="Export settings"
                      >
                        Export Settings
                      </AccessibleButton>
                      
                      <label className="cursor-pointer">
                        <input
                          type="file"
                          accept=".json"
                          onChange={handleImportSettings}
                          className="hidden"
                        />
                        <AccessibleButton
                          variant="secondary"
                          aria-label="Import settings"
                        >
                          Import Settings
                        </AccessibleButton>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex justify-between">
              <AccessibleButton
                onClick={handleResetSettings}
                variant="danger"
                loading={isLoading}
                aria-label="Reset all settings to defaults"
              >
                Reset to Defaults
              </AccessibleButton>
            </div>
          </div>
        </div>
      </div>
  );
};

export default Settings; 