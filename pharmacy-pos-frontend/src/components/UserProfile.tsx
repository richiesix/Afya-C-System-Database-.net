import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../hooks/useAccessibility';
import AccessibleForm from './AccessibleForm';
import AccessibleButton from './AccessibleButton';
import ResponsiveLayout from './ResponsiveLayout';


interface UserProfileData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  role: string;
  username: string;
}



const UserProfile: React.FC = () => {
  const { user, logout } = useAuth();
  const { announceSuccess, announceError } = useAccessibility();
  const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'settings'>('profile');
  const [isLoading, setIsLoading] = useState(false);
  const [profileData, setProfileData] = useState<UserProfileData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    role: '',
    username: ''
  });
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string>('');

  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        role: user.role || '',
        username: user.username || ''
      });
    }
  }, [user]);

  const handleProfileUpdate = async (formData: Record<string, any>) => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Update profile data
      setProfileData(prev => ({ ...prev, ...formData }));
      announceSuccess('Profile updated successfully');
    } catch (error) {
      announceError('Failed to update profile');
      console.error('Profile update error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordChange = async (formData: Record<string, any>) => {
    if (formData.newPassword !== formData.confirmPassword) {
      announceError('New passwords do not match');
      return;
    }

    if (formData.newPassword.length < 8) {
      announceError('Password must be at least 8 characters long');
      return;
    }

    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      announceSuccess('Password changed successfully');
    } catch (error) {
      announceError('Failed to change password');
      console.error('Password change error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        announceError('Image size must be less than 5MB');
        return;
      }

      setProfileImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageSave = async () => {
    if (!profileImage) return;

    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      announceSuccess('Profile picture updated successfully');
    } catch (error) {
      announceError('Failed to update profile picture');
      console.error('Image upload error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile Information', icon: '👤' },
    { id: 'password', label: 'Change Password', icon: '🔒' },
    { id: 'settings', label: 'Settings', icon: '⚙️' }
  ] as const;

  return (
    <ResponsiveLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">User Profile</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Manage your account information and preferences</p>
        </div>

        {/* Profile Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-6">
            <div className="relative">
              <div className="w-24 h-24 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-2xl font-bold text-blue-600 dark:text-blue-400">
                {previewImage ? (
                  <img 
                    src={previewImage} 
                    alt="Profile" 
                    className="w-24 h-24 rounded-full object-cover"
                  />
                ) : (
                  profileData.firstName?.charAt(0)?.toUpperCase() || 'U'
                )}
              </div>
              <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-1 rounded-full cursor-pointer hover:bg-blue-700 transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  aria-label="Upload profile picture"
                />
                📷
              </label>
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {profileData.firstName} {profileData.lastName}
              </h2>
              <p className="text-gray-600 dark:text-gray-400">{profileData.role}</p>
              <p className="text-sm text-gray-500 dark:text-gray-500">{profileData.email}</p>
            </div>
            {profileImage && (
              <AccessibleButton
                onClick={handleImageSave}
                loading={isLoading}
                variant="primary"
                size="sm"
                aria-label="Save profile picture"
              >
                Save Picture
              </AccessibleButton>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex space-x-8 px-6" aria-label="Profile tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <span className="mr-2">{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'profile' && (
              <div>
                <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">Profile Information</h3>
                <AccessibleForm
                  onSubmit={handleProfileUpdate}
                  fields={[
                    { name: 'firstName', label: 'First Name', type: 'text', required: true, value: profileData.firstName },
                    { name: 'lastName', label: 'Last Name', type: 'text', required: true, value: profileData.lastName },
                    { name: 'email', label: 'Email', type: 'email', required: true, value: profileData.email },
                    { name: 'phone', label: 'Phone', type: 'tel', required: false, value: profileData.phone },
                    { name: 'address', label: 'Address', type: 'textarea', required: false, value: profileData.address }
                  ]}
                  submitLabel="Update Profile"
                  loading={isLoading}
                />
              </div>
            )}

            {activeTab === 'password' && (
              <div>
                <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">Change Password</h3>
                <AccessibleForm
                  onSubmit={handlePasswordChange}
                  fields={[
                    { name: 'currentPassword', label: 'Current Password', type: 'password', required: true },
                    { name: 'newPassword', label: 'New Password', type: 'password', required: true },
                    { name: 'confirmPassword', label: 'Confirm New Password', type: 'password', required: true }
                  ]}
                  submitLabel="Change Password"
                  loading={isLoading}
                />
              </div>
            )}

            {activeTab === 'settings' && (
              <div>
                <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">Account Settings</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">Email Notifications</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Receive email notifications for important updates</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">Two-Factor Authentication</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Add an extra layer of security to your account</p>
                    </div>
                    <AccessibleButton
                      variant="secondary"
                      size="sm"
                      aria-label="Enable two-factor authentication"
                    >
                      Enable
                    </AccessibleButton>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">Account Deletion</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Permanently delete your account and all data</p>
                    </div>
                    <AccessibleButton
                      variant="danger"
                      size="sm"
                      aria-label="Delete account"
                    >
                      Delete Account
                    </AccessibleButton>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <AccessibleButton
                    onClick={logout}
                    variant="secondary"
                    aria-label="Sign out"
                  >
                    Sign Out
                  </AccessibleButton>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
};

export default UserProfile; 