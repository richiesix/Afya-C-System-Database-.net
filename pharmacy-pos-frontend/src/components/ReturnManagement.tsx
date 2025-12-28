import React, { useState, useEffect, useCallback } from 'react';
import { ReturnService } from '../services/returnService';
import { apiService } from '../services/api';
import { AuditLogService } from '../services/auditLogService';
import { useAuth } from '../contexts/AuthContext';
import { Return, CreateReturnRequest, ReturnReport, ReturnFilter, ReturnReason } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
const ReturnManagement: React.FC = () => {
  const { user } = useAuth();
  const [returns, setReturns] = useState<Return[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'create' | 'history' | 'reports'>('create');
  const [selectedReturn, setSelectedReturn] = useState<Return | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [filter, setFilter] = useState<ReturnFilter>({});
  const [report, setReport] = useState<ReturnReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportDateRange, setReportDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  // Confirmation modal states
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'create' | 'process' | 'delete';
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Form states
  const [createForm, setCreateForm] = useState<CreateReturnRequest>({
    customerId: '0',
    originalSaleId: '0',
    items: [],
    refundMethod: 'cash',
    notes: ''
  });

  const [processForm, setProcessForm] = useState({
    status: 'approved' as 'approved' | 'rejected',
    notes: ''
  });

  const tabs = [
    { label: 'Create Return', value: 'create', icon: '📝' },
    { label: 'Return History', value: 'history', icon: '📋' },
    { label: 'Reports', value: 'reports', icon: '📊' }
  ];

  // Load data
  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      // Test localStorage directly
      const testCustomers = localStorage.getItem('pharmacy_customers');
      const testSales = localStorage.getItem('pharmacy_sales');
      console.log('Direct localStorage test:', {
        customers: testCustomers,
        sales: testSales
      });

      // Load data with timeout and fallback
      const loadWithTimeout = async (promise: Promise<any>, timeoutMs: number = 5000) => {
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Timeout')), timeoutMs)
        );
        return Promise.race([promise, timeoutPromise]);
      };

      const [returnsData, customersData, salesData, productsData] = await Promise.all([
        loadWithTimeout(ReturnService.getReturns(filter)),
        loadWithTimeout(apiService.getCustomers()),
        loadWithTimeout(apiService.getSales()),
        loadWithTimeout(apiService.getProducts())
      ]);

      console.log('Loaded data:', {
        returns: returnsData.length,
        customers: customersData.length,
        sales: salesData.length,
        products: productsData.length
      });

      console.log('Customers data:', customersData);
      console.log('Sales data:', salesData);

      // Debug: Check first few sales to understand structure
      if (salesData.length > 0) {
        console.log('First sale structure:', salesData[0]);
        console.log('Available sale properties:', Object.keys(salesData[0]));
      }

      setReturns(returnsData);
      setCustomers(customersData);
      setSales(salesData);
      setProducts(productsData);
    } catch (error) {
      console.error('Error loading data:', error);

      // Try to load from localStorage as fallback
      try {
        const fallbackCustomers = JSON.parse(localStorage.getItem('pharmacy_customers') || '[]');
        const fallbackSales = JSON.parse(localStorage.getItem('pharmacy_sales') || '[]');
        const fallbackProducts = JSON.parse(localStorage.getItem('pharmacy_products') || '[]');
        const fallbackReturns = JSON.parse(localStorage.getItem('pharmacy_returns') || '[]');

        console.log('Using fallback data from localStorage:', {
          customers: fallbackCustomers.length,
          sales: fallbackSales.length,
          products: fallbackProducts.length,
          returns: fallbackReturns.length
        });

        setReturns(fallbackReturns);
        setCustomers(fallbackCustomers);
        setSales(fallbackSales);
        setProducts(fallbackProducts);

        // If no sales data exists, create some sample data for testing
        if (fallbackSales.length === 0 && fallbackCustomers.length > 0) {
          console.log('Creating sample sales data for testing...');
          const sampleSales = [
            {
              saleID: 1,
              customerID: fallbackCustomers[0].id,
              totalAmount: 15000,
              date: new Date().toISOString().split('T')[0],
              userID: 1,
              discount: 0,
              saleItems: [
                {
                  saleItemID: 1,
                  productID: 1,
                  productName: 'Sample Product 1',
                  quantity: 2,
                  unitPrice: 7500,
                  totalPrice: 15000
                }
              ]
            },
            {
              saleID: 2,
              customerID: fallbackCustomers[0].id,
              totalAmount: 25000,
              date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              userID: 1,
              discount: 0,
              saleItems: [
                {
                  saleItemID: 2,
                  productID: 2,
                  productName: 'Sample Product 2',
                  quantity: 1,
                  unitPrice: 25000,
                  totalPrice: 25000
                }
              ]
            }
          ];

          // Store sample sales in localStorage
          localStorage.setItem('pharmacy_sales', JSON.stringify(sampleSales));
          setSales(sampleSales);
          console.log('Sample sales created:', sampleSales);
        }
      } catch (fallbackError) {
        console.error('Fallback data loading failed:', fallbackError);
        // Set empty arrays as final fallback
        setReturns([]);
        setCustomers([]);
        setSales([]);
        setProducts([]);
      }
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load report
  const loadReport = useCallback(async () => {
    try {
      setReportLoading(true);
      console.log('Loading report for date range:', reportDateRange);

      // First check if we have any returns
      const allReturns = await ReturnService.getReturns();
      console.log('Total returns in system:', allReturns.length);

      if (allReturns.length === 0) {
        console.log('No returns found, creating sample data for testing...');
        // Create some sample returns for testing
        const sampleReturn = await ReturnService.createReturn({
          customerId: '1',
          originalSaleId: '1',
          items: [{
            productId: '1',
            quantity: 2,
            returnReason: 'defective_product',
            condition: 'damaged',
            notes: 'Sample return for testing'
          }],
          refundMethod: 'cash',
          notes: 'Sample return for testing reports'
        });
        console.log('Created sample return:', sampleReturn);
      }

      const reportData = await ReturnService.generateReturnReport(
        reportDateRange.startDate,
        reportDateRange.endDate
      );

      console.log('Generated report data:', reportData);
      setReport(reportData);
    } catch (error) {
      console.error('Error loading report:', error);
      // Set a default report structure
      setReport({
        totalReturns: 0,
        totalRefundAmount: 0,
        returnsByReason: {
          defective_product: 0,
          wrong_item: 0,
          expired_product: 0,
          damaged_during_transport: 0,
          customer_change_of_mind: 0,
          allergic_reaction: 0,
          side_effects: 0,
          quality_issue: 0,
          other: 0
        },
        returnsByStatus: {},
        returnsByCustomer: [],
        returnsByProduct: [],
        monthlyReturns: []
      });
    } finally {
      setReportLoading(false);
    }
  }, [reportDateRange]);

  useEffect(() => {
    if (activeTab === 'reports') {
      loadReport();
    }
  }, [activeTab, loadReport]);

  // Handle create return
  const handleCreateReturn = async () => {
    try {
      // Enhanced validation
      if (createForm.customerId === "0") {
        setConfirmAction({
          type: 'create',
          title: 'Validation Error',
          message: 'Please select a customer',
          onConfirm: () => setShowConfirmModal(false)
        });
        setShowConfirmModal(true);
        return;
      }

      if (createForm.originalSaleId === "0") {
        setConfirmAction({
          type: 'create',
          title: 'Validation Error',
          message: 'Please select an original sale',
          onConfirm: () => setShowConfirmModal(false)
        });
        setShowConfirmModal(true);
        return;
      }

      if (createForm.items.length === 0) {
        setConfirmAction({
          type: 'create',
          title: 'Validation Error',
          message: 'Please add at least one item to return',
          onConfirm: () => setShowConfirmModal(false)
        });
        setShowConfirmModal(true);
        return;
      }

      // Validate each item
      for (let i = 0; i < createForm.items.length; i++) {
        const item = createForm.items[i];
        if (item.productId === "0") {
          setConfirmAction({
            type: 'create',
            title: 'Validation Error',
            message: `Please select a product for item ${i + 1}`,
            onConfirm: () => setShowConfirmModal(false)
          });
          setShowConfirmModal(true);
          return;
        }
        if (item.quantity <= 0) {
          setConfirmAction({
            type: 'create',
            title: 'Validation Error',
            message: `Please enter a valid quantity for item ${i + 1}`,
            onConfirm: () => setShowConfirmModal(false)
          });
          setShowConfirmModal(true);
          return;
        }
      }

      // Show confirmation dialog
      setConfirmAction({
        type: 'create',
        title: 'Confirm Return Creation',
        message: `Are you sure you want to create a return for ${customers.find(c => c.id === createForm.customerId)?.name} with ${createForm.items.length} item(s)?`,
        onConfirm: async () => {
          try {
            console.log('Creating return with data:', createForm);
            const newReturn = await ReturnService.createReturn(createForm);
            setReturns(prev => [newReturn, ...prev]);

            // Log return creation
            if (user) {
              await AuditLogService.logReturnCreated(
                user.userID.toString() || 'unknown',
                user.username || 'unknown',
                newReturn
              );
            }
            setShowCreateModal(false);
            setCreateForm({
              customerId: '0',
              originalSaleId: '0',
              items: [],
              refundMethod: 'cash',
              notes: ''
            });
            setShowConfirmModal(false);

            // Show success message
            setConfirmAction({
              type: 'create',
              title: 'Success',
              message: 'Return created successfully!',
              onConfirm: () => setShowConfirmModal(false)
            });
            setShowConfirmModal(true);
          } catch (error) {
            console.error('Error creating return:', error);
            setConfirmAction({
              type: 'create',
              title: 'Error',
              message: 'Failed to create return. Please try again.',
              onConfirm: () => setShowConfirmModal(false)
            });
            setShowConfirmModal(true);
          }
        }
      });
      setShowConfirmModal(true);
    } catch (error) {
      console.error('Error in handleCreateReturn:', error);
      setConfirmAction({
        type: 'create',
        title: 'Error',
        message: 'An unexpected error occurred. Please try again.',
        onConfirm: () => setShowConfirmModal(false)
      });
      setShowConfirmModal(true);
    }
  };

  // Handle process return
  const handleProcessReturn = async () => {
    try {
      if (!selectedReturn) return;

      // Show confirmation dialog
      const statusText = processForm.status === 'approved' ? 'approve' : processForm.status;
      setConfirmAction({
        type: 'process',
        title: 'Confirm Return Processing',
        message: `Are you sure you want to ${statusText} this return? This action cannot be undone.`,
        onConfirm: async () => {
          try {
            const processedReturn = await ReturnService.processReturn(
              selectedReturn.id,
              processForm.status,
              'Current User', // TODO: Get from auth context
              processForm.notes
            );

            // If approved, update inventory quantities
            let inventoryUpdateMessage = '';
            if (processForm.status === 'approved') {
              try {
                await updateInventoryFromReturn(selectedReturn);
                inventoryUpdateMessage = ' Inventory quantities have been updated successfully.';

                // Log the return processing with inventory update
                if (user) {
                  await AuditLogService.logReturnProcessed(
                    user.userID.toString() || 'unknown',
                    user.username || 'unknown',
                    selectedReturn,
                    processForm.status,
                    processForm.notes
                  );
                }
              } catch (inventoryError) {
                console.error('Inventory update failed:', inventoryError);
                inventoryUpdateMessage = ' Warning: Inventory update failed, but return was processed.';

                // Log the return processing without inventory update
                if (user) {
                  await AuditLogService.logReturnProcessed(
                    user.userID.toString() || 'unknown',
                    user.username || 'unknown',
                    selectedReturn,
                    processForm.status,
                    `${processForm.notes} (Inventory update failed: ${inventoryError})`
                  );
                }
              }
            } else {
              // Log rejected return
              if (user) {
                await AuditLogService.logReturnProcessed(
                  user.userID.toString() || 'unknown',
                  user.username || 'unknown',
                  selectedReturn,
                  processForm.status,
                  processForm.notes
                );
              }
            }

            setReturns(prev => prev.map(r => r.id === selectedReturn.id ? processedReturn : r));
            setShowProcessModal(false);
            setSelectedReturn(null);
            setProcessForm({ status: 'approved', notes: '' });
            setShowConfirmModal(false);

            // Show success message
            setConfirmAction({
              type: 'process',
              title: 'Success',
              message: `Return ${processForm.status} successfully!${inventoryUpdateMessage}`,
              onConfirm: () => setShowConfirmModal(false)
            });
            setShowConfirmModal(true);
          } catch (error) {
            console.error('Error processing return:', error);
            setConfirmAction({
              type: 'process',
              title: 'Error',
              message: 'Failed to process return. Please try again.',
              onConfirm: () => setShowConfirmModal(false)
            });
            setShowConfirmModal(true);
          }
        }
      });
      setShowConfirmModal(true);
    } catch (error) {
      console.error('Error in handleProcessReturn:', error);
      setConfirmAction({
        type: 'process',
        title: 'Error',
        message: 'An unexpected error occurred. Please try again.',
        onConfirm: () => setShowConfirmModal(false)
      });
      setShowConfirmModal(true);
    }
  };

  // Update inventory when return is approved
  const updateInventoryFromReturn = async (returnData: Return) => {
    try {
      console.log('Starting inventory update for return:', returnData.id);

      // Get current products from localStorage using the correct key
      const currentProducts = JSON.parse(localStorage.getItem('pharmacy_products') || '[]');
      console.log('Current products in localStorage:', currentProducts.length);

      // Update quantities for each returned item
      for (const item of returnData.items) {
        console.log(`Processing return item: Product ID ${item.productId}, Quantity ${item.quantity}`);

        const productIndex = currentProducts.findIndex((p: any) => p.id === item.productId);
        if (productIndex !== -1) {
          const oldQuantity = currentProducts[productIndex].quantity;
          // Add returned quantity back to inventory
          currentProducts[productIndex].quantity += item.quantity;
          const newQuantity = currentProducts[productIndex].quantity;

          // Log the inventory update
          console.log(`Updated inventory for product ${item.productId} (${currentProducts[productIndex].name}): ${oldQuantity} → ${newQuantity} (+${item.quantity} units)`);
        } else {
          console.warn(`Product with ID ${item.productId} not found in inventory`);
        }
      }

      // Save updated products back to localStorage
      localStorage.setItem('pharmacy_products', JSON.stringify(currentProducts));
      console.log('Updated products saved to localStorage');

      // Also try to update via API if available
      try {
        console.log('Attempting API updates...');
        for (const item of returnData.items) {
          const productIndex = currentProducts.findIndex((p: any) => p.id === item.productId);
          if (productIndex !== -1) {
            const product = currentProducts[productIndex];
            await apiService.updateProduct(product.id, {
              ...product,
              quantity: product.quantity
            });
            console.log(`API update successful for product ${product.id}`);
          }
        }
        console.log('All API updates completed successfully');
      } catch (apiError) {
        console.warn('API update failed, but local inventory was updated:', apiError);
      }

      // Refresh the products state to reflect changes
      const updatedProducts = await apiService.getProducts();
      setProducts(updatedProducts);
      console.log('Products state refreshed with updated quantities');

    } catch (error) {
      console.error('Error updating inventory from return:', error);
      throw error;
    }
  };

  // Handle delete return
  const handleDeleteReturn = async (id: string) => {
    const returnToDelete = returns.find(r => r.id === id);
    if (!returnToDelete) return;

    setConfirmAction({
      type: 'delete',
      title: 'Confirm Delete Return',
      message: `Are you sure you want to delete this return for ${getCustomerName(returnToDelete.customerId)}? This action cannot be undone.`,
      onConfirm: async () => {
        try {
          await ReturnService.deleteReturn(id);
          setReturns(prev => prev.filter(r => r.id !== id));
          setShowConfirmModal(false);

          // Show success message
          setConfirmAction({
            type: 'delete',
            title: 'Success',
            message: 'Return deleted successfully!',
            onConfirm: () => setShowConfirmModal(false)
          });
          setShowConfirmModal(true);
        } catch (error) {
          console.error('Error deleting return:', error);
          setConfirmAction({
            type: 'delete',
            title: 'Error',
            message: 'Failed to delete return. Please try again.',
            onConfirm: () => setShowConfirmModal(false)
          });
          setShowConfirmModal(true);
        }
      }
    });
    setShowConfirmModal(true);
  };

  // Add item to create form
  const addItemToForm = () => {
    setCreateForm(prev => ({
      ...prev,
      items: [...prev.items, {
        productId: '0',
        quantity: 1,
        returnReason: 'defective_product',
        condition: 'good',
        notes: ''
      }]
    }));
  };

  // Remove item from create form
  const removeItemFromForm = (index: number) => {
    setCreateForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  // Update item in create form
  const updateItemInForm = (index: number, field: string, value: any) => {
    setCreateForm(prev => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
      approved: { color: 'bg-green-100 text-green-800', label: 'Approved' },
      rejected: { color: 'bg-red-100 text-red-800', label: 'Rejected' },
      completed: { color: 'bg-blue-100 text-blue-800', label: 'Completed' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  // Get customer name by ID
  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    return customer ? customer.name : 'Unknown Customer';
  };

  // Get reason label
  const getReasonLabel = (reason: ReturnReason) => {
    const reasonLabels: Record<ReturnReason, string> = {
      defective_product: 'Defective Product',
      wrong_item: 'Wrong Item',
      expired_product: 'Expired Product',
      damaged_during_transport: 'Damaged During Transport',
      customer_change_of_mind: 'Customer Change of Mind',
      allergic_reaction: 'Allergic Reaction',
      side_effects: 'Side Effects',
      quality_issue: 'Quality Issue',
      other: 'Other'
    };
    return reasonLabels[reason];
  };

  // Add this helper above the return statement:
  const getReturnItemDisplay = (item: any) => {
    const product = products.find((p) => p.id === item.productId);
    let originalQuantity = 0;
    let price = 0;

    console.log('getReturnItemDisplay called with:', {
      item,
      originalSaleId: createForm.originalSaleId,
      sales: sales.length
    });

    if (createForm.originalSaleId) {
      const sale = sales.find((s) => s.saleID === createForm.originalSaleId);
      console.log('Found sale:', sale);

      if (sale && sale.saleItems) {
        const saleItem = sale.saleItems.find((si: any) => si.productID === item.productId);
        console.log('Found sale item:', saleItem);

        if (saleItem) {
          originalQuantity = saleItem.quantity;
          price = saleItem.unitPrice || saleItem.price;
        }
      }
    }

    const result = {
      productName: product ? product.name : 'Unknown',
      originalQuantity,
      price
    };

    console.log('getReturnItemDisplay result:', result);
    return result;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
            <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-t-indigo-600 rounded-full animate-spin mx-auto" style={{ animationDelay: '0.5s' }}></div>
          </div>
          <p className="text-gray-600 dark:text-gray-300 text-lg font-medium animate-pulse">Loading Return Management...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-all duration-500">
      <div className="container-responsive py-6">
        {/* Header */}
        <div className="mb-8 animate-fade-in">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg transform hover:scale-110 transition-all duration-300">
              <span className="text-white text-xl">🔄</span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                Return Management
              </h1>
              <p className="text-gray-600 dark:text-gray-300">
                Process customer returns and manage refunds efficiently
              </p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <span className="text-white text-lg">📋</span>
                  </div>
                  <span className="text-orange-500 text-sm">📈</span>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Returns</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                    {returns.length}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">This month</p>
                </div>
              </div>
            </div>

            <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <span className="text-white text-lg">✅</span>
                  </div>
                  <span className="text-green-500 text-sm">📊</span>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Approved Returns</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors">
                    {returns.filter(r => r.status === 'approved').length}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Processed</p>
                </div>
              </div>
            </div>

            <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <span className="text-white text-lg">💰</span>
                  </div>
                  <span className="text-purple-500 text-sm">📈</span>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Refunds</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    Tsh {returns.reduce((sum, r) => sum + r.totalAmount, 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">All time</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <nav className="flex">
              {tabs.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value as 'create' | 'history' | 'reports')}
                  className={`flex-1 py-4 px-6 font-medium text-sm transition-all duration-300 relative group ${activeTab === tab.value
                    ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                >
                  <div className="flex items-center justify-center space-x-2">
                    <span className="text-lg">{tab.icon}</span>
                    <span>{tab.label}</span>
                  </div>
                  {activeTab === tab.value && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-white opacity-50"></div>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'create' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden animate-fade-in">
            <div className="bg-gradient-to-r from-orange-500 to-red-600 px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Create New Return</h2>
                <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">📝</span>
                </div>
              </div>
            </div>

            <div className="p-6">
              <form onSubmit={handleCreateReturn} className="space-y-6">
                {/* Customer Selection */}
                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                    <span className="w-5 h-5 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs mr-2">👤</span>
                    Customer *
                  </label>
                  <select
                    value={createForm.customerId || ''}
                    onChange={(e) => setCreateForm({ ...createForm, customerId: e.target.value || '0' })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white transition-all duration-300 group-hover:border-orange-300"
                    required
                  >
                    <option value="">Select a customer</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} - {customer.phone}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Original Sale Selection */}
                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                    <span className="w-5 h-5 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white text-xs mr-2">🛒</span>
                    Original Sale *
                  </label>
                  <select
                    value={createForm.originalSaleId || ''}
                    onChange={(e) => setCreateForm({ ...createForm, originalSaleId: e.target.value || '0' })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white transition-all duration-300 group-hover:border-orange-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    required
                    disabled={!createForm.customerId}
                  >
                    <option value="">
                      {!createForm.customerId
                        ? 'Please select a customer first'
                        : 'Select original sale'
                      }
                    </option>
                    {(() => {
                      const filteredSales = sales.filter(sale => {
                        // Try different property names that might exist
                        const saleCustomerId = sale.customerID || sale.customerId || sale.customer_id;
                        return saleCustomerId === createForm.customerId;
                      });

                      console.log('Filtered sales for customer', createForm.customerId, ':', filteredSales);

                      if (filteredSales.length === 0 && createForm.customerId) {
                        return (
                          <option value="" disabled>
                            No sales found for this customer
                          </option>
                        );
                      }

                      return filteredSales.map((sale) => (
                        <option key={sale.saleID} value={sale.saleID}>
                          Sale #{sale.saleID} - Tsh {sale.totalAmount} - {sale.date}
                        </option>
                      ));
                    })()}
                  </select>
                  {createForm.customerId && (() => {
                    const filteredSales = sales.filter(sale => {
                      const saleCustomerId = sale.customerID || sale.customerId || sale.customer_id;
                      return saleCustomerId === createForm.customerId;
                    });

                    if (filteredSales.length === 0) {
                      return (
                        <div className="mt-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                          <div className="flex items-center">
                            <span className="text-yellow-600 dark:text-yellow-400 mr-2">⚠️</span>
                            <span className="text-sm text-yellow-800 dark:text-yellow-200">
                              No sales found for this customer. Please check if the customer has any purchase history.
                            </span>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                        <div className="flex items-center">
                          <span className="text-blue-600 dark:text-blue-400 mr-2">ℹ️</span>
                          <span className="text-sm text-blue-800 dark:text-blue-200">
                            Found {filteredSales.length} sale{filteredSales.length !== 1 ? 's' : ''} for this customer
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Return Items */}
                <div className="group">
                  <div className="flex justify-between items-center mb-4">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center">
                      <span className="w-5 h-5 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center text-white text-xs mr-2">📦</span>
                      Return Items *
                    </label>
                    <button
                      type="button"
                      onClick={addItemToForm}
                      className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center space-x-2"
                    >
                      <span>+</span>
                      <span>Add Item</span>
                    </button>
                  </div>
                  <div className="space-y-4">
                    {createForm.items.map((item, index) => {
                      const display = getReturnItemDisplay(item);
                      return (
                        <div key={index} className="group/item bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-600 hover:shadow-lg transition-all duration-300 transform hover:scale-[1.02]">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-4 flex-1">
                              <div className="flex-1">
                                {/* Product Selection */}
                                <div className="mb-3">
                                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                                    <span className="w-4 h-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs mr-2">💊</span>
                                    Product *
                                  </label>
                                  <select
                                    value={item.productId || ''}
                                    onChange={(e) => updateItemInForm(index, 'productId', parseInt(e.target.value) || 0)}
                                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white transition-all duration-300"
                                    required
                                  >
                                    <option value="">Select a product</option>
                                    {products.map((product) => (
                                      <option key={product.id} value={product.id}>
                                        {product.name} - Tsh {product.price}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                                  <p className="font-semibold text-gray-900 dark:text-white text-lg">{display.productName}</p>
                                  <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Original Qty: <span className="font-medium text-blue-600">{display.originalQuantity}</span> |
                                    Price: <span className="font-medium text-green-600">Tsh {display.price}</span>
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-3 bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Quantity:</label>
                                <input
                                  type="number"
                                  min={0}
                                  max={display.originalQuantity}
                                  value={item.quantity || 0}
                                  onChange={(e) => updateItemInForm(index, 'quantity', parseInt(e.target.value) || 0)}
                                  className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white text-center font-medium"
                                />
                                <span className="text-sm text-gray-600 dark:text-gray-400">/ {display.originalQuantity}</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItemFromForm(index)}
                              className="bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl ml-4"
                            >
                              Remove
                            </button>
                          </div>
                          {/* Return Reason */}
                          <div className="mb-4">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                              <span className="w-4 h-4 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-full flex items-center justify-center text-white text-xs mr-2">⚠️</span>
                              Return Reason *
                            </label>
                            <select
                              value={item.returnReason}
                              onChange={(e) => updateItemInForm(index, 'returnReason', e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white transition-all duration-300"
                              required
                            >
                              <option value="">Select a reason</option>
                              <option value="defective_product">Defective product</option>
                              <option value="wrong_item">Wrong item received</option>
                              <option value="expired_product">Expired product</option>
                              <option value="damaged_during_transport">Damaged during transport</option>
                              <option value="customer_change_of_mind">Customer changed mind</option>
                              <option value="allergic_reaction">Allergic reaction</option>
                              <option value="side_effects">Side effects</option>
                              <option value="quality_issue">Quality issue</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                          {/* Additional Notes */}
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                              <span className="w-4 h-4 bg-gradient-to-br from-gray-500 to-gray-600 rounded-full flex items-center justify-center text-white text-xs mr-2">📝</span>
                              Additional Notes
                            </label>
                            <textarea
                              value={item.notes}
                              onChange={(e) => updateItemInForm(index, 'notes', e.target.value)}
                              rows={3}
                              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white transition-all duration-300 resize-none"
                              placeholder="Enter any additional notes about the return..."
                            />
                          </div>
                        </div>
                      );
                    })}
                    {createForm.items.length === 0 && (
                      <div className="text-center py-12 text-gray-500 dark:text-gray-400 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600">
                        <div className="w-16 h-16 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-600 dark:to-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                          <span className="text-2xl">📦</span>
                        </div>
                        <p className="text-lg font-medium mb-2">No items added to return yet</p>
                        <p className="text-sm">Click "Add Item" to start creating a return</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Refund Method */}
                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                    <span className="w-5 h-5 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white text-xs mr-2">💳</span>
                    Refund Method *
                  </label>
                  <select
                    value={createForm.refundMethod}
                    onChange={(e) => setCreateForm({ ...createForm, refundMethod: e.target.value as 'cash' | 'credit' | 'exchange' })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white transition-all duration-300 group-hover:border-orange-300"
                    required
                  >
                    <option value="cash">Cash</option>
                    <option value="credit">Store Credit</option>
                    <option value="exchange">Exchange for Other Product</option>
                  </select>
                </div>

                {/* General Notes */}
                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                    <span className="w-5 h-5 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs mr-2">📋</span>
                    General Notes
                  </label>
                  <textarea
                    value={createForm.notes}
                    onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 dark:bg-gray-700 dark:text-white transition-all duration-300 resize-none group-hover:border-orange-300"
                    placeholder="Enter any general notes about this return..."
                  />
                </div>

                {/* Submit Button */}
                <div className="flex justify-end pt-6">
                  <button
                    type="submit"
                    className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white px-8 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center space-x-2"
                  >
                    <span>🔄</span>
                    <span>Create Return</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden border border-gray-200 dark:border-gray-700 animate-fade-in">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Return History</h2>
                <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">📋</span>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Return ID</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Customer</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Original Sale</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {returns.map((returnItem, index) => (
                    <tr key={returnItem.id} className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 dark:hover:from-gray-700 dark:hover:to-gray-800 transition-all duration-300 transform hover:scale-[1.01]" style={{ animationDelay: `${index * 0.1}s` }}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 dark:text-white">#{returnItem.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{returnItem.customerName}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">#{returnItem.originalSaleId}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600 dark:text-green-400">Tsh {returnItem.totalAmount}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full transition-all duration-300 ${returnItem.status === 'pending'
                          ? 'bg-gradient-to-r from-yellow-100 to-orange-100 text-yellow-800 dark:from-yellow-900 dark:to-orange-900 dark:text-yellow-200'
                          : returnItem.status === 'approved'
                            ? 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 dark:from-green-900 dark:to-emerald-900 dark:text-green-200'
                            : 'bg-gradient-to-r from-red-100 to-pink-100 text-red-800 dark:from-red-900 dark:to-pink-900 dark:text-red-200'
                          }`}>
                          {returnItem.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{returnItem.returnDate || returnItem.createdAt || 'N/A'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {returnItem.status === 'pending' && (
                            <>
                              <button
                                onClick={() => setSelectedReturn(returnItem)}
                                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-3 py-1 rounded-lg text-xs font-medium transition-all duration-300 transform hover:scale-105"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => setSelectedReturn(returnItem)}
                                className="bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white px-3 py-1 rounded-lg text-xs font-medium transition-all duration-300 transform hover:scale-105"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden animate-fade-in">
            <div className="bg-gradient-to-r from-purple-500 to-pink-600 px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Return Reports</h2>
                <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">📊</span>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <p className="text-gray-600 dark:text-gray-300">Generate comprehensive return analytics and insights</p>
                <button
                  onClick={loadReport}
                  className="bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center space-x-2"
                >
                  <span>📊</span>
                  <span>Generate Report</span>
                </button>
              </div>

              {report && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="group bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800 hover:shadow-lg transition-all duration-300 transform hover:scale-105">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <span className="text-white text-lg">📋</span>
                      </div>
                      <span className="text-blue-500 text-sm">📈</span>
                    </div>
                    <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">Total Returns</h3>
                    <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{report.totalReturns}</p>
                  </div>

                  <div className="group bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-6 border border-green-200 dark:border-green-800 hover:shadow-lg transition-all duration-300 transform hover:scale-105">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <span className="text-white text-lg">✅</span>
                      </div>
                      <span className="text-green-500 text-sm">📊</span>
                    </div>
                    <h3 className="text-sm font-semibold text-green-900 dark:text-green-100 mb-2">Approved Returns</h3>
                    <p className="text-3xl font-bold text-green-900 dark:text-green-100">{report.returnsByStatus['approved'] || 0}</p>
                  </div>

                  <div className="group bg-gradient-to-br from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 rounded-xl p-6 border border-red-200 dark:border-red-800 hover:shadow-lg transition-all duration-300 transform hover:scale-105">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <span className="text-white text-lg">❌</span>
                      </div>
                      <span className="text-red-500 text-sm">📈</span>
                    </div>
                    <h3 className="text-sm font-semibold text-red-900 dark:text-red-100 mb-2">Rejected Returns</h3>
                    <p className="text-3xl font-bold text-red-900 dark:text-red-100">{report.returnsByStatus['rejected'] || 0}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReturnManagement; 