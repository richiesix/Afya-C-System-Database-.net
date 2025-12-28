import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import AccessibleButton from './AccessibleButton';
import AccessibleForm from './AccessibleForm';
import { AuditLogService } from '../services/auditLogService';
import { PushNotificationService } from '../services/pushNotificationService';
import { supplierService, Supplier, CreateSupplierRequest, UpdateSupplierRequest } from '../services/supplierService';

// Supplier interface is now imported from supplierService

const Suppliers: React.FC = () => {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [message, setMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);

  useEffect(() => {
    loadSuppliers();
  }, []);

  // Reset selectedSupplier when form is closed
  useEffect(() => {
    if (!showForm) {
      setSelectedSupplier(null);
    }
  }, [showForm]);

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      const suppliersData = await supplierService.getSuppliers();
      setSuppliers(suppliersData);
    } catch (error) {
      console.error('Error loading suppliers:', error);
      setMessage('Error loading suppliers');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSupplier = async (formData: Record<string, any>) => {
    setLoading(true);
    try {
      // Smart validation
      if (formData.email && !isValidEmail(formData.email)) {
        setMessage('Please enter a valid email address');
        return;
      }

      if (formData.phone && !isValidPhone(formData.phone)) {
        setMessage('Please enter a valid phone number');
        return;
      }

      if (selectedSupplier) {
        // Update existing supplier
        await handleUpdateSupplier(selectedSupplier.id, {
          name: formData.name,
          contactInfo: formData.contactInfo || '',
          email: formData.email || '',
          phone: formData.phone || '',
          address: formData.address || '',
          status: formData.status || 'active',
          category: formData.category || 'General'
        });
      } else {
        // Create new supplier with smart defaults
        const supplierData: CreateSupplierRequest = {
          name: formData.name,
          contactInfo: formData.contactInfo || '',
          email: formData.email || '',
          phone: formData.phone || '',
          address: formData.address || '',
          status: 'active',
          category: formData.category || 'General'
        };

        const newSupplier = await supplierService.createSupplier(supplierData);

        // Refresh the suppliers list
        await loadSuppliers();
        setShowForm(false);

        // Log the action
        await AuditLogService.logDataManagement(
          String(user?.userID || ''),
          'supplier',
          'create',
          `Created supplier: ${newSupplier.name}`
        );

        // Show notification
        PushNotificationService.showNotificationIfEnabled({
          title: 'Supplier Created',
          body: `Supplier ${newSupplier.name} has been successfully registered.`,
          icon: '/logo192.png'
        });

        setMessage('Supplier created successfully');
      }
    } catch (error) {
      console.error('Error creating supplier:', error);
      setMessage('Error creating supplier');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSupplier = async (supplierId: number, updates: UpdateSupplierRequest) => {
    setLoading(true);
    try {
      await supplierService.updateSupplier(supplierId, updates);

      // Refresh the suppliers list
      await loadSuppliers();
      setSelectedSupplier(null);
      setShowForm(false);

      // Log the action
      await AuditLogService.logDataManagement(
        String(user?.userID || ''),
        'supplier',
        'update',
        `Updated supplier: ${updates.name}`
      );

      setMessage('Supplier updated successfully');
    } catch (error) {
      console.error('Error updating supplier:', error);
      setMessage('Error updating supplier');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSupplier = async (supplierId: number) => {
    const supplier = suppliers.find(s => s.id === supplierId);
    if (!supplier) return;

    setSupplierToDelete(supplier);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteSupplier = async () => {
    if (!supplierToDelete) return;

    setLoading(true);
    try {
      await supplierService.deleteSupplier(supplierToDelete.id);

      // Refresh the suppliers list
      await loadSuppliers();

      // Log the action
      await AuditLogService.logDataManagement(
        String(user?.userID || ''),
        'supplier',
        'delete',
        `Deleted supplier: ${supplierToDelete.name}`
      );

      setMessage('Supplier deleted successfully');
    } catch (error) {
      console.error('Error deleting supplier:', error);
      setMessage('Error deleting supplier');
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
      setSupplierToDelete(null);
    }
  };

  const cancelDeleteSupplier = () => {
    setShowDeleteConfirm(false);
    setSupplierToDelete(null);
  };

  const filteredSuppliers = suppliers.filter(supplier =>
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.phone?.includes(searchTerm) ||
    supplier.contactInfo?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Smart validation functions
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const isValidPhone = (phone: string): boolean => {
    const phoneRegex = /^[+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/[\s\-()]/g, ''));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900';
      case 'inactive': return 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900';
      case 'pending': return 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900';
      default: return 'text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-900';
    }
  };

  const getPerformanceColor = (rating: number) => {
    if (rating >= 4.5) return 'text-green-600';
    if (rating >= 3.5) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Supplier Management</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">Register and manage supplier information</p>
        </div>

        {message && (
          <div className={`mb-4 p-4 rounded-md ${message.includes('Error') ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' : 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
            }`}>
            {message}
          </div>
        )}

        {/* Smart Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Suppliers</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{suppliers.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Suppliers</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {suppliers.filter(s => s.status === 'active').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
                <svg className="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Avg Rating</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {suppliers.length > 0
                    ? (suppliers.reduce((acc, s) => acc + (s.performance?.qualityRating || 0), 0) / suppliers.length).toFixed(1)
                    : '0.0'
                  }
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Orders</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {suppliers.reduce((acc, s) => acc + (s.performance?.totalOrders || 0), 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Add Button */}
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 space-y-4 sm:space-y-0">
          <div className="relative w-full sm:w-96">
            <input
              type="text"
              placeholder="Search suppliers..."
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
            Add Supplier
          </AccessibleButton>
        </div>

        {/* Supplier List */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Suppliers</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Performance</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{supplier.name}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{supplier.category || 'General'}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        <div>{supplier.email || 'No email'}</div>
                        <div className="text-gray-500 dark:text-gray-400">{supplier.phone || 'No phone'}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(supplier.status || 'active')}`}>
                        {supplier.status || 'active'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {supplier.performance ? (
                        <div className="text-sm">
                          <div className={`font-medium ${getPerformanceColor(supplier.performance.qualityRating)}`}>
                            ⭐ {supplier.performance.qualityRating.toFixed(1)}
                          </div>
                          <div className="text-gray-500 dark:text-gray-400">
                            {supplier.performance.totalOrders} orders
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">No data</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            setSelectedSupplier(supplier);
                            setShowForm(true);
                          }}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteSupplier(supplier.id)}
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

        {/* Supplier Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {selectedSupplier ? 'Edit Supplier' : 'Add Supplier'}
                </h2>
                <button
                  onClick={() => {
                    setShowForm(false);
                    setSelectedSupplier(null);
                  }}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                >
                  ✕
                </button>
              </div>
              <AccessibleForm
                onSubmit={handleCreateSupplier}
                fields={[
                  { name: 'name', label: 'Name', type: 'text', required: true },
                  { name: 'contactInfo', label: 'Contact Info', type: 'text', required: false },
                  { name: 'email', label: 'Email', type: 'email', required: false },
                  { name: 'phone', label: 'Phone', type: 'tel', required: false },
                  { name: 'address', label: 'Address', type: 'textarea', required: false },
                  {
                    name: 'status', label: 'Status', type: 'select', required: true, options: [
                      { value: 'active', label: 'Active' },
                      { value: 'inactive', label: 'Inactive' },
                      { value: 'pending', label: 'Pending' }
                    ]
                  },
                  { name: 'category', label: 'Category', type: 'text', required: true }
                ]}
                submitLabel={selectedSupplier ? 'Update Supplier' : 'Add Supplier'}
                loading={loading}
                initialValues={selectedSupplier ? {
                  name: selectedSupplier.name,
                  contactInfo: selectedSupplier.contactInfo || '',
                  email: selectedSupplier.email || '',
                  phone: selectedSupplier.phone || '',
                  address: selectedSupplier.address || '',
                  status: selectedSupplier.status || 'active',
                  category: selectedSupplier.category || 'General'
                } : undefined}
              />
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && supplierToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Confirm Delete</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Are you sure you want to delete supplier "{supplierToDelete.name}"? This action cannot be undone.
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={cancelDeleteSupplier}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteSupplier}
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

export default Suppliers; 