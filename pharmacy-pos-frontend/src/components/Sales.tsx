import React, { useState, useEffect, useCallback } from 'react';
import { Product, Customer, Warehouse, WarehouseInventory, WarehouseProduct } from '../types';
import type { Sale } from '../types';
import BarcodeScanner from './BarcodeScanner';
import InvoicePrinter from './InvoicePrinter';
import { InventorySalesRelationshipService } from '../services/inventorySalesRelationshipService';
import { warehouseService } from '../services/warehouseService';
import { salesService } from '../services/salesService';
import { customerService } from '../services/customerService';
import { useAuth } from '../contexts/AuthContext';
import { useWarehouses } from '../contexts/WarehouseContext';

const Sales: React.FC = () => {
  const { user } = useAuth();
  const { activeWarehouses, loading: warehousesLoading, refreshWarehouses } = useWarehouses();

  const [products, setProducts] = useState<Product[]>([]);
  const [searchResults, setSearchResults] = useState<WarehouseProduct[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<Warehouse | null>(null);
  const [warehouseInventory, setWarehouseInventory] = useState<WarehouseInventory[]>([]);
  const [cart, setCart] = useState<{ product: Product; quantity: number; warehouseInventory?: WarehouseInventory }[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mobile'>('cash');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [currentStep, setCurrentStep] = useState(1);



  useEffect(() => {
    loadCustomers();
  }, []);

  // Auto-select first warehouse when warehouses are loaded
  useEffect(() => {
    if (activeWarehouses.length > 0 && !selectedWarehouse) {
      console.log('Sales: Auto-selecting first warehouse:', activeWarehouses[0].name);
      setSelectedWarehouse(activeWarehouses[0]);
      setCurrentStep(2);
    }
  }, [activeWarehouses, selectedWarehouse]);

  const loadWarehouseInventory = useCallback(async () => {
    if (!selectedWarehouse) return;

    try {
      const inventory = await warehouseService.getWarehouseInventory(selectedWarehouse.id);
      setWarehouseInventory(inventory);

      // Extract products from warehouse inventory
      const warehouseProducts = inventory
        .filter(item => item.product && item.quantity > 0)
        .map(item => ({
          ...item.product!,
          quantity: item.quantity, // Override with warehouse-specific quantity
          warehouseInventoryId: item.id
        }));

      setProducts(warehouseProducts);
    } catch (error) {
      console.error('Error loading warehouse inventory:', error);
      setMessage('Error loading warehouse inventory');
    }
  }, [selectedWarehouse]);

  useEffect(() => {
    if (selectedWarehouse) {
      loadWarehouseInventory();
      // Clear search when warehouse changes
      setSearchTerm('');
      setSearchResults([]);
    } else {
      setWarehouseInventory([]);
      setProducts([]);
      setSearchResults([]);
    }
  }, [selectedWarehouse, loadWarehouseInventory]);

  const handleProductSearch = useCallback(async (query: string) => {
    if (!selectedWarehouse) {
      setMessage('Please select a warehouse first');
      return;
    }

    setSearchLoading(true);
    try {
      const searchResult = await warehouseService.searchProducts(selectedWarehouse.id, query);
      setSearchResults(searchResult.products || []);

      // Show the enhanced message from the service
      if (searchResult.message) {
        setMessage(searchResult.message);
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (error) {
      console.error('Error searching products:', error);
      setMessage('Error searching products. Please try again.');
      setTimeout(() => setMessage(''), 3000);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }, [selectedWarehouse]);

  // Real-time product search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (selectedWarehouse && searchTerm.trim()) {
        handleProductSearch(searchTerm);
      } else {
        setSearchResults([]);
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, selectedWarehouse, handleProductSearch]);

  // New method to show all products in warehouse
  const showAllProducts = useCallback(async () => {
    if (!selectedWarehouse) {
      setMessage('Please select a warehouse first');
      return;
    }

    setSearchLoading(true);
    try {
      const allProducts = await warehouseService.getAllWarehouseProducts(selectedWarehouse.id);
      setSearchResults(allProducts);
      setSearchTerm(''); // Clear search term to show we're showing all

      if (allProducts.length === 0) {
        setMessage(`No products assigned to ${selectedWarehouse.name}. Contact admin to add products to this warehouse.`);
      } else {
        setMessage(`Showing all ${allProducts.length} products in ${selectedWarehouse.name}`);
      }
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error loading all products:', error);
      setMessage('Error loading warehouse products');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setSearchLoading(false);
    }
  }, [selectedWarehouse]);

  const loadCustomers = async () => {
    try {
      const customersData = await customerService.getCustomers();
      setCustomers(customersData);
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleBarcodeInput(barcodeInput);
  };

  const handleBarcodeDetected = (barcode: string) => {
    handleBarcodeInput(barcode);
  };

  const handleBarcodeInput = (barcode: string) => {
    const product = products.find(p => p.barcode === barcode);
    if (product) {
      addToCart(product);
      setBarcodeInput('');
      setMessage('Product added to cart!');
    } else {
      setMessage('Product not found');
    }
  };

  const addToCartFromSearch = (searchProduct: WarehouseProduct) => {
    // Convert WarehouseProduct to Product format
    const product: Product = {
      id: searchProduct.productId,
      name: searchProduct.productName,
      barcode: '',
      batchNo: searchProduct.batchNo,
      quantity: searchProduct.quantity,
      price: searchProduct.price,
      unitPrice: searchProduct.unitPrice,
      expiryDate: searchProduct.expiryDate,
      category: searchProduct.category,
      description: '',
      minimumStockLevel: 10,
      supplierId: '0',
      createdAt: '',
      updatedAt: ''
    };

    addToCart(product);
  };

  const addToCart = (product: Product) => {
    if (!selectedWarehouse) {
      setMessage('Please select a warehouse first');
      return;
    }

    // Find warehouse inventory for this product
    const inventoryItem = warehouseInventory.find(inv => inv.productId === product.id);
    if (!inventoryItem) {
      setMessage('Product not available in selected warehouse');
      return;
    }

    // Check if there's enough stock
    const existingItem = cart.find(item => item.product.id === product.id);
    const currentCartQuantity = existingItem ? existingItem.quantity : 0;
    const newQuantity = currentCartQuantity + 1;

    if (newQuantity > inventoryItem.quantity) {
      setMessage(`Cannot add more items. Only ${inventoryItem.quantity} available in ${selectedWarehouse.name}`);
      return;
    }

    if (existingItem) {
      setCart(cart.map(item =>
        item.product.id === product.id
          ? { ...item, quantity: newQuantity }
          : item
      ));
    } else {
      setCart([...cart, { product, quantity: 1, warehouseInventory: inventoryItem }]);
    }

    // Move to next step if this is the first item
    if (cart.length === 0) {
      setCurrentStep(3);
    }

    // Clear search and show success message
    setSearchTerm('');
    setSearchResults([]);
    setMessage(`${product.name} added to cart!`);
    setTimeout(() => setMessage(''), 2000);
  };

  const removeFromCart = (productId: string) => {
    const newCart = cart.filter(item => item.product.id !== productId);
    setCart(newCart);
    if (newCart.length === 0) {
      setCurrentStep(2);
    }
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
    } else {
      // Find warehouse inventory for this product
      const inventoryItem = warehouseInventory.find(inv => inv.productId === productId);
      if (!inventoryItem) {
        setMessage('Product not available in selected warehouse');
        return;
      }

      if (quantity > inventoryItem.quantity) {
        setMessage(`Cannot add more than ${inventoryItem.quantity} items. Only ${inventoryItem.quantity} available in ${selectedWarehouse?.name}`);
        return;
      }

      setCart(cart.map(item =>
        item.product.id === productId
          ? { ...item, quantity }
          : item
      ));
    }
  };

  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discountAmount = (subtotal * discount) / 100;
    return subtotal - discountAmount;
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setMessage('Cart is empty');
      return;
    }

    if (!selectedWarehouse) {
      setMessage('Please select a warehouse');
      return;
    }

    if (!user) {
      setMessage('User not authenticated');
      return;
    }

    setLoading(true);
    try {
      const saleData = {
        userID: user.userID,
        customerID: selectedCustomer?.id || null,
        warehouseId: selectedWarehouse.id,
        saleItems: cart.map(item => ({
          productID: item.product.id,
          quantity: item.quantity,
          unitPrice: item.product.price
        })),
        discount: discount
      };

      const response = await salesService.createSale(saleData);

      // Store the completed sale for invoice printing
      setLastSale(response);
      setShowInvoice(true);

      // Update analytics with the completed sale
      if (user) {
        await InventorySalesRelationshipService.updateAnalyticsOnSale(response, user.userID.toString());
      }

      // Clear cart and reset form
      setCart([]);
      setSelectedCustomer(null);
      setDiscount(0);
      setPaymentMethod('cash');
      setMessage('Sale completed successfully!');
      setCurrentStep(1);

      // Dispatch sales update event for analytics
      try {
        window.dispatchEvent(new CustomEvent('salesUpdated', { detail: response }));
        console.log('Sales update event dispatched');
      } catch (error) {
        console.error('Error dispatching sales update event:', error);
      }

      // Reload products to update stock
      loadWarehouseInventory();
    } catch (error) {
      console.error('Error processing sale:', error);
      setMessage('Error processing sale');
    } finally {
      setLoading(false);
    }
  };



  // Step indicator component
  const StepIndicator = () => (
    <div className="mb-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-4">
      <div className="flex items-center justify-between">
        {[
          { step: 1, title: 'Select Warehouse', icon: '🏢' },
          { step: 2, title: 'Add Products', icon: '🛒' },
          { step: 3, title: 'Review & Pay', icon: '💳' }
        ].map(({ step, title, icon }) => (
          <div key={step} className="flex items-center">
            <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors ${currentStep >= step
              ? 'bg-blue-600 border-blue-600 text-white'
              : 'bg-gray-100 border-gray-300 text-gray-400 dark:bg-gray-700 dark:border-gray-600'
              }`}>
              {currentStep > step ? '✓' : icon}
            </div>
            <div className="ml-3 hidden sm:block">
              <p className={`text-sm font-medium ${currentStep >= step ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'
                }`}>
                {title}
              </p>
            </div>
            {step < 3 && (
              <div className={`hidden sm:block mx-4 h-px w-12 lg:w-20 ${currentStep > step ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                }`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="container-mobile py-4 sm:py-8">
        {/* Header Section */}
        <div className="mb-6 sm:mb-8">
          <div className="text-center mb-4 sm:mb-6">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
              Sales & POS
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Process sales and manage point of sale operations
            </p>
          </div>
        </div>

        {/* Step Indicator */}
        <StepIndicator />

        {/* Notification */}
        {message && (
          <div className={`mb-4 sm:mb-6 p-3 sm:p-4 rounded-xl shadow-lg border-l-4 transition-all duration-300 ${message.includes('Error')
            ? 'bg-red-50 border-red-400 text-red-700 dark:bg-red-900/20 dark:border-red-500 dark:text-red-300'
            : message.includes('added to cart') || message.includes('completed successfully')
              ? 'bg-green-50 border-green-400 text-green-700 dark:bg-green-900/20 dark:border-green-500 dark:text-green-300'
              : 'bg-yellow-50 border-yellow-400 text-yellow-700 dark:bg-yellow-900/20 dark:border-yellow-500 dark:text-yellow-300'
            }`}>
            <div className="flex items-center">
              <span className="text-lg mr-2">
                {message.includes('Error') ? '❌' :
                  message.includes('added to cart') || message.includes('completed successfully') ? '✅' : '⚠️'}
              </span>
              <span className="text-sm sm:text-base font-medium">{message}</span>
            </div>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid-mobile-2 gap-4 sm:gap-6 lg:gap-8">
          {/* Left Column - Product Selection and Cart */}
          <div className="space-y-4 sm:space-y-6">
            {/* Product Search and Barcode */}
            <div className="mobile-card">
              <div className="mobile-card-header">
                <h3 className="mobile-card-title">Product Search</h3>
                <button
                  onClick={() => setShowBarcodeScanner(!showBarcodeScanner)}
                  className="mobile-btn-secondary text-xs sm:text-sm"
                >
                  {showBarcodeScanner ? '📷 Hide Scanner' : '📷 Show Scanner'}
                </button>
              </div>

              <div className="mobile-space-y">
                {/* Barcode Scanner */}
                {showBarcodeScanner && (
                  <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <BarcodeScanner
                      onBarcodeDetected={handleBarcodeDetected}
                      onClose={() => setShowBarcodeScanner(false)}
                      isOpen={showBarcodeScanner}
                    />
                  </div>
                )}

                {/* Manual Barcode Input */}
                <form onSubmit={handleBarcodeSubmit} className="mobile-form-group">
                  <label className="mobile-form-label">Barcode</label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      placeholder="Enter barcode..."
                      className="mobile-form-input flex-1"
                    />
                    <button type="submit" className="mobile-btn-primary whitespace-nowrap">
                      Add
                    </button>
                  </div>
                </form>

                {/* Enhanced Product Search */}
                <div className="mobile-form-group">
                  <div className="flex items-center justify-between mb-2">
                    <label className="mobile-form-label">🔍 Search Products</label>
                    <button
                      onClick={showAllProducts}
                      disabled={!selectedWarehouse || searchLoading}
                      className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-900/30 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      📋 Show All
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setSearchLoading(true);
                      }}
                      placeholder="Search by product name, batch number, or description..."
                      className="mobile-search pr-10"
                      disabled={!selectedWarehouse}
                    />
                    {searchLoading && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    💡 Tip: Use "Show All" to browse all products in this warehouse
                  </p>
                </div>

                {/* Search Results */}
                {searchTerm && (
                  <div className="max-h-64 sm:max-h-80 overflow-y-auto border border-gray-200 dark:border-gray-600 rounded-lg">
                    {searchLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-2"></div>
                        <span className="text-gray-600 dark:text-gray-400">Searching products...</span>
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="text-center py-8">
                        <span className="text-gray-400 text-2xl mb-2 block">🔍</span>
                        <p className="text-gray-500 dark:text-gray-400">No products found</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          Try different search terms or use "Show All"
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-200 dark:divide-gray-600">
                        {searchResults.map((product) => (
                          <div
                            key={product.id}
                            onClick={() => addToCartFromSearch(product)}
                            className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center">
                                <div className="flex-1">
                                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                    {product.productName}
                                  </p>
                                  <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500 dark:text-gray-400">
                                    <span>📦 Stock: {product.quantity}</span>
                                    <span>💰 Tsh {Math.round(product.price).toLocaleString()}</span>
                                    <span>📅 Batch: {product.batchNo}</span>
                                  </div>
                                  <div className="flex items-center mt-1 space-x-2">
                                    {product.quantity === 0 && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300">
                                        ❌ Out of Stock
                                      </span>
                                    )}
                                    {product.isLowStock && product.quantity > 0 && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300">
                                        ⚠️ Low Stock
                                      </span>
                                    )}
                                    {product.daysUntilExpiry <= 30 && product.daysUntilExpiry > 0 && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300">
                                        ⏰ Expires in {product.daysUntilExpiry} days
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <button
                                  className="ml-3 p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-full transition-colors disabled:opacity-50"
                                  disabled={product.quantity === 0}
                                >
                                  {product.quantity === 0 ? '🚫' : '➕'}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Show All Products Results (when not searching) */}
                {!searchTerm && searchResults.length > 0 && (
                  <div className="max-h-64 sm:max-h-80 overflow-y-auto border border-gray-200 dark:border-gray-600 rounded-lg">
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-2 border-b border-blue-200 dark:border-blue-800">
                      <p className="text-xs text-blue-700 dark:text-blue-300 font-medium">
                        📋 Showing all products in {selectedWarehouse?.name} ({searchResults.length} items)
                      </p>
                    </div>
                    <div className="divide-y divide-gray-200 dark:divide-gray-600">
                      {searchResults.map((product) => (
                        <div
                          key={product.id}
                          onClick={() => addToCartFromSearch(product)}
                          className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center">
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                  {product.productName}
                                </p>
                                <div className="flex items-center mt-1 space-x-3 text-xs text-gray-500 dark:text-gray-400">
                                  <span>📦 Stock: {product.quantity}</span>
                                  <span>💰 Tsh {Math.round(product.price).toLocaleString()}</span>
                                  <span>📅 Batch: {product.batchNo}</span>
                                </div>
                                <div className="flex items-center mt-1 space-x-2">
                                  {product.quantity === 0 && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300">
                                      ❌ Out of Stock
                                    </span>
                                  )}
                                  {product.isLowStock && product.quantity > 0 && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300">
                                      ⚠️ Low Stock
                                    </span>
                                  )}
                                  {product.daysUntilExpiry <= 30 && product.daysUntilExpiry > 0 && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300">
                                      ⏰ Expires in {product.daysUntilExpiry} days
                                    </span>
                                  )}
                                </div>
                              </div>
                              <button
                                className="ml-3 p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-full transition-colors disabled:opacity-50"
                                disabled={product.quantity === 0}
                              >
                                {product.quantity === 0 ? '🚫' : '➕'}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Warehouse Selection */}
            <div className="mobile-card">
              <div className="mobile-card-header">
                <div className="flex items-center justify-between">
                  <h3 className="mobile-card-title">Warehouse</h3>
                  <button
                    onClick={refreshWarehouses}
                    disabled={warehousesLoading}
                    className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded disabled:opacity-50"
                  >
                    <span className="mr-1">🔄</span>
                    {warehousesLoading ? 'Loading...' : 'Refresh'}
                  </button>
                </div>
              </div>

              <div className="mobile-form-group">
                <label className="mobile-form-label">Select Warehouse *</label>
                {warehousesLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-2"></div>
                    <span className="text-gray-600 dark:text-gray-400">Loading warehouses...</span>
                  </div>
                ) : activeWarehouses.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-red-600 dark:text-red-400 mb-2">⚠️ No active warehouses available</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Please add warehouses in Administration Panel</p>
                  </div>
                ) : (
                  <select
                    value={selectedWarehouse?.id || ''}
                    onChange={(e) => {
                      const warehouse = activeWarehouses.find(w => w.id === e.target.value);
                      setSelectedWarehouse(warehouse || null);
                      setCart([]); // Clear cart when warehouse changes
                      console.log('Sales: Warehouse selection changed to:', warehouse?.name);
                    }}
                    className="mobile-form-select"
                    required
                  >
                    <option value="">Select Warehouse ({activeWarehouses.length} available)</option>
                    {activeWarehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name} - {warehouse.city}
                      </option>
                    ))}
                  </select>
                )}

                {selectedWarehouse && (
                  <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <p className="text-xs text-green-600 dark:text-green-400">
                      ✅ Selected: <strong>{selectedWarehouse.name}</strong>
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-400">
                      📍 {selectedWarehouse.address}, {selectedWarehouse.city}
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-400">
                      👤 Manager: {selectedWarehouse.manager}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Customer Selection */}
            <div className="mobile-card">
              <div className="mobile-card-header">
                <h3 className="mobile-card-title">Customer</h3>
              </div>

              <div className="mobile-form-group">
                <label className="mobile-form-label">Select Customer (Optional)</label>
                <select
                  value={selectedCustomer?.id || ''}
                  onChange={(e) => {
                    const customer = customers.find(c => c.id === e.target.value);
                    setSelectedCustomer(customer || null);
                  }}
                  className="mobile-form-select"
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} - {customer.phone}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Right Column - Shopping Cart */}
          <div className="space-y-4 sm:space-y-6">
            {/* Shopping Cart */}
            <div className="mobile-card">
              <div className="mobile-card-header">
                <h3 className="mobile-card-title">Shopping Cart</h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {cart.length} items
                </span>
              </div>

              {cart.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-gray-400 dark:text-gray-500 text-4xl mb-4">🛒</div>
                  <p className="text-gray-500 dark:text-gray-400">Cart is empty</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                    Add products to start a sale
                  </p>
                </div>
              ) : (
                <div className="mobile-space-y">
                  {cart.map((item) => (
                    <div key={item.product.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Tsh {Math.round(item.product.price).toLocaleString()} each
                        </p>
                      </div>

                      <div className="flex items-center space-x-2 ml-3">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="w-6 h-6 bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center text-xs hover:bg-red-200 dark:hover:bg-red-800"
                        >
                          -
                        </button>
                        <span className="text-sm font-medium text-gray-900 dark:text-white min-w-[2rem] text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="w-6 h-6 bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center text-xs hover:bg-green-200 dark:hover:bg-green-800"
                        >
                          +
                        </button>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="ml-2 p-1 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900 rounded"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment Details */}
            <div className="mobile-card">
              <div className="mobile-card-header">
                <h3 className="mobile-card-title">Payment Details</h3>
              </div>

              <div className="mobile-space-y">
                {/* Discount */}
                <div className="mobile-form-group">
                  <label className="mobile-form-label">Discount (%)</label>
                  <input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                    min="0"
                    max="100"
                    className="mobile-form-input"
                  />
                </div>

                {/* Payment Method */}
                <div className="mobile-form-group">
                  <label className="mobile-form-label">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'card' | 'mobile')}
                    className="mobile-form-select"
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="mobile">Mobile Money</option>
                  </select>
                </div>

                {/* Totals */}
                <div className="space-y-2 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Subtotal:</span>
                    <span className="text-gray-900 dark:text-white">Tsh {Math.round(calculateSubtotal()).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Discount:</span>
                    <span className="text-red-600 dark:text-red-400">-Tsh {Math.round((calculateSubtotal() * discount) / 100).toLocaleString()}</span>
                  </div>
                  <div className="border-t border-gray-300 dark:border-gray-600 pt-2">
                    <div className="flex justify-between text-lg font-bold">
                      <span className="text-gray-900 dark:text-white">Total:</span>
                      <span className="text-green-600 dark:text-green-400">Tsh {Math.round(calculateTotal()).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Checkout Button */}
                <button
                  onClick={handleCheckout}
                  disabled={cart.length === 0 || loading}
                  className="mobile-btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center">
                      <span className="mr-2">💳</span>
                      Complete Sale
                    </div>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Modal */}
        {showInvoice && lastSale && (
          <div className="mobile-modal-overlay">
            <div className="mobile-modal-content">
              <div className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Sale Completed!</h3>
                  <button
                    onClick={() => setShowInvoice(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    ✕
                  </button>
                </div>
                <InvoicePrinter
                  sale={lastSale}
                  products={products}
                  onClose={() => setShowInvoice(false)}
                  isOpen={showInvoice}
                />
                <div className="mt-4 flex space-x-2">
                  <button
                    onClick={() => setShowInvoice(false)}
                    className="mobile-btn-secondary flex-1"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      window.print();
                    }}
                    className="mobile-btn-primary flex-1"
                  >
                    Print Receipt
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sales; 