import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { t } from '../services/i18nService';
import { useAccessibility } from '../hooks/useAccessibility';
import AccessibleForm from './AccessibleForm';
import { AuditLogService } from '../services/auditLogService';

const Login: React.FC = () => {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { announceError, announceSuccess } = useAccessibility();

  const handleSubmit = async (formData: Record<string, any>) => {
    setError('');
    setIsLoading(true);

    try {
      await login(formData.username, formData.password);
      
      // Get the user from the AuthContext after successful login
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      
      announceSuccess('Login successful');
      
      // Log successful login
      await AuditLogService.logLogin(
        currentUser.userID || 'unknown',
        currentUser.username || formData.username,
        true,
        'User logged in successfully'
      );
      
      navigate('/dashboard');
    } catch (error) {
      const errorMessage = 'Invalid username or password. Please try again.';
      setError(errorMessage);
      announceError(errorMessage);
      console.error('Login error:', error);
      
      // Log failed login attempt
      await AuditLogService.logLogin(
        'unknown',
        formData.username,
        false,
        'Login attempt failed - Invalid credentials'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="bg-white rounded-lg shadow-xl p-6 sm:p-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
              Afya Club POS System
            </h1>
            <p className="text-gray-600 mb-8">{t('login.title')}</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md" role="alert" aria-live="assertive">
              {error}
            </div>
          )}

          <AccessibleForm
            fields={[
              {
                name: 'username',
                label: t('login.username'),
                type: 'text',
                placeholder: 'Enter your username',
                required: true
              },
              {
                name: 'password',
                label: t('login.password'),
                type: 'password',
                placeholder: 'Enter your password',
                required: true
              }
            ]}
            onSubmit={handleSubmit}
            submitLabel={t('login.button')}
            loading={isLoading}
            aria-label="Login form"
          />

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Demo Credentials:
            </p>
            <div className="mt-2 text-xs text-gray-500 space-y-1">
              <p><strong>Admin:</strong> admin / admin123</p>
              <p><strong>Pharmacist:</strong> pharmacist / pharmacist123</p>
              <p><strong>Cashier:</strong> cashier / cashier123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login; 