import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import AccessibleButton from './AccessibleButton';
import AccessibleForm from './AccessibleForm';
import { AuditLogService } from '../services/auditLogService';
import { PushNotificationService } from '../services/pushNotificationService';
import { customerService, Customer, CreateCustomerRequest, UpdateCustomerRequest } from '../services/customerService';

// Customer interface is now imported from customerService

const Customers: React.FC = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [message, setMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  useEffect(() => {
    loadCustomers();
  }, []);

  // Reset selectedCustomer when form is closed
  useEffect(() => {
    if (!showForm) {
      setSelectedCustomer(null);
    }
  }, [showForm]);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const customersData = await customerService.getCustomers();
      setCustomers(customersData);
    } catch (error) {
      console.error('Error loading customers:', error);
      setMessage('Error loading customers');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCustomer = async (formData: Record<string, any>) => {
    setLoading(true);
    try {
      if (selectedCustomer) {
        // Update existing customer
        await handleUpdateCustomer(selectedCustomer.id, {
          name: formData.name,
          phone: formData.phone || '',
          address: formData.address || '',
          email: formData.email || ''
        });
      } else {
        // Create new customer
        const customerData: CreateCustomerRequest = {
          name: formData.name,
          phone: formData.phone || '',
          address: formData.address || '',
          email: formData.email || ''
        };

        const newCustomer = await customerService.createCustomer(customerData);

        // Refresh the customers list
        await loadCustomers();
        setShowForm(false);

        // Log the action
        await AuditLogService.logDataManagement(
          String(user?.userID || ''),
          'customer',
          'create',
          `Created customer: ${newCustomer.name}`
        );

        // Show notification
        PushNotificationService.showNotificationIfEnabled({
          title: 'Customer Created',
          body: `Customer ${newCustomer.name} has been successfully registered.`,
          icon: '/logo192.png'
        });

        setMessage('Customer created successfully');
      }
    } catch (error) {
      console.error('Error creating customer:', error);
      setMessage('Error creating customer');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCustomer = async (customerId: string, updates: UpdateCustomerRequest) => {
    setLoading(true);
    try {
      await customerService.updateCustomer(customerId, updates);

      // Refresh the customers list
      await loadCustomers();
      setSelectedCustomer(null);
      setShowForm(false);

      // Log the action
      await AuditLogService.logDataManagement(
        String(user?.userID || ''),
        'customer',
        'update',
        `Updated customer: ${updates.name}`
      );

      setMessage('Customer updated successfully');
    } catch (error) {
      console.error('Error updating customer:', error);
      setMessage('Error updating customer');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCustomer = async (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return;

    setCustomerToDelete(customer);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteCustomer = async () => {
    if (!customerToDelete) return;

    setLoading(true);
    try {
      await customerService.deleteCustomer(customerToDelete.id);

      // Refresh the customers list
      await loadCustomers();

      // Log the action
      await AuditLogService.logDataManagement(
        String(user?.userID || ''),
        'customer',
        'delete',
        `Deleted customer: ${customerToDelete.name}`
      );

      setMessage('Customer deleted successfully');
    } catch (error) {
      console.error('Error deleting customer:', error);
      setMessage('Error deleting customer');
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
      setCustomerToDelete(null);
    }
  };

  const cancelDeleteCustomer = () => {
    setShowDeleteConfirm(false);
    setCustomerToDelete(null);
  };

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone?.includes(searchTerm)
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Customer Management</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Register and manage customer information</p>
        </div>

        {message && (
          <div className={`mb-4 p-4 rounded-md ${message.includes('Error') ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' : 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
            }`}>
            {message}
          </div>
        )}

        {/* Search and Add Button */}
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 space-y-4 sm:space-y-0">
          <div className="relative w-full sm:w-96">
            <input
              type="text"
              placeholder="Search customers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
          <AccessibleButton
            onClick={() => setShowForm(true)}
            className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium transition-colors"
          >
            Add Customer
          </AccessibleButton>
        </div>

        {/* Customer List */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Customers</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Address</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{customer.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{customer.phone || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{customer.email || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{customer.address || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            setSelectedCustomer(customer);
                            setShowForm(true);
                          }}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteCustomer(customer.id)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Customer Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {selectedCustomer ? 'Edit Customer' : 'Add Customer'}
                </h2>
                <button
                  onClick={() => {
                    setShowForm(false);
                    setSelectedCustomer(null);
                  }}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                >
                  ✕
                </button>
              </div>
              <AccessibleForm
                onSubmit={handleCreateCustomer}
                fields={[
                  { name: 'name', label: 'Name', type: 'text', required: true },
                  { name: 'phone', label: 'Phone', type: 'tel', required: false },
                  { name: 'email', label: 'Email', type: 'email', required: false },
                  { name: 'address', label: 'Address', type: 'textarea', required: false }
                ]}
                submitLabel={selectedCustomer ? 'Update Customer' : 'Add Customer'}
                loading={loading}
                initialValues={selectedCustomer ? {
                  name: selectedCustomer.name,
                  phone: selectedCustomer.phone || '',
                  email: selectedCustomer.email || '',
                  address: selectedCustomer.address || ''
                } : undefined}
              />
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && customerToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Confirm Delete</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Are you sure you want to delete customer "{customerToDelete.name}"? This action cannot be undone.
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={cancelDeleteCustomer}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteCustomer}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Customers; 