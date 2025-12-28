import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { User } from '../types';
import AccessibleButton from './AccessibleButton';
import ResponsiveLayout from './ResponsiveLayout';
import { AuditLogService } from '../services/auditLogService';
import { apiService } from '../services/api';
import { DataBackupService, BackupMetadata, BackupConfig, BackupType, BackupStats, RestoreOptions } from '../services/dataBackupService';
import { useAccessibility } from '../hooks/useAccessibility';
import { warehouseService } from '../services/warehouseService';

interface UserManagementData {
  users: User[];
  selectedUser: User | null;
  showUserForm: boolean;
  userFormData: {
    username: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    isActive: boolean;
    permissions: string[];
  };
}

interface AccessibilitySettings {
  globalAccessibility: {
    highContrast: boolean;
    largeText: boolean;
    reducedMotion: boolean;
    screenReader: boolean;
  };
  userSpecificSettings: Map<string, any>;
}

interface StaffIssues {
  issues: Array<{
    id: string;
    type: 'performance' | 'attendance' | 'behavior' | 'training' | 'other';
    severity: 'low' | 'medium' | 'high' | 'critical';
    title: string;
    description: string;
    reportedBy: string;
    assignedTo: string;
    status: 'open' | 'in-progress' | 'resolved' | 'closed';
    createdAt: Date;
    updatedAt: Date;
    priority: number;
  }>;
  selectedIssue: any;
  showIssueForm: boolean;
}

