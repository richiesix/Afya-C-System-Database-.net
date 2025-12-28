import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Product, Supplier, CreatePurchaseDto } from '../types';
import type { Purchase as PurchaseType } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { AuditLogService } from '../services/auditLogService';

const Purchase: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<PurchaseType[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [purchaseItems, setPurchaseItems] = useState<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    expiryDate: string;
  }[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      let productsRes, suppliersRes, purchasesRes;

      try {
        [productsRes, suppliersRes, purchasesRes] = await Promise.all([
          api.get('/api/products'),
          api.get('/api/suppliers'),
          api.get('/api/purchases')
        ]);
        setProducts(productsRes.data);
        setSuppliers(suppliersRes.data);
        setPurchases(purchasesRes.data);
      } catch (apiError) {
        console.warn('API calls failed, loading from local storage:', apiError);

        // Load from local storage as fallback
        const localProducts = JSON.parse(localStorage.getItem('pharmacy_products') || '[]');
        const localSuppliers = JSON.parse(localStorage.getItem('pharmacy_suppliers') || '[]');
        const localPurchases = JSON.parse(localStorage.getItem('pharmacy_purchases') || '[]');

        setProducts(localProducts);
        setSuppliers(localSuppliers);
        setPurchases(localPurchases);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setMessage('Error loading data');
    }
  };

  const addPurchaseItem = () => {
    setPurchaseItems([
      ...purchaseItems,
      {
        productId: '0',
        productName: '',
        quantity: 0,
        unitPrice: 0,
        expiryDate: ''
      }
    ]);
  };

  const updatePurchaseItem = (index: number, field: string, value: any) => {
    const updatedItems = [...purchaseItems];
    updatedItems[index] = { ...updatedItems[index], [field]: value };

    // Update product name when product is selected
    if (field === 'productId') {
      const product = products.find(p => p.id === value);
      if (product) {
        updatedItems[index].productName = product.name;
        updatedItems[index].unitPrice = product.unitPrice;
      }
    }

    setPurchaseItems(updatedItems);
  };

  const removePurchaseItem = (index: number) => {
    setPurchaseItems(purchaseItems.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    return purchaseItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedSupplier) {
      setMessage('Please select a supplier');
      return;
    }

    if (purchaseItems.length === 0) {
      setMessage('Please add at least one item');
      return;
    }

    setLoading(true);
    try {
      const purchaseData = {
        SupplierID: selectedSupplier.id,
        PurchaseItems: purchaseItems.map(item => ({
          ProductID: item.productId,
          Quantity: item.quantity,
          UnitPrice: item.unitPrice,
          ExpiryDate: new Date(item.expiryDate).toISOString()
        }))
      };

      console.log('Creating purchase with data:', purchaseData);

      let response;
      try {
        response = await api.post('/api/purchases', purchaseData);
        console.log('Purchase created successfully via API:', response.data);
      } catch (apiError: any) {
        console.warn('API call failed, using local fallback:', apiError);

        // Fallback: Store purchase locally
        const localPurchases = JSON.parse(localStorage.getItem('pharmacy_purchases') || '[]');
        const newPurchase: PurchaseType = {
          id: (Math.max(...localPurchases.map((p: any) => parseInt(p.id) || 0), 0) + 1).toString(),
          purchaseID: (Math.max(...localPurchases.map((p: any) => parseInt(p.purchaseID) || 0), 0) + 1).toString(),
          date: new Date().toISOString(),
          supplierID: selectedSupplier.id,
          totalAmount: calculateTotal(),
          supplierName: selectedSupplier.name,
          purchaseItems: purchaseItems.map((item, index) => ({
            purchaseItemID: (Date.now() + index).toString(), // Generate unique string ID
            productID: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            expiryDate: item.expiryDate,
            totalPrice: item.quantity * item.unitPrice
          }))
        };

        localPurchases.push(newPurchase);
        localStorage.setItem('pharmacy_purchases', JSON.stringify(localPurchases));

        // Update local state
        setPurchases(prev => [...prev, newPurchase]);

        response = { data: newPurchase };
        console.log('Purchase created successfully via local storage:', newPurchase);
      }

      // Log the purchase creation
      if (user) {
        try {
          await AuditLogService.logPurchaseCreated(
            user.userID.toString() || 'unknown',
            user.username || 'unknown',
            response.data
          );
          console.log('Purchase logged to audit trail');
        } catch (logError) {
          console.warn('Failed to log purchase to audit trail:', logError);
        }
      }

      // Reset form
      setSelectedSupplier(null);
      setPurchaseItems([]);
      setShowForm(false);
      setMessage('Purchase order created successfully!');

      // Reload data
      loadData();
    } catch (error: any) {
      console.error('Error creating purchase:', error);

      // Provide more specific error messages
      let errorMessage = 'Error creating purchase order';

      if (error.response) {
        // Server responded with error
        console.error('Server error response:', error.response);
        if (error.response.data && error.response.data.message) {
          errorMessage = `Server error: ${error.response.data.message}`;
        } else if (error.response.status === 401) {
          errorMessage = 'Authentication required. Please log in again.';
        } else if (error.response.status === 400) {
          errorMessage = 'Invalid purchase data. Please check your inputs.';
        } else if (error.response.status === 404) {
          errorMessage = 'Purchase service not found. Please check server status.';
        } else if (error.response.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        }
      } else if (error.request) {
        // Network error
        console.error('Network error:', error.request);
        errorMessage = 'Network error. Please check your connection and try again.';
      } else {
        // Other error
        console.error('Other error:', error.message);
        errorMessage = `Error: ${error.message}`;
      }

      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const filteredPurchases = purchases.filter(purchase => {
    const supplier = suppliers.find(s => s.id === purchase.supplierID);
    return supplier?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      purchase.purchaseID.toString().includes(searchTerm);
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors duration-300">
      <div className="container-responsive py-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white text-xl">📦</span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                Purchase Management
              </h1>
              <p className="text-gray-600 dark:text-gray-300">
                Create purchase orders and manage stock receipts
              </p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="group bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <span className="text-white text-lg">📋</span>
                  </div>
                  <span className="text-blue-500 text-sm">📈</span>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Purchases</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {purchases.length}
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
                    <span className="text-white text-lg">🏢</span>
                  </div>
                  <span className="text-green-500 text-sm">📊</span>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Suppliers</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors">
                    {suppliers.length}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Available</p>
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
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Value</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    Tsh {purchases.reduce((sum, p) => sum + p.totalAmount, 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">All time</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Message Alert */}
        {message && (
          <div className={`mb-6 p-4 rounded-xl shadow-lg border-l-4 ${message.includes('Error')
            ? 'bg-red-50 border-red-400 text-red-700 dark:bg-red-900/20 dark:border-red-500 dark:text-red-200'
            : 'bg-green-50 border-green-400 text-green-700 dark:bg-green-900/20 dark:border-green-500 dark:text-green-200'
            }`}>
            <div className="flex items-center">
              <span className="text-xl mr-3">
                {message.includes('Error') ? '❌' : '✅'}
              </span>
              <span className="font-medium">{message}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Purchase Form */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Create Purchase Order</h2>
                <button
                  onClick={() => setShowForm(!showForm)}
                  className="px-4 py-2 bg-white/20 text-white rounded-lg hover:bg-white/30 transition-all duration-300 backdrop-blur-sm border border-white/30"
                >
                  {showForm ? 'Cancel' : 'New Purchase'}
                </button>
              </div>
            </div>

            {showForm && (
              <div className="p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Supplier Selection */}
                  <div className="group">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Supplier *
                    </label>
                    <select
                      value={selectedSupplier?.id || ''}
                      onChange={(e) => {
                        const supplier = suppliers.find(s => s.id === e.target.value);
                        setSelectedSupplier(supplier || null);
                      }}
                      required
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-all duration-300 group-hover:border-blue-400"
                    >
                      <option value="">Select Supplier</option>
                      {suppliers.map(supplier => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Purchase Items */}
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Purchase Items</h3>
                      <button
                        type="button"
                        onClick={addPurchaseItem}
                        className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                      >
                        <span className="mr-2">➕</span>
                        Add Item
                      </button>
                    </div>

                    <div className="space-y-4">
                      {purchaseItems.map((item, index) => (
                        <div key={index} className="group bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all duration-300">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                Product
                              </label>
                              <select
                                value={item.productId}
                                onChange={(e) => updatePurchaseItem(index, 'productId', parseInt(e.target.value))}
                                required
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all duration-300"
                              >
                                <option value="">Select Product</option>
                                {products.map(product => (
                                  <option key={product.id} value={product.id}>
                                    {product.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                Quantity
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => updatePurchaseItem(index, 'quantity', parseInt(e.target.value))}
                                required
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all duration-300"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                Unit Price (Tsh)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.unitPrice}
                                onChange={(e) => updatePurchaseItem(index, 'unitPrice', parseFloat(e.target.value))}
                                required
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all duration-300"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                Expiry Date
                              </label>
                              <input
                                type="date"
                                value={item.expiryDate}
                                onChange={(e) => updatePurchaseItem(index, 'expiryDate', e.target.value)}
                                required
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all duration-300"
                              />
                            </div>
                          </div>
                          <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              Item Total: <span className="font-semibold text-gray-900 dark:text-white">Tsh {Math.round(item.quantity * item.unitPrice).toLocaleString()}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removePurchaseItem(index)}
                              className="px-3 py-1 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all duration-300"
                            >
                              🗑️ Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Total */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
                    <div className="flex justify-between items-center">
                      <span className="text-xl font-bold text-gray-900 dark:text-white">Total Amount:</span>
                      <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">Tsh {Math.round(calculateTotal()).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transition-all duration-300 font-semibold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none"
                  >
                    {loading ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                        Creating Purchase...
                      </div>
                    ) : (
                      <div className="flex items-center justify-center">
                        <span className="mr-2">📦</span>
                        Create Purchase Order
                      </div>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Purchase History */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="bg-gradient-to-r from-purple-500 to-pink-600 px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Purchase History</h2>
                <div className="flex items-center space-x-2">
                  <span className="text-white/80 text-sm">📊</span>
                  <span className="text-white/80 text-sm">{purchases.length} orders</span>
                </div>
              </div>
            </div>

            <div className="p-6">
              {/* Search */}
              <div className="mb-6">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search purchases..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-4 py-3 pl-10 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white transition-all duration-300"
                  />
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">🔍</span>
                </div>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {filteredPurchases.length > 0 ? (
                  filteredPurchases.map(purchase => (
                    <div key={purchase.purchaseID} className="group bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all duration-300">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                            <span className="text-white text-sm font-bold">#{purchase.purchaseID}</span>
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                              Purchase #{purchase.purchaseID}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              📦 {suppliers.find(s => s.id === purchase.supplierID)?.name || 'Unknown Supplier'}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-500">
                              📅 {new Date(purchase.date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-gray-900 dark:text-white">
                            Tsh {Math.round(purchase.totalAmount).toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {purchase.purchaseItems.length} items
                          </div>
                        </div>
                      </div>

                      {/* Purchase Items Preview */}
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                        <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Items:</div>
                        <div className="flex flex-wrap gap-1">
                          {purchase.purchaseItems.slice(0, 3).map((item, index) => (
                            <span key={index} className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded-full text-xs">
                              {item.productName} ({item.quantity})
                            </span>
                          ))}
                          {purchase.purchaseItems.length > 3 && (
                            <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full text-xs">
                              +{purchase.purchaseItems.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <div className="text-gray-400 text-6xl mb-4">📦</div>
                    <p className="text-gray-600 dark:text-gray-400">No purchases found</p>
                    <p className="text-sm text-gray-500 dark:text-gray-500">Create your first purchase order to get started</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Purchase; 