const AdministrationPanel: React.FC = () => {
  const { user } = useAuth();
  const { announceSuccess, announceError } = useAccessibility();
  const [activeTab, setActiveTab] = useState<'users' | 'accessibility' | 'staff-issues' | 'system' | 'audit-logs' | 'warehouse' | 'backup'>('users');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // User Management State
  const [userManagement, setUserManagement] = useState<UserManagementData>({
    users: [],
    selectedUser: null,
    showUserForm: false,
    userFormData: {
      username: '',
      firstName: '',
      lastName: '',
      email: '',
      role: 'cashier',
      isActive: true,
      permissions: []
    }
  });

  // Accessibility Settings State
  const [accessibilitySettings, setAccessibilitySettings] = useState<AccessibilitySettings>({
    globalAccessibility: {
      highContrast: false,
      largeText: false,
      reducedMotion: false,
      screenReader: false
    },
    userSpecificSettings: new Map()
  });

  // Staff Issues State
  const [staffIssues, setStaffIssues] = useState<StaffIssues>({
    issues: [],
    selectedIssue: null,
    showIssueForm: false
  });

  // Backup State
  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [backupStats, setBackupStats] = useState<BackupStats | null>(null);
  const [backupConfig, setBackupConfig] = useState<BackupConfig>(DataBackupService.getBackupConfig());
  const [showCreateBackup, setShowCreateBackup] = useState(false);
  const [showRestoreBackup, setShowRestoreBackup] = useState(false);
  const [showBackupConfig, setShowBackupConfig] = useState(false);
  const [newBackupType, setNewBackupType] = useState<BackupType>('full');
  const [newBackupDescription, setNewBackupDescription] = useState('');
  const [restoreOptions, setRestoreOptions] = useState<RestoreOptions>({
    backupId: '',
    restoreTypes: ['full'],
    overwriteExisting: false,
    validateBeforeRestore: true
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // Load users, accessibility settings, and staff issues
      await Promise.all([
        loadUsers(),
        loadAccessibilitySettings(),
        loadStaffIssues()
      ]);
    } catch (error) {
      console.error('Error loading administration data:', error);
      setMessage('Error loading administration data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role?.toLowerCase() === 'admin') {
      loadData();
    }
  }, [user, loadData]);

  const loadUsers = async () => {
    try {
      const users = JSON.parse(localStorage.getItem('pharmacy_users') || '[]');
      setUserManagement(prev => ({ ...prev, users }));
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const loadAccessibilitySettings = async () => {
    try {
      const settings = JSON.parse(localStorage.getItem('accessibility_settings') || '{}');
      // Ensure we have the proper structure with default values
      const defaultSettings = {
        globalAccessibility: {
          highContrast: false,
          largeText: false,
          reducedMotion: false,
          screenReader: false
        },
        userSpecificSettings: new Map()
      };

      const mergedSettings = {
        ...defaultSettings,
        ...settings,
        globalAccessibility: {
          ...defaultSettings.globalAccessibility,
          ...(settings.globalAccessibility || {})
        }
      };

      setAccessibilitySettings(mergedSettings);
    } catch (error) {
      console.error('Error loading accessibility settings:', error);
      // Set default settings if there's an error
      setAccessibilitySettings({
        globalAccessibility: {
          highContrast: false,
          largeText: false,
          reducedMotion: false,
          screenReader: false
        },
        userSpecificSettings: new Map()
      });
    }
  };

  const loadStaffIssues = async () => {
    try {
      const issues = JSON.parse(localStorage.getItem('staff_issues') || '[]');
      setStaffIssues(prev => ({ ...prev, issues }));
    } catch (error) {
      console.error('Error loading staff issues:', error);
    }
  };

  // User Management Functions
  const handleCreateUser = async (formData: any) => {
    setLoading(true);
    try {
      const newUser: User = {
        userID: (Math.max(...userManagement.users.map(u => parseInt(u.userID)), 0) + 1).toString(),
        username: formData.username,
        password: formData.password || 'defaultPassword',
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        role: formData.role,
        isActive: formData.isActive
      };

      const updatedUsers = [...userManagement.users, newUser];
      localStorage.setItem('pharmacy_users', JSON.stringify(updatedUsers));

      setUserManagement(prev => ({
        ...prev,
        users: updatedUsers,
        showUserForm: false,
        userFormData: {
          username: '',
          firstName: '',
          lastName: '',
          email: '',
          role: 'cashier',
          isActive: true,
          permissions: []
        }
      }));

      await AuditLogService.logUserManagement(
        String(user?.userID || ''),
        'create',
        `Created user: ${newUser.username}`,
        parseInt(newUser.userID)
      );

      setMessage('User created successfully');
    } catch (error) {
      console.error('Error creating user:', error);
      setMessage('Error creating user');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = async (userId: string, updates: Partial<User>) => {
    setLoading(true);
    try {
      const updatedUsers = userManagement.users.map(u =>
        u.userID === userId ? { ...u, ...updates } : u
      );

      localStorage.setItem('pharmacy_users', JSON.stringify(updatedUsers));
      setUserManagement(prev => ({ ...prev, users: updatedUsers }));

      await AuditLogService.logUserManagement(
        String(user?.userID || ''),
        'update',
        `Updated user: ${updates.username || 'unknown'}`,
        parseInt(userId)
      );

      setMessage('User updated successfully');
    } catch (error) {
      console.error('Error updating user:', error);
      setMessage('Error updating user');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    const userObj = userManagement.users.find(u => u.userID === userId) || null;
    setUserToDelete(userObj);
  };

  // Confirm deletion
  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    setLoading(true);
    try {
      const updatedUsers = userManagement.users.filter(u => u.userID !== userToDelete.userID);
      localStorage.setItem('pharmacy_users', JSON.stringify(updatedUsers));
      setUserManagement(prev => ({ ...prev, users: updatedUsers }));
      await AuditLogService.logUserManagement(
        String(user?.userID || ''),
        'delete',
        `Deleted user ID: ${userToDelete.userID}`,
        parseInt(userToDelete.userID)
      );
      setMessage('User deleted successfully');
    } catch (error) {
      console.error('Error deleting user:', error);
      setMessage('Error deleting user');
    } finally {
      setUserToDelete(null);
      setLoading(false);
    }
  };

  // Cancel deletion
  const cancelDeleteUser = () => setUserToDelete(null);

  // Accessibility Functions
  const handleUpdateGlobalAccessibility = async (settings: any) => {
    setLoading(true);
    try {
      const updatedSettings = { ...accessibilitySettings, globalAccessibility: settings };
      localStorage.setItem('accessibility_settings', JSON.stringify(updatedSettings));
      setAccessibilitySettings(updatedSettings);

      await AuditLogService.logSettingsChange(
        String(user?.userID || ''),
        user?.username || '',
        'accessibility',
        null,
        'Updated global accessibility settings'
      );

      setMessage('Accessibility settings updated successfully');
    } catch (error) {
      console.error('Error updating accessibility settings:', error);
      setMessage('Error updating accessibility settings');
    } finally {
      setLoading(false);
    }
  };

  // Staff Issues Functions
  const handleCreateIssue = async (issueData: any) => {
    setLoading(true);
    try {
      const newIssue = {
        id: Date.now().toString(),
        ...issueData,
        createdAt: new Date(),
        updatedAt: new Date(),
        status: 'open'
      };

      const updatedIssues = [...staffIssues.issues, newIssue];
      localStorage.setItem('staff_issues', JSON.stringify(updatedIssues));

      setStaffIssues(prev => ({
        ...prev,
        issues: updatedIssues,
        showIssueForm: false
      }));

      await AuditLogService.logStaffIssue(
        String(user?.userID || ''),
        'create',
        `Created staff issue: ${issueData.title}`,
        newIssue.id
      );

      setMessage('Staff issue created successfully');
    } catch (error) {
      console.error('Error creating staff issue:', error);
      setMessage('Error creating staff issue');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateIssue = async (issueId: string, updates: any) => {
    setLoading(true);
    try {
      const updatedIssues = staffIssues.issues.map(issue =>
        issue.id === issueId ? { ...issue, ...updates, updatedAt: new Date() } : issue
      );
      localStorage.setItem('staff_issues', JSON.stringify(updatedIssues));
      setStaffIssues(prev => ({ ...prev, issues: updatedIssues }));
      setMessage('Issue updated successfully');
    } catch (error) {
      console.error('Error updating issue:', error);
      setMessage('Error updating issue');
    } finally {
      setLoading(false);
    }
  };

  const handleDataReset = async () => {
    if (window.confirm('Are you sure you want to reset all data? This action cannot be undone.')) {
      try {
        localStorage.clear();
        window.location.reload();
      } catch (error) {
        console.error('Error resetting data:', error);
      }
    }
  };

  const handleBackup = async () => {
    try {
      const data = {
        users: JSON.parse(localStorage.getItem('pharmacy_users') || '[]'),
        products: JSON.parse(localStorage.getItem('products') || '[]'),
        customers: JSON.parse(localStorage.getItem('customers') || '[]'),
        suppliers: JSON.parse(localStorage.getItem('suppliers') || '[]'),
        sales: JSON.parse(localStorage.getItem('sales') || '[]'),
        purchases: JSON.parse(localStorage.getItem('purchases') || '[]'),
        warehouses: JSON.parse(localStorage.getItem('warehouses') || '[]'),
        auditLogs: JSON.parse(localStorage.getItem('audit_logs') || '[]'),
        timestamp: new Date().toISOString()
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pharmacy-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error creating backup:', error);
    }
  };

  // Backup Functions
  const loadBackupData = () => {
    const backupMetadata = DataBackupService.getBackupMetadata();
    const backupStats = DataBackupService.getBackupStats();
    setBackups(backupMetadata);
    setBackupStats(backupStats);
  };

  const handleCreateBackup = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const backup = await DataBackupService.createBackup(newBackupType, newBackupDescription);

      // Log backup creation
      await AuditLogService.logDataExport(
        user.userID.toString(),
        user.username,
        `backup_${newBackupType}`,
        backup.recordCount
      );

      announceSuccess('Backup created successfully');
      setShowCreateBackup(false);
      setNewBackupDescription('');
      loadBackupData();
    } catch (error) {
      console.error('Error creating backup:', error);
      announceError('Failed to create backup');
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (!user) return;

    setLoading(true);
    try {
      await DataBackupService.restoreBackup(restoreOptions);

      // Log backup restoration
      await AuditLogService.logDataImport(
        user.userID.toString(),
        user.username,
        `backup_restore`,
        restoreOptions.restoreTypes.length,
        true
      );

      announceSuccess('Backup restored successfully');
      setShowRestoreBackup(false);
      loadBackupData();
    } catch (error) {
      console.error('Error restoring backup:', error);
      announceError('Failed to restore backup');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBackup = async (backupId: string) => {
    if (!user) return;

    try {
      await DataBackupService.deleteBackup(backupId);

      // Log backup deletion
      await AuditLogService.logSecurityEvent(
        user.userID.toString(),
        user.username,
        'backup_deleted',
        `Backup ${backupId} deleted`
      );

      announceSuccess('Backup deleted successfully');
      loadBackupData();
    } catch (error) {
      console.error('Error deleting backup:', error);
      announceError('Failed to delete backup');
    }
  };

  const handleExportBackup = async (backupId: string) => {
    try {
      await DataBackupService.exportBackup(backupId);
      announceSuccess('Backup exported successfully');
    } catch (error) {
      console.error('Error exporting backup:', error);
      announceError('Failed to export backup');
    }
  };

  const handleImportBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    try {
      await DataBackupService.importBackup(file);

      // Log backup import
      await AuditLogService.logDataImport(
        user.userID.toString(),
        user.username,
        'backup_import',
        1,
        true
      );

      announceSuccess('Backup imported successfully');
      loadBackupData();
    } catch (error) {
      console.error('Error importing backup:', error);
      announceError('Failed to import backup');
    }
  };

  const handleBackupConfigSave = () => {
    DataBackupService.saveBackupConfig(backupConfig);
    announceSuccess('Backup configuration saved');
    setShowBackupConfig(false);
  };

  // Load backup data when backup tab is active
  useEffect(() => {
    if (activeTab === 'backup') {
      loadBackupData();
    }
  }, [activeTab]);

  if (user?.role?.toLowerCase() !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 dark:text-red-400 mb-4">Access Denied</h1>
          <p className="text-gray-600 dark:text-gray-400">You don't have permission to access the administration panel.</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'users', label: 'User Management', icon: '👥' },
    { id: 'accessibility', label: 'Accessibility', icon: '♿' },
    { id: 'staff-issues', label: 'Staff Issues', icon: '⚠️' },
    { id: 'system', label: 'System', icon: '⚙️' },
    { id: 'audit-logs', label: 'Audit Logs', icon: '📋' },
    { id: 'warehouse', label: 'Warehouse', icon: '🏭' },
    { id: 'backup', label: 'Backup', icon: '💾' }
  ] as const;

  return (
    <ResponsiveLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 bg-gray-50 dark:bg-gray-900 min-h-screen">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Administration Panel</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Manage users, accessibility, and staff issues</p>
        </div>

        {message && (
          <div className={`mb-4 p-4 rounded-md ${message.includes('Error') ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' : 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
            }`}>
            {message}
          </div>
        )}

        {/* Confirmation Modal */}
        {userToDelete && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Confirm Deletion</h3>
              <p className="mb-6 text-gray-700 dark:text-gray-300">Are you sure you want to delete user <span className="font-bold text-gray-900 dark:text-white">{userToDelete.username}</span>?</p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={cancelDeleteUser}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteUser}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                  disabled={loading}
                >
                  {loading ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex space-x-8 px-6" aria-label="Administration tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  aria-selected={activeTab === tab.id}
                  role="tab"
                >
                  <span className="flex items-center">
                    <span className="mr-2">{tab.icon}</span>
                    {tab.label}
                  </span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'users' && (
              <UserManagementTab
                userManagement={userManagement}
                setUserManagement={setUserManagement}
                onCreateUser={handleCreateUser}
                onUpdateUser={handleUpdateUser}
                onDeleteUser={handleDeleteUser}
                loading={loading}
              />
            )}

            {activeTab === 'accessibility' && (
              <AccessibilityTab
                accessibilitySettings={accessibilitySettings}
                onUpdateGlobalAccessibility={handleUpdateGlobalAccessibility}
                loading={loading}
              />
            )}

            {activeTab === 'staff-issues' && (
              <StaffIssuesTab
                staffIssues={staffIssues}
                setStaffIssues={setStaffIssues}
                onCreateIssue={handleCreateIssue}
                onUpdateIssue={handleUpdateIssue}
                loading={loading}
              />
            )}

            {activeTab === 'system' && (
              <SystemTab loading={loading} />
            )}

            {activeTab === 'audit-logs' && (
              <AuditLogsTab loading={loading} />
            )}

            {activeTab === 'warehouse' && (
              <WarehouseTab loading={loading} />
            )}

            {activeTab === 'backup' && (
              <BackupTab
                backups={backups}
                backupStats={backupStats}
                backupConfig={backupConfig}
                showCreateBackup={showCreateBackup}
                showRestoreBackup={showRestoreBackup}
                showBackupConfig={showBackupConfig}
                newBackupType={newBackupType}
                newBackupDescription={newBackupDescription}
                restoreOptions={restoreOptions}
                setBackups={setBackups}
                setBackupStats={setBackupStats}
                setBackupConfig={setBackupConfig}
                setShowCreateBackup={setShowCreateBackup}
                setShowRestoreBackup={setShowRestoreBackup}
                setShowBackupConfig={setShowBackupConfig}
                setNewBackupType={setNewBackupType}
                setNewBackupDescription={setNewBackupDescription}
                setRestoreOptions={setRestoreOptions}
              />
            )}
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
};

// User Management Tab Component
const UserManagementTab: React.FC<{
  userManagement: UserManagementData;
  setUserManagement: React.Dispatch<React.SetStateAction<UserManagementData>>;
  onCreateUser: (data: any) => Promise<void>;
  onUpdateUser: (id: string, data: any) => Promise<void>;
  onDeleteUser: (id: string) => Promise<void>;
  loading: boolean;
}> = ({ userManagement, setUserManagement, onCreateUser, onUpdateUser, onDeleteUser, loading }) => {
  const handleSubmit = async (formData: any) => {
    if (userManagement.selectedUser) {
      await onUpdateUser(userManagement.selectedUser.userID, formData);
      setUserManagement(prev => ({ ...prev, selectedUser: null }));
    } else {
      await onCreateUser(formData);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">User Management</h3>
        <AccessibleButton
          onClick={() => setUserManagement(prev => ({ ...prev, showUserForm: true }))}
          variant="primary"
          size="sm"
        >
          Add User
        </AccessibleButton>
      </div>

      {/* User List */}
      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
        <h4 className="font-medium text-gray-900 dark:text-white mb-4">Current Users</h4>
        <div className="space-y-3">
          {userManagement.users.map(user => (
            <div key={user.userID} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-600">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{user.firstName} {user.lastName}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{user.username} • {user.role}</p>
                <p className="text-sm text-gray-500 dark:text-gray-500">{user.email}</p>
              </div>
              <div className="flex space-x-2">
                <AccessibleButton
                  onClick={() => setUserManagement(prev => ({
                    ...prev,
                    selectedUser: user,
                    showUserForm: true,
                    userFormData: {
                      username: user.username,
                      firstName: user.firstName || '',
                      lastName: user.lastName || '',
                      email: user.email || '',
                      role: user.role,
                      isActive: user.isActive !== false,
                      permissions: []
                    }
                  }))}
                  variant="secondary"
                  size="sm"
                >
                  Edit
                </AccessibleButton>
                <AccessibleButton
                  onClick={() => onDeleteUser(user.userID)}
                  variant="danger"
                  size="sm"
                >
                  Delete
                </AccessibleButton>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* User Form */}
      {userManagement.showUserForm && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <h4 className="font-medium text-gray-900 dark:text-white mb-4">
            {userManagement.selectedUser ? 'Edit User' : 'Add New User'}
          </h4>
          <form onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            handleSubmit({
              username: formData.get('username'),
              firstName: formData.get('firstName'),
              lastName: formData.get('lastName'),
              email: formData.get('email'),
              role: formData.get('role'),
              isActive: formData.get('isActive') === 'true'
            });
          }}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Username</label>
                <input
                  type="text"
                  name="username"
                  defaultValue={userManagement.userFormData.username}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Role</label>
                <select
                  name="role"
                  defaultValue={userManagement.userFormData.role}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="admin">Admin</option>
                  <option value="pharmacist">Pharmacist</option>
                  <option value="cashier">Cashier</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">First Name</label>
                <input
                  type="text"
                  name="firstName"
                  defaultValue={userManagement.userFormData.firstName}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Last Name</label>
                <input
                  type="text"
                  name="lastName"
                  defaultValue={userManagement.userFormData.lastName}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  defaultValue={userManagement.userFormData.email}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                <select
                  name="isActive"
                  defaultValue={userManagement.userFormData.isActive.toString()}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>
            <div className="mt-6 flex space-x-3">
              <AccessibleButton
                type="submit"
                variant="primary"
                loading={loading}
              >
                {userManagement.selectedUser ? 'Update User' : 'Create User'}
              </AccessibleButton>
              <AccessibleButton
                type="button"
                variant="secondary"
                onClick={() => setUserManagement(prev => ({
                  ...prev,
                  showUserForm: false,
                  selectedUser: null
                }))}
              >
                Cancel
              </AccessibleButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// Accessibility Tab Component
const AccessibilityTab: React.FC<{
  accessibilitySettings: AccessibilitySettings;
  onUpdateGlobalAccessibility: (settings: any) => Promise<void>;
  loading: boolean;
}> = ({ accessibilitySettings, onUpdateGlobalAccessibility, loading }) => {
  const handleSettingChange = async (setting: string, value: boolean) => {
    const currentSettings = accessibilitySettings?.globalAccessibility || {
      highContrast: false,
      largeText: false,
      reducedMotion: false,
      screenReader: false
    };

    const updatedSettings = {
      ...currentSettings,
      [setting]: value
    };
    await onUpdateGlobalAccessibility(updatedSettings);
  };

  // Get current settings with defaults
  const currentSettings = accessibilitySettings?.globalAccessibility || {
    highContrast: false,
    largeText: false,
    reducedMotion: false,
    screenReader: false
  };

  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-6">Global Accessibility Settings</h3>

      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <h4 className="font-medium text-gray-900 dark:text-white mb-4">Visual Accessibility</h4>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">High Contrast Mode</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Enhance text and background contrast</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentSettings.highContrast}
                  onChange={(e) => handleSettingChange('highContrast', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Large Text</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Increase font size across the application</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentSettings.largeText}
                  onChange={(e) => handleSettingChange('largeText', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <h4 className="font-medium text-gray-900 dark:text-white mb-4">Motion & Interaction</h4>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Reduced Motion</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Minimize animations and transitions</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentSettings.reducedMotion}
                  onChange={(e) => handleSettingChange('reducedMotion', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Screen Reader Support</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Enhanced screen reader compatibility</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentSettings.screenReader}
                  onChange={(e) => handleSettingChange('screenReader', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Staff Issues Tab Component
const StaffIssuesTab: React.FC<{
  staffIssues: StaffIssues;
  setStaffIssues: React.Dispatch<React.SetStateAction<StaffIssues>>;
  onCreateIssue: (data: any) => Promise<void>;
  onUpdateIssue: (id: string, data: any) => Promise<void>;
  loading: boolean;
}> = ({ staffIssues, setStaffIssues, onCreateIssue, onUpdateIssue, loading }) => {
  const handleSubmit = async (formData: any) => {
    if (staffIssues.selectedIssue) {
      await onUpdateIssue(staffIssues.selectedIssue.id, formData);
      setStaffIssues(prev => ({ ...prev, selectedIssue: null }));
    } else {
      await onCreateIssue(formData);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'in-progress': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'resolved': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'closed': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Staff Issues Management</h3>
        <AccessibleButton
          onClick={() => setStaffIssues(prev => ({ ...prev, showIssueForm: true }))}
          variant="primary"
          size="sm"
        >
          Report Issue
        </AccessibleButton>
      </div>

      {/* Issues List */}
      <div className="space-y-4">
        {staffIssues.issues.map(issue => (
          <div key={issue.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">{issue.title}</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">{issue.description}</p>
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                  Reported by {issue.reportedBy} on {new Date(issue.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex space-x-2">
                <span className={`px-2 py-1 text-xs rounded-full ${getSeverityColor(issue.severity)}`}>
                  {issue.severity}
                </span>
                <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(issue.status)}`}>
                  {issue.status}
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center mt-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <p>Type: {issue.type}</p>
                <p>Assigned to: {issue.assignedTo}</p>
              </div>
              <div className="flex space-x-2">
                <AccessibleButton
                  onClick={() => setStaffIssues(prev => ({
                    ...prev,
                    selectedIssue: issue,
                    showIssueForm: true
                  }))}
                  variant="secondary"
                  size="sm"
                >
                  Edit
                </AccessibleButton>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Issue Form */}
      {staffIssues.showIssueForm && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 mt-6">
          <h4 className="font-medium text-gray-900 dark:text-white mb-4">
            {staffIssues.selectedIssue ? 'Edit Issue' : 'Report New Issue'}
          </h4>
          <form onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            handleSubmit({
              title: formData.get('title'),
              description: formData.get('description'),
              type: formData.get('type'),
              severity: formData.get('severity'),
              assignedTo: formData.get('assignedTo'),
              status: formData.get('status')
            });
          }}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
                <input
                  type="text"
                  name="title"
                  defaultValue={staffIssues.selectedIssue?.title}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
                <select
                  name="type"
                  defaultValue={staffIssues.selectedIssue?.type || 'other'}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="performance">Performance</option>
                  <option value="attendance">Attendance</option>
                  <option value="behavior">Behavior</option>
                  <option value="training">Training</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Severity</label>
                <select
                  name="severity"
                  defaultValue={staffIssues.selectedIssue?.severity || 'medium'}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                <select
                  name="status"
                  defaultValue={staffIssues.selectedIssue?.status || 'open'}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="open">Open</option>
                  <option value="in-progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assigned To</label>
                <input
                  type="text"
                  name="assignedTo"
                  defaultValue={staffIssues.selectedIssue?.assignedTo}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea
                name="description"
                defaultValue={staffIssues.selectedIssue?.description}
                rows={4}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="mt-6 flex space-x-3">
              <AccessibleButton
                type="submit"
                variant="primary"
                loading={loading}
              >
                {staffIssues.selectedIssue ? 'Update Issue' : 'Create Issue'}
              </AccessibleButton>
              <AccessibleButton
                type="button"
                variant="secondary"
                onClick={() => setStaffIssues(prev => ({
                  ...prev,
                  showIssueForm: false,
                  selectedIssue: null
                }))}
              >
                Cancel
              </AccessibleButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// System Tab Component
const SystemTab: React.FC<{ loading: boolean }> = ({ loading }) => {
  const handleDataReset = async () => {
    if (window.confirm('Are you sure you want to reset all data? This action cannot be undone.')) {
      try {
        localStorage.clear();
        window.location.reload();
      } catch (error) {
        console.error('Error resetting data:', error);
      }
    }
  };

  const handleBackup = async () => {
    try {
      const data = {
        users: JSON.parse(localStorage.getItem('pharmacy_users') || '[]'),
        products: JSON.parse(localStorage.getItem('products') || '[]'),
        customers: JSON.parse(localStorage.getItem('customers') || '[]'),
        suppliers: JSON.parse(localStorage.getItem('suppliers') || '[]'),
        sales: JSON.parse(localStorage.getItem('sales') || '[]'),
        purchases: JSON.parse(localStorage.getItem('purchases') || '[]'),
        warehouses: JSON.parse(localStorage.getItem('warehouses') || '[]'),
        auditLogs: JSON.parse(localStorage.getItem('audit_logs') || '[]'),
        timestamp: new Date().toISOString()
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pharmacy-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error creating backup:', error);
    }
  };

  return (
    <div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-6">System Administration</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <h4 className="font-medium text-gray-900 dark:text-white mb-4">System Health</h4>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">Database Status</span>
              <span className="text-sm font-medium text-green-600 dark:text-green-400">Healthy</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">API Status</span>
              <span className="text-sm font-medium text-green-600 dark:text-green-400">Online</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">Storage Usage</span>
              <span className="text-sm font-medium text-blue-600 dark:text-blue-400">45%</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <h4 className="font-medium text-gray-900 dark:text-white mb-4">Quick Actions</h4>
          <div className="space-y-3">
            <AccessibleButton
              variant="secondary"
              size="sm"
              className="w-full justify-start"
            >
              🔄 Clear Cache
            </AccessibleButton>
            <AccessibleButton
              variant="secondary"
              size="sm"
              className="w-full justify-start"
            >
              📊 Generate System Report
            </AccessibleButton>
            <AccessibleButton
              variant="secondary"
              size="sm"
              className="w-full justify-start"
            >
              🔒 Security Audit
            </AccessibleButton>
          </div>
        </div>
      </div>

      {/* System Utilities */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">System Utilities</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            onClick={handleDataReset}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md transition-colors"
          >
            Reset All Data
          </button>
          <button
            onClick={() => {
              apiService.resetUserData();
              window.location.reload();
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors"
          >
            Reset User Data (Full Names)
          </button>
          <button
            onClick={handleBackup}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md transition-colors"
          >
            Create Backup
          </button>
        </div>
      </div>
    </div>
  );
};

// Audit Logs Tab Component
const AuditLogsTab: React.FC<{ loading: boolean }> = ({ loading }) => {
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [filter, setFilter] = useState({
    startDate: '',
    endDate: '',
    action: '',
    user: '',
    module: ''
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const loadAuditLogs = async () => {
    try {
      const logs = JSON.parse(localStorage.getItem('audit_logs') || '[]');
      setAuditLogs(logs);
    } catch (error) {
      console.error('Error loading audit logs:', error);
    }
  };

  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'create': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'update': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'delete': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'login': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'logout': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  const filteredLogs = auditLogs.filter(log => {
    if (filter.startDate && new Date(log.timestamp) < new Date(filter.startDate)) return false;
    if (filter.endDate && new Date(log.timestamp) > new Date(filter.endDate)) return false;
    if (filter.action && !log.action.toLowerCase().includes(filter.action.toLowerCase())) return false;
    if (filter.user && !log.user.toLowerCase().includes(filter.user.toLowerCase())) return false;
    if (filter.module && !log.module.toLowerCase().includes(filter.module.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Audit Logs</h3>
        <div className="flex space-x-2">
          <AccessibleButton
            onClick={() => setShowFilters(!showFilters)}
            variant="secondary"
            size="sm"
          >
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </AccessibleButton>
          <AccessibleButton
            onClick={loadAuditLogs}
            variant="primary"
            size="sm"
          >
            Refresh
          </AccessibleButton>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
          <h4 className="font-medium text-gray-900 dark:text-white mb-4">Filters</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date</label>
              <input
                type="date"
                value={filter.startDate}
                onChange={(e) => setFilter({ ...filter, startDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date</label>
              <input
                type="date"
                value={filter.endDate}
                onChange={(e) => setFilter({ ...filter, endDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Action</label>
              <input
                type="text"
                placeholder="Search actions..."
                value={filter.action}
                onChange={(e) => setFilter({ ...filter, action: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">User</label>
              <input
                type="text"
                placeholder="Search users..."
                value={filter.user}
                onChange={(e) => setFilter({ ...filter, user: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Module</label>
              <input
                type="text"
                placeholder="Search modules..."
                value={filter.module}
                onChange={(e) => setFilter({ ...filter, module: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Audit Logs Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Timestamp</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">User</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Action</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Module</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Details</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">IP Address</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log, index) => (
                  <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {log.user}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {log.module}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                      <div className="max-w-xs truncate" title={log.details}>
                        {log.details}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {log.ipAddress || 'N/A'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    {loading ? 'Loading audit logs...' : 'No audit logs found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Logs</h4>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{auditLogs.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400">Filtered Logs</h4>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{filteredLogs.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400">Today's Logs</h4>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {auditLogs.filter(log => {
              const today = new Date().toDateString();
              return new Date(log.timestamp).toDateString() === today;
            }).length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400">Unique Users</h4>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {new Set(auditLogs.map(log => log.user)).size}
          </p>
        </div>
      </div>
    </div>
  );
};

// Warehouse Tab Component
const WarehouseTab: React.FC<{ loading: boolean }> = ({ loading }) => {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouseInventory, setWarehouseInventory] = useState<any[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("0");
  const [warehouseStats, setWarehouseStats] = useState<any>(null);
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'warehouses' | 'inventory' | 'reports'>('overview');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    code: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
    phone: '',
    email: '',
    manager: '',
    capacity: 0
  });
  const [inventoryForm, setInventoryForm] = useState({
    warehouseId: "0",
    productId: "0",
    quantity: 0,
    minStockLevel: 0,
    maxStockLevel: 0,
    reorderPoint: 0
  });

  useEffect(() => {
    loadWarehouseData();
    loadWarehouseStats();
  }, []);

  const loadWarehouseData = async () => {
    try {
      // Load warehouses from API
      const warehousesData = await warehouseService.getWarehouses();
      setWarehouses(warehousesData);

      // Load products from API
      const productsData = await apiService.get('/api/products');
      if (productsData.success && productsData.data) {
        setProducts(productsData.data);
      }
    } catch (error) {
      console.error('Error loading warehouse data from API:', error);
      setWarehouses([]);
      setProducts([]);
    }
  };

  const loadWarehouseStats = async () => {
    try {
      const response = await apiService.get('/api/warehouses/stats');
      if (response.success && response.data) {
        setWarehouseStats(response.data);
      }
    } catch (error) {
      console.error('Error loading warehouse stats:', error);
    }
  };

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted! Form data:', createForm);

    // Basic validation
    if (!createForm.name.trim()) {
      alert('Please enter a warehouse name.');
      return;
    }

    // Set default values for empty fields
    const formData = {
      name: createForm.name.trim(),
      code: createForm.code.trim() || 'WH001',
      address: createForm.address.trim() || 'Default Address',
      city: createForm.city.trim() || 'Default City',
      state: createForm.state.trim() || 'Default State',
      zipCode: createForm.zipCode.trim() || '00000',
      country: createForm.country.trim() || 'Default Country',
      phone: createForm.phone.trim() || '000-000-0000',
      email: createForm.email.trim() || 'default@example.com',
      manager: createForm.manager.trim() || 'Default Manager',
      capacity: createForm.capacity || 100
    };

    console.log('Processed form data:', formData);

    try {
      console.log('Creating new warehouse with data:', createForm);

      // Create warehouse using warehouseService
      const newWarehouse = await warehouseService.createWarehouse(formData);

      // Refresh warehouse data from API
      await loadWarehouseData();
      await loadWarehouseStats();

      setShowCreateModal(false);
      setCreateForm({
        name: '', code: '', address: '', city: '', state: '', zipCode: '', country: '', phone: '', email: '', manager: '', capacity: 0
      });

      alert(`Warehouse "${formData.name}" created successfully!`);

      // Dispatch event to notify other components
      window.dispatchEvent(new CustomEvent('warehouseCreated', {
        detail: { warehouse: newWarehouse }
      }));

    } catch (error) {
      console.error('AdministrationPanel: Error creating warehouse:', error);
      console.error('Error details:', error);

      let errorMessage = 'Error creating warehouse. Please try again.';
      if (error instanceof Error) {
        errorMessage = `Error: ${error.message}`;
      }

      alert(errorMessage);
    }
  };

  const handleAddInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newInventory = {
        id: Math.max(...warehouseInventory.map(i => i.id), 0) + 1,
        ...inventoryForm,
        createdAt: new Date().toISOString()
      };

      const updatedInventory = [...warehouseInventory, newInventory];
      setWarehouseInventory(updatedInventory);
      setShowInventoryModal(false);
      setInventoryForm({
        warehouseId: "0", productId: "0", quantity: 0, minStockLevel: 0, maxStockLevel: 0, reorderPoint: 0
      });
    } catch (error) {
      console.error('Error adding inventory:', error);
    }
  };

  const handleWarehouseFilterChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const warehouseId = e.target.value;
    setSelectedWarehouseId(warehouseId);
    await loadWarehouseInventory(warehouseId);
  };

  const loadWarehouseInventory = async (warehouseId: string) => {
    setInventoryLoading(true);
    try {
      if (warehouseId === "0") {
        // Load all warehouse inventory - show empty state or all inventory
        setWarehouseInventory([]);
      } else {
        // Load inventory for specific warehouse using warehouseService
        const inventoryData = await warehouseService.getWarehouseInventory(warehouseId);

        // Transform the data to match the expected format
        const transformedInventory = inventoryData.map((item: any) => ({
          id: item.id,
          warehouseId: item.warehouseId,
          productId: item.productId,
          productName: item.product?.name || 'Unknown Product',
          quantity: item.quantity,
          unitPrice: item.product?.price || 0,
          totalValue: (item.quantity * (item.product?.price || 0)),
          expiryDate: item.product?.expiryDate || 'N/A',
          batchNumber: item.product?.batchNo || 'N/A',
          category: item.product?.category || 'N/A',
          location: 'Main Storage', // Default location
          lastUpdated: item.lastUpdated || new Date().toISOString(),
          minStockLevel: item.minStockLevel || 10,
          maxStockLevel: item.maxStockLevel || 100,
          reorderPoint: item.reorderPoint || 20
        }));

        setWarehouseInventory(transformedInventory);

        // Show success message if inventory is found
        if (transformedInventory.length > 0) {
          console.log(`Loaded ${transformedInventory.length} inventory items for warehouse ${warehouseId}`);
        } else {
          console.log(`No inventory found for warehouse ${warehouseId}`);
        }
      }
    } catch (error) {
      console.error('Error loading warehouse inventory:', error);
      setWarehouseInventory([]);

      // Show user-friendly error message
      console.log('Failed to load warehouse inventory. Please try again.');
    } finally {
      setInventoryLoading(false);
    }
  };

  const getStatusBadge = (status?: string | null) => {
    // Handle undefined, null, or empty status values
    const safeStatus = status && typeof status === 'string' && status.trim() ? status.trim() : 'inactive';

    const statusConfig = {
      active: { color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200', label: 'Active' },
      inactive: { color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200', label: 'Inactive' },
      maintenance: { color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200', label: 'Maintenance' },
      unknown: { color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200', label: 'Unknown' }
    };

    const config = statusConfig[safeStatus as keyof typeof statusConfig] || statusConfig.unknown;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const filteredWarehouses = warehouses.filter(warehouse =>
    warehouse.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    warehouse.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    warehouse.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const subTabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'warehouses', label: 'Warehouses', icon: '🏢' },
    { id: 'inventory', label: 'Inventory', icon: '📦' },
    { id: 'reports', label: 'Reports', icon: '📈' }
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Warehouse Management</h3>
        <div className="flex space-x-2">
          <AccessibleButton
            onClick={() => setShowCreateModal(true)}
            variant="primary"
            size="sm"
          >
            Add Warehouse
          </AccessibleButton>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8">
            {subTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as typeof activeSubTab)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${activeSubTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
              >
                <span className="flex items-center">
                  <span className="mr-2">{tab.icon}</span>
                  {tab.label}
                </span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      {activeSubTab === 'overview' && (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
              <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Warehouses</h4>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {warehouseStats?.totalWarehouses || warehouses.length}
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
              <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Warehouses</h4>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {warehouseStats?.activeWarehouses || warehouses.filter(w => w.status === 'active').length}
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
              <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400">Inventory Value</h4>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                Tsh {Math.round(warehouseStats?.totalInventoryValue || 0).toLocaleString()}
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
              <h4 className="text-sm font-medium text-gray-600 dark:text-gray-400">Low Stock Items</h4>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {warehouseStats?.lowStockItems || 0}
              </p>
            </div>
          </div>

          {/* Warehouse Utilization Chart */}
          {warehouseStats?.warehouseUtilization && warehouseStats.warehouseUtilization.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 mb-6">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Warehouse Utilization</h4>
              <div className="space-y-4">
                {warehouseStats.warehouseUtilization.map((warehouse: any, index: number) => (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {warehouse.warehouseName}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {warehouse.utilizationPercentage.toFixed(1)}% ({warehouse.usedCapacity}/{warehouse.totalCapacity})
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${warehouse.utilizationPercentage > 80 ? 'bg-red-500' :
                          warehouse.utilizationPercentage > 60 ? 'bg-yellow-500' : 'bg-green-500'
                          }`}
                        style={{ width: `${Math.min(warehouse.utilizationPercentage, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Products by Warehouse */}
          {warehouseStats?.topProductsByWarehouse && warehouseStats.topProductsByWarehouse.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Top Products by Warehouse</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {warehouseStats.topProductsByWarehouse.map((warehouse: any, index: number) => (
                  <div key={index} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                    <h5 className="font-medium text-gray-900 dark:text-white mb-2">{warehouse.warehouseName}</h5>
                    <div className="space-y-2">
                      {warehouse.topProducts?.slice(0, 3).map((product: any, pIndex: number) => (
                        <div key={pIndex} className="flex justify-between text-sm">
                          <span className="text-gray-600 dark:text-gray-400">{product.productName}</span>
                          <span className="font-medium text-gray-900 dark:text-white">{product.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeSubTab === 'warehouses' && (
        <div>
          <div className="mb-4">
            <input
              type="text"
              placeholder="Search warehouses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Warehouse</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Location</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Manager</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Capacity</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredWarehouses.map((warehouse) => (
                    <tr key={warehouse.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">{warehouse.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{warehouse.code}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">{warehouse.city}, {warehouse.state}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{warehouse.address}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {warehouse.manager}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(warehouse.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {warehouse.capacity.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'inventory' && (
        <div>
          <div className="mb-4 flex justify-between items-center">
            <div>
              <h4 className="text-lg font-medium text-gray-900 dark:text-white">Warehouse Inventory</h4>
              {selectedWarehouseId !== "0" && warehouseInventory.length > 0 && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Showing inventory for {warehouses.find(w => w.id === selectedWarehouseId)?.name}
                </p>
              )}
            </div>
            <div className="flex space-x-2">
              {warehouseInventory.length > 0 && (
                <AccessibleButton
                  onClick={() => {
                    // Export functionality
                    const csvContent = [
                      ['Product Name', 'Batch Number', 'Quantity', 'Unit Price', 'Total Value', 'Expiry Date', 'Category', 'Stock Level'],
                      ...warehouseInventory.map(item => [
                        item.productName || 'Unknown',
                        item.batchNumber || 'N/A',
                        item.quantity.toString(),
                        item.unitPrice?.toString() || 'N/A',
                        item.totalValue?.toString() || 'N/A',
                        item.expiryDate || 'N/A',
                        item.category || 'N/A',
                        item.quantity <= item.minStockLevel ? 'Low Stock' :
                          item.quantity >= item.maxStockLevel ? 'High Stock' : 'Normal'
                      ])
                    ].map(row => row.join(',')).join('\n');

                    const blob = new Blob([csvContent], { type: 'text/csv' });
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `warehouse-inventory-${selectedWarehouseId !== '0' ? warehouses.find(w => w.id === selectedWarehouseId)?.name : 'all'}-${new Date().toISOString().split('T')[0]}.csv`;
                    a.click();
                    window.URL.revokeObjectURL(url);
                  }}
                  variant="secondary"
                  size="sm"
                >
                  📊 Export CSV
                </AccessibleButton>
              )}
              <AccessibleButton
                onClick={() => setShowInventoryModal(true)}
                variant="primary"
                size="sm"
              >
                ➕ Add Inventory
              </AccessibleButton>
            </div>
          </div>

          {/* Warehouse Filter */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Warehouse to Filter Inventory
            </label>
            <div className="flex space-x-4 items-end">
              <div className="flex-1 max-w-md">
                <select
                  value={selectedWarehouseId}
                  onChange={handleWarehouseFilterChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value={0}>All Warehouses</option>
                  {warehouses.map(warehouse => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name} ({warehouse.status})
                    </option>
                  ))}
                </select>
              </div>
              {selectedWarehouseId !== "0" && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {warehouseInventory.length} items found
                </div>
              )}
            </div>
            {inventoryLoading && (
              <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                Loading inventory...
              </div>
            )}
          </div>

          {/* Search Filter */}
          {warehouseInventory.length > 0 && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Search Products
              </label>
              <input
                type="text"
                placeholder="Search by product name, batch number, or category..."
                className="w-full max-w-md px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                onChange={(e) => {
                  // Add search functionality here if needed
                  console.log('Search:', e.target.value);
                }}
              />
            </div>
          )}

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Product Details</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Batch & Expiry</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Quantity</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Pricing</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Stock Level</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Category</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {warehouseInventory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <div className="text-gray-500 dark:text-gray-400">
                          <div className="text-4xl mb-4">📦</div>
                          <p className="text-lg font-medium mb-2">
                            {selectedWarehouseId === "0"
                              ? 'No inventory data available'
                              : 'No inventory found for this warehouse'
                            }
                          </p>
                          <p className="text-sm">
                            {selectedWarehouseId === "0"
                              ? 'Select a specific warehouse to view its inventory'
                              : 'This warehouse has no products assigned to it'
                            }
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    warehouseInventory.map((item) => {
                      const product = products.find(p => p.id === item.productId);
                      const warehouse = warehouses.find(w => w.id === item.warehouseId);

                      // Check if product is expiring soon (within 30 days)
                      const expiryDate = new Date(item.expiryDate);
                      const today = new Date();
                      const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                      const isExpiringSoon = daysUntilExpiry <= 30 && daysUntilExpiry > 0;
                      const isExpired = daysUntilExpiry < 0;

                      return (
                        <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {item.productName || product?.name || 'Unknown Product'}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              ID: {item.productId}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900 dark:text-white">
                              <div>Batch: {item.batchNumber}</div>
                              <div className={`text-xs ${isExpired ? 'text-red-600 dark:text-red-400' :
                                isExpiringSoon ? 'text-orange-600 dark:text-orange-400' :
                                  'text-gray-500 dark:text-gray-400'
                                }`}>
                                Expires: {item.expiryDate}
                                {isExpired && ' (Expired)'}
                                {isExpiringSoon && ` (${daysUntilExpiry} days)`}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {item.quantity.toLocaleString()}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              Min: {item.minStockLevel} | Max: {item.maxStockLevel}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900 dark:text-white">
                              <div>Unit: Tsh {item.unitPrice?.toLocaleString() || 'N/A'}</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                Total: Tsh {item.totalValue?.toLocaleString() || 'N/A'}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.quantity <= item.minStockLevel
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : item.quantity >= item.maxStockLevel
                                ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              }`}>
                              {item.quantity <= item.minStockLevel ? 'Low Stock' :
                                item.quantity >= item.maxStockLevel ? 'High Stock' : 'Normal'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                            {item.category || product?.category || 'N/A'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'reports' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
            <h4 className="font-medium text-gray-900 dark:text-white mb-4">Warehouse Summary</h4>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Total Warehouses:</span>
                <span className="font-medium text-gray-900 dark:text-white">{warehouses.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Active Warehouses:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {warehouses.filter(w => w.status === 'active').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Total Capacity:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {warehouses.reduce((sum, w) => sum + w.capacity, 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
            <h4 className="font-medium text-gray-900 dark:text-white mb-4">Inventory Summary</h4>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Total Products:</span>
                <span className="font-medium text-gray-900 dark:text-white">{products.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Inventory Items:</span>
                <span className="font-medium text-gray-900 dark:text-white">{warehouseInventory.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Low Stock Items:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {warehouseInventory.filter(item => item.quantity <= item.minStockLevel).length}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Warehouse Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Create New Warehouse</h3>
            <form onSubmit={(e) => {
              console.log('Form onSubmit triggered!');
              handleCreateWarehouse(e);
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Code</label>
                <input
                  type="text"
                  value={createForm.code}
                  onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address</label>
                <input
                  type="text"
                  value={createForm.address}
                  onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">City</label>
                  <input
                    type="text"
                    value={createForm.city}
                    onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">State</label>
                  <input
                    type="text"
                    value={createForm.state}
                    onChange={(e) => setCreateForm({ ...createForm, state: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Zip Code</label>
                  <input
                    type="text"
                    required
                    value={createForm.zipCode}
                    onChange={(e) => setCreateForm({ ...createForm, zipCode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Country</label>
                  <input
                    type="text"
                    required
                    value={createForm.country}
                    onChange={(e) => setCreateForm({ ...createForm, country: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Manager</label>
                  <input
                    type="text"
                    required
                    value={createForm.manager}
                    onChange={(e) => setCreateForm({ ...createForm, manager: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Capacity</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={createForm.capacity}
                    onChange={(e) => setCreateForm({ ...createForm, capacity: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    console.log('Test button clicked!');
                    setCreateForm({
                      name: 'Test Warehouse',
                      code: 'TEST001',
                      address: '123 Test Street',
                      city: 'Test City',
                      state: 'Test State',
                      zipCode: '12345',
                      country: 'Test Country',
                      phone: '123-456-7890',
                      email: 'test@test.com',
                      manager: 'Test Manager',
                      capacity: 100
                    });
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                >
                  Fill Test Data
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                >
                  Create Warehouse
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Inventory Modal */}
      {showInventoryModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Add Inventory Item</h3>
            <form onSubmit={handleAddInventory} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Warehouse</label>
                <select
                  required
                  value={inventoryForm.warehouseId}
                  onChange={(e) => setInventoryForm({ ...inventoryForm, warehouseId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="0">Select Warehouse</option>
                  {warehouses.map(warehouse => (
                    <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product</label>
                <select
                  required
                  value={inventoryForm.productId}
                  onChange={(e) => setInventoryForm({ ...inventoryForm, productId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="0">Select Product</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quantity</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={inventoryForm.quantity}
                  onChange={(e) => setInventoryForm({ ...inventoryForm, quantity: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowInventoryModal(false)}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                >
                  Add Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const BackupTab: React.FC<{
  backups: BackupMetadata[];
  backupStats: BackupStats | null;
  backupConfig: BackupConfig;
  showCreateBackup: boolean;
  showRestoreBackup: boolean;
  showBackupConfig: boolean;
  newBackupType: BackupType;
  newBackupDescription: string;
  restoreOptions: RestoreOptions;
  setBackups: React.Dispatch<React.SetStateAction<BackupMetadata[]>>;
  setBackupStats: React.Dispatch<React.SetStateAction<BackupStats | null>>;
  setBackupConfig: React.Dispatch<React.SetStateAction<BackupConfig>>;
  setShowCreateBackup: React.Dispatch<React.SetStateAction<boolean>>;
  setShowRestoreBackup: React.Dispatch<React.SetStateAction<boolean>>;
  setShowBackupConfig: React.Dispatch<React.SetStateAction<boolean>>;
  setNewBackupType: React.Dispatch<React.SetStateAction<BackupType>>;
  setNewBackupDescription: React.Dispatch<React.SetStateAction<string>>;
  setRestoreOptions: React.Dispatch<React.SetStateAction<RestoreOptions>>;
}> = ({
  backups,
  backupStats,
  backupConfig,
  showCreateBackup,
  showRestoreBackup,
  showBackupConfig,
  newBackupType,
  newBackupDescription,
  restoreOptions,
  setBackups,
  setBackupStats,
  setBackupConfig,
  setShowCreateBackup,
  setShowRestoreBackup,
  setShowBackupConfig,
  setNewBackupType,
  setNewBackupDescription,
  setRestoreOptions
}) => {
    const { announceSuccess, announceError } = useAccessibility();
    const { user } = useAuth();

    const getStatusColor = (status: string) => {
      switch (status) {
        case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
        case 'failed': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
        case 'in_progress': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
        case 'restored': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
        default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      }
    };

    const getTypeIcon = (type: BackupType) => {
      switch (type) {
        case 'full': return '📦';
        case 'products': return '💊';
        case 'sales': return '💰';
        case 'purchases': return '🛒';
        case 'users': return '👥';
        case 'settings': return '⚙️';
        case 'audit_logs': return '📋';
        default: return '📄';
      }
    };

    const formatFileSize = (bytes: number) => {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const handleCreateBackup = async () => {
      if (!user) return;

      try {
        const backup = await DataBackupService.createBackup(newBackupType, newBackupDescription);

        // Log backup creation
        await AuditLogService.logDataExport(
          user.userID.toString(),
          user.username,
          `backup_${newBackupType}`,
          backup.recordCount
        );

        announceSuccess('Backup created successfully');
        setShowCreateBackup(false);
        setNewBackupDescription('');

        // Reload backup data
        const backupMetadata = DataBackupService.getBackupMetadata();
        const backupStats = DataBackupService.getBackupStats();
        setBackups(backupMetadata);
        setBackupStats(backupStats);
      } catch (error) {
        console.error('Error creating backup:', error);
        announceError('Failed to create backup');
      }
    };

    const handleRestoreBackup = async () => {
      if (!user) return;

      try {
        await DataBackupService.restoreBackup(restoreOptions);

        // Log backup restoration
        await AuditLogService.logDataImport(
          user.userID.toString(),
          user.username,
          `backup_restore`,
          restoreOptions.restoreTypes.length,
          true
        );

        announceSuccess('Backup restored successfully');
        setShowRestoreBackup(false);

        // Reload backup data
        const backupMetadata = DataBackupService.getBackupMetadata();
        const backupStats = DataBackupService.getBackupStats();
        setBackups(backupMetadata);
        setBackupStats(backupStats);
      } catch (error) {
        console.error('Error restoring backup:', error);
        announceError('Failed to restore backup');
      }
    };

    const handleDeleteBackup = async (backupId: string) => {
      if (!user) return;

      try {
        await DataBackupService.deleteBackup(backupId);

        // Log backup deletion
        await AuditLogService.logSecurityEvent(
          user.userID.toString(),
          user.username,
          'backup_deleted',
          `Backup ${backupId} deleted`
        );

        announceSuccess('Backup deleted successfully');

        // Reload backup data
        const backupMetadata = DataBackupService.getBackupMetadata();
        const backupStats = DataBackupService.getBackupStats();
        setBackups(backupMetadata);
        setBackupStats(backupStats);
      } catch (error) {
        console.error('Error deleting backup:', error);
        announceError('Failed to delete backup');
      }
    };

    const handleExportBackup = async (backupId: string) => {
      try {
        await DataBackupService.exportBackup(backupId);
        announceSuccess('Backup exported successfully');
      } catch (error) {
        console.error('Error exporting backup:', error);
        announceError('Failed to export backup');
      }
    };

    const handleImportBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file || !user) return;

      try {
        await DataBackupService.importBackup(file);

        // Log backup import
        await AuditLogService.logDataImport(
          user.userID.toString(),
          user.username,
          'backup_import',
          1,
          true
        );

        announceSuccess('Backup imported successfully');

        // Reload backup data
        const backupMetadata = DataBackupService.getBackupMetadata();
        const backupStats = DataBackupService.getBackupStats();
        setBackups(backupMetadata);
        setBackupStats(backupStats);
      } catch (error) {
        console.error('Error importing backup:', error);
        announceError('Failed to import backup');
      }
    };

    const handleBackupConfigSave = () => {
      DataBackupService.saveBackupConfig(backupConfig);
      announceSuccess('Backup configuration saved');
      setShowBackupConfig(false);
    };

    return (
      <div className="space-y-6">
        {/* Stats Cards */}
        {backupStats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-medium">📦</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Total Backups</dt>
                      <dd className="text-lg font-medium text-gray-900 dark:text-white">{backupStats.totalBackups}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-medium">💾</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Total Size</dt>
                      <dd className="text-lg font-medium text-gray-900 dark:text-white">{formatFileSize(backupStats.totalSize)}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-medium">📅</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Last Backup</dt>
                      <dd className="text-lg font-medium text-gray-900 dark:text-white">
                        {backupStats.lastBackupDate ? new Date(backupStats.lastBackupDate).toLocaleDateString() : 'Never'}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-medium">📊</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Success Rate</dt>
                      <dd className="text-lg font-medium text-gray-900 dark:text-white">{backupStats.successRate}%</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-6">
          <AccessibleButton
            onClick={() => setShowCreateBackup(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
            aria-label="Create new backup"
          >
            📦 Create Backup
          </AccessibleButton>

          <AccessibleButton
            onClick={() => setShowRestoreBackup(true)}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
            aria-label="Restore from backup"
          >
            🔄 Restore Backup
          </AccessibleButton>

          <AccessibleButton
            onClick={() => setShowBackupConfig(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
            aria-label="Configure backup settings"
          >
            ⚙️ Configure
          </AccessibleButton>

          <label className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg transition-colors cursor-pointer">
            📁 Import Backup
            <input
              type="file"
              accept=".json,.zip"
              onChange={handleImportBackup}
              className="hidden"
            />
          </label>
        </div>

        {/* Backups List */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Backup History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Size</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Created</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {backups.map((backup) => (
                  <tr key={backup.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-lg mr-2">{getTypeIcon(backup.type)}</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-white capitalize">{backup.type}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {backup.description || 'No description'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {formatFileSize(backup.size)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(backup.status)}`}>
                        {backup.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {new Date(backup.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <AccessibleButton
                          onClick={() => handleExportBackup(backup.id)}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                          aria-label={`Export backup ${backup.id}`}
                        >
                          📤
                        </AccessibleButton>
                        <AccessibleButton
                          onClick={() => handleDeleteBackup(backup.id)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                          aria-label={`Delete backup ${backup.id}`}
                        >
                          🗑️
                        </AccessibleButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create Backup Modal */}
        {showCreateBackup && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Create New Backup</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Backup Type</label>
                  <select
                    value={newBackupType}
                    onChange={(e) => setNewBackupType(e.target.value as BackupType)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="full">Full System</option>
                    <option value="products">Products Only</option>
                    <option value="sales">Sales Only</option>
                    <option value="purchases">Purchases Only</option>
                    <option value="users">Users Only</option>
                    <option value="settings">Settings Only</option>
                    <option value="audit_logs">Audit Logs Only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description (Optional)</label>
                  <textarea
                    value={newBackupDescription}
                    onChange={(e) => setNewBackupDescription(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    rows={3}
                    placeholder="Enter backup description..."
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <AccessibleButton
                    onClick={() => setShowCreateBackup(false)}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                  >
                    Cancel
                  </AccessibleButton>
                  <AccessibleButton
                    onClick={handleCreateBackup}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                  >
                    Create Backup
                  </AccessibleButton>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Restore Backup Modal */}
        {showRestoreBackup && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Restore Backup</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Backup</label>
                  <select
                    value={restoreOptions.backupId}
                    onChange={(e) => setRestoreOptions({ ...restoreOptions, backupId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">Select a backup to restore</option>
                    {backups.map(backup => (
                      <option key={backup.id} value={backup.id}>
                        {backup.type} - {new Date(backup.createdAt).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Restore Options</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={restoreOptions.overwriteExisting}
                        onChange={(e) => setRestoreOptions({ ...restoreOptions, overwriteExisting: e.target.checked })}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">Overwrite existing data</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={restoreOptions.validateBeforeRestore}
                        onChange={(e) => setRestoreOptions({ ...restoreOptions, validateBeforeRestore: e.target.checked })}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">Validate before restore</span>
                    </label>
                  </div>
                </div>
                <div className="flex justify-end space-x-3">
                  <AccessibleButton
                    onClick={() => setShowRestoreBackup(false)}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                  >
                    Cancel
                  </AccessibleButton>
                  <AccessibleButton
                    onClick={handleRestoreBackup}
                    disabled={!restoreOptions.backupId}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    Restore Backup
                  </AccessibleButton>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Backup Configuration Modal */}
        {showBackupConfig && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Backup Configuration</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Auto Backup Frequency</label>
                  <select
                    value={backupConfig.autoBackupFrequency}
                    onChange={(e) => setBackupConfig({ ...backupConfig, autoBackupFrequency: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="never">Never</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Retention Period (days)</label>
                  <input
                    type="number"
                    value={backupConfig.retentionDays}
                    onChange={(e) => setBackupConfig({ ...backupConfig, retentionDays: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    min="1"
                    max="365"
                  />
                </div>
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={backupConfig.compressBackups}
                      onChange={(e) => setBackupConfig({ ...backupConfig, compressBackups: e.target.checked })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Compress backups</span>
                  </label>
                </div>
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={backupConfig.encryptBackups}
                      onChange={(e) => setBackupConfig({ ...backupConfig, encryptBackups: e.target.checked })}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Encrypt backups</span>
                  </label>
                </div>
                <div className="flex justify-end space-x-3">
                  <AccessibleButton
                    onClick={() => setShowBackupConfig(false)}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                  >
                    Cancel
                  </AccessibleButton>
                  <AccessibleButton
                    onClick={handleBackupConfigSave}
                    className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
                  >
                    Save Configuration
                  </AccessibleButton>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

export default AdministrationPanel; 