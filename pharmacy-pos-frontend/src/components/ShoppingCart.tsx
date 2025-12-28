import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../hooks/useAccessibility';
import AccessibleButton from './AccessibleButton';
import { AuditLogService } from '../services/auditLogService';
import { PushNotificationService } from '../services/pushNotificationService';
import { Product, Customer } from '../types';
import { apiService } from '../services/api';

interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  stock: number;
  category: string;
  prescription?: boolean;
  discount?: number;
  discountType?: 'percentage' | 'fixed';
}

interface CartState {
  items: CartItem[];
  selectedCustomer: Customer | null;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: 'cash' | 'card' | 'mobile';
  cashAmount?: number;
  change?: number;
}

const ShoppingCart: React.FC = () => {
  const { user } = useAuth();
  const { announceSuccess, announceError } = useAccessibility();
  const [cart, setCart] = useState<CartState>({
    items: [],
    selectedCustomer: null,
    subtotal: 0,
    tax: 0,
    discount: 0,
    total: 0,
    paymentMethod: 'cash'
  });
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [showCustomerSearch, setShowCustomerSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'customer' | 'payment' | 'complete'>('cart');

  useEffect(() => {
    loadProducts();
    loadCustomers();
    loadCart();
  }, []);

  const calculateTotals = useCallback(() => {
    const subtotal = cart.items.reduce((sum, item) => sum + (item.total || 0), 0);
    const tax = subtotal * 0.16; // 16% tax
    const discount = cart.discount || 0;
    const total = Math.max(0, subtotal + tax - discount);

    const newCart = { ...cart, subtotal, tax, discount, total };
    setCart(newCart);
    saveCart(newCart);
  }, [cart.items, cart.discount, cart]);

  useEffect(() => {
    calculateTotals();
  }, [calculateTotals]);

  const loadProducts = async () => {
    try {
      const data = await apiService.getProducts();
      setProducts(data);
    } catch (error) {
      console.error('Error loading products:', error);
      // Fallback to localStorage if API fails
      try {
        const storedProducts = localStorage.getItem('pharmacy_products');
        if (storedProducts) {
          setProducts(JSON.parse(storedProducts));
        }
      } catch (localError) {
        console.error('Error loading products from localStorage:', localError);
      }
    }
  };

  const loadCustomers = async () => {
    try {
      const data = await apiService.getCustomers();
      setCustomers(data);
    } catch (error) {
      console.error('Error loading customers:', error);
      // Fallback to localStorage if API fails
      try {
        const storedCustomers = localStorage.getItem('pharmacy_customers');
        if (storedCustomers) {
          setCustomers(JSON.parse(storedCustomers));
        }
      } catch (localError) {
        console.error('Error loading customers from localStorage:', localError);
      }
    }
  };

  const loadCart = () => {
    try {
      const storedCart = localStorage.getItem('pharmacy_cart');
      if (storedCart) {
        setCart(JSON.parse(storedCart));
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  };

  const saveCart = (newCart: CartState) => {
    localStorage.setItem('pharmacy_cart', JSON.stringify(newCart));
  };

  const addToCart = (product: Product) => {
    const existingItem = cart.items.find(item => item.productId === product.id);

    if (existingItem) {
      if (existingItem.quantity >= product.quantity) {
        announceError('Cannot add more items. Stock limit reached.');
        return;
      }

      const updatedItems = cart.items.map(item =>
        item.id === existingItem.id
          ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * (item.price || 0) }
          : item
      );

      const newCart = { ...cart, items: updatedItems };
      setCart(newCart);
      saveCart(newCart);
      announceSuccess('Quantity updated in cart');
    } else {
      const newItem: CartItem = {
        id: `${product.id}-${Date.now()}`,
        productId: product.id,
        name: product.name,
        price: product.price || 0,
        quantity: 1,
        total: product.price || 0,
        stock: product.quantity || 0,
        category: product.category || 'General'
      };

      const newCart = { ...cart, items: [...cart.items, newItem] };
      setCart(newCart);
      saveCart(newCart);
      announceSuccess(`${product.name} added to cart`);
    }

    // Log the action
    AuditLogService.logDataManagement(
      String(user?.userID || ''),
      'cart',
      'add_item',
      `Added ${product.name} to cart`
    );
  };

  const updateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    // Find the item and check stock limits
    const item = cart.items.find(item => item.id === itemId);
    if (!item) return;

    // Check if the new quantity exceeds available stock
    if (newQuantity > item.stock) {
      announceError(`Cannot add more than ${item.stock} items. Stock limit reached.`);
      return;
    }

    const updatedItems = cart.items.map(item =>
      item.id === itemId
        ? { ...item, quantity: newQuantity, total: newQuantity * (item.price || 0) }
        : item
    );

    const newCart = { ...cart, items: updatedItems };
    setCart(newCart);
    saveCart(newCart);
  };

  const removeFromCart = (itemId: string) => {
    const item = cart.items.find(item => item.id === itemId);
    const updatedItems = cart.items.filter(item => item.id !== itemId);

    const newCart = { ...cart, items: updatedItems };
    setCart(newCart);
    saveCart(newCart);

    if (item) {
      announceSuccess(`${item.name} removed from cart`);

      // Log the action
      AuditLogService.logDataManagement(
        String(user?.userID || ''),
        'cart',
        'remove_item',
        `Removed ${item.name} from cart`
      );
    }
  };

  const applyDiscount = (discount: number, type: 'percentage' | 'fixed') => {
    const newCart = { ...cart, discount, discountType: type };
    setCart(newCart);
    saveCart(newCart);
    announceSuccess('Discount applied');
  };

  const selectCustomer = (customer: Customer | null) => {
    const newCart = { ...cart, selectedCustomer: customer };
    setCart(newCart);
    saveCart(newCart);
  };

  const processPayment = async () => {
    console.log('Starting payment process...', { cart, user });

    if (cart.items.length === 0) {
      announceError('Cart is empty');
      return;
    }

    if (!cart.selectedCustomer) {
      announceError('Please select a customer');
      return;
    }

    // Validate cash payment
    if (cart.paymentMethod === 'cash' && (!cart.cashAmount || cart.cashAmount < cart.total)) {
      announceError('Cash amount must be greater than or equal to total');
      return;
    }

    setLoading(true);
    try {
      console.log('Processing payment...');

      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      console.log('Creating sale record...');

      // Create sale record with proper error handling
      const sale = {
        saleID: Date.now(),
        customerID: cart.selectedCustomer?.id || 0,
        customerName: cart.selectedCustomer?.name || 'Unknown Customer',
        items: cart.items.map(item => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          total: item.total
        })),
        subtotal: cart.subtotal || 0,
        tax: cart.tax || 0,
        discount: cart.discount || 0,
        total: cart.total || 0,
        paymentMethod: cart.paymentMethod,
        cashAmount: cart.cashAmount || 0,
        change: cart.change || 0,
        date: new Date().toISOString(),
        userID: user?.userID || 0,
        username: user?.username || 'unknown'
      };

      console.log('Sale record created:', sale);

      // Try to save sale via API first
      try {
        const createSaleDto = {
          customerId: cart.selectedCustomer?.id || null,
          items: cart.items.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.price
          })),
          discount: cart.discount || 0,
          paymentMethod: cart.paymentMethod,
          totalAmount: cart.total || 0
        };

        await apiService.createSale(createSaleDto);
        console.log('Sale saved via API successfully');
      } catch (apiError) {
        console.error('API sale creation failed, falling back to localStorage:', apiError);

        // Fallback to localStorage
        try {
          console.log('Saving sale to localStorage...');
          const existingSales = JSON.parse(localStorage.getItem('pharmacy_sales') || '[]');
          existingSales.push(sale);
          localStorage.setItem('pharmacy_sales', JSON.stringify(existingSales));
          console.log('Sale saved to localStorage successfully');
        } catch (error) {
          console.error('Error saving sale to localStorage:', error);
          announceError('Error saving sale data');
          return;
        }
      }

      // Update product stock
      try {
        console.log('Updating product stock...');
        for (const cartItem of cart.items) {
          const product = products.find(p => p.id === cartItem.productId);
          if (product) {
            const newQuantity = Math.max(0, product.quantity - cartItem.quantity);
            try {
              await apiService.updateProduct(product.id, { quantity: newQuantity });
            } catch (apiError) {
              console.error('Failed to update product via API:', apiError);
              // Update locally as fallback
              const updatedProducts = products.map(p =>
                p.id === product.id ? { ...p, quantity: newQuantity } : p
              );
              localStorage.setItem('pharmacy_products', JSON.stringify(updatedProducts));
              setProducts(updatedProducts);
            }
          }
        }
        console.log('Product stock updated successfully');
      } catch (error) {
        console.error('Error updating product stock:', error);
        announceError('Error updating inventory');
        return;
      }

      // Log the sale
      try {
        console.log('Logging sale to audit...');
        await AuditLogService.logSaleCreated(
          String(user?.userID || ''),
          user?.username || 'unknown',
          sale
        );
        console.log('Sale logged successfully');
      } catch (error) {
        console.error('Error logging sale:', error);
        // Don't fail the sale if logging fails
      }

      // Send notification
      try {
        console.log('Sending notification...');
        PushNotificationService.showNotificationIfEnabled({
          title: 'Sale Completed',
          body: `Sale #${sale.saleID} completed for Tsh ${Math.round(cart.total || 0).toLocaleString()}`,
          icon: '/logo192.png'
        });
        console.log('Notification sent successfully');
      } catch (error) {
        console.error('Error sending notification:', error);
        // Don't fail the sale if notification fails
      }

      // Dispatch sales update event for analytics
      try {
        window.dispatchEvent(new CustomEvent('salesUpdated', { detail: sale }));
        console.log('Sales update event dispatched');
      } catch (error) {
        console.error('Error dispatching sales update event:', error);
      }

      console.log('Clearing cart...');

      // Clear cart
      const emptyCart: CartState = {
        items: [],
        selectedCustomer: null,
        subtotal: 0,
        tax: 0,
        discount: 0,
        total: 0,
        paymentMethod: 'cash'
      };
      setCart(emptyCart);
      saveCart(emptyCart);
      setCheckoutStep('complete');

      console.log('Sale completed successfully');
      announceSuccess('Sale completed successfully');
    } catch (error) {
      console.error('Error processing payment:', error);
      announceError('Payment processing failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const calculateChange = (cashAmount: number) => {
    const change = cashAmount - (cart.total || 0);
    const newCart = { ...cart, cashAmount, change };
    setCart(newCart);
    saveCart(newCart);
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.category && product.category.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (customer.phone && customer.phone.includes(searchTerm)) ||
    (customer.email && customer.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 shadow-lg border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Shopping Cart
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Manage your cart and complete purchases
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Link
                to="/sales"
                className="px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-300 font-medium shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                <span className="mr-2">🛒</span>
                Back to Sales
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Panel - Product Search and Cart */}
          <div className="lg:col-span-2 space-y-6">
            {/* Product Search */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-6 text-white">
                <h2 className="text-xl font-bold mb-4 flex items-center">
                  <span className="mr-2">🔍</span>
                  Product Search
                </h2>
                <div className="flex gap-3">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      placeholder="Search products by name or barcode..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full px-4 py-3 pl-12 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50 focus:border-transparent"
                    />
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70">🔍</span>
                  </div>
                  <button
                    onClick={() => setShowProductSearch(!showProductSearch)}
                    className="px-6 py-3 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl font-medium transition-all duration-200 flex items-center"
                  >
                    <span className="mr-2">📦</span>
                    Browse
                  </button>
                </div>
              </div>

              {/* Product Grid */}
              {showProductSearch && (
                <div className="p-6 border-b border-slate-200 dark:border-slate-700">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-64 overflow-y-auto">
                    {products
                      .filter(product =>
                        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        product.barcode?.includes(searchTerm)
                      )
                      .map(product => (
                        <div
                          key={product.id}
                          onClick={() => addToCart(product)}
                          className="group bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800 rounded-xl p-4 cursor-pointer hover:shadow-lg hover:scale-105 transition-all duration-300 border border-slate-200 dark:border-slate-600 hover:border-blue-300 dark:hover:border-blue-500"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {product.name}
                            </h3>
                            <span className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 px-2 py-1 rounded-full">
                              {product.category}
                            </span>
                          </div>
                          <p className="text-lg font-bold text-green-600 dark:text-green-400 mb-2">
                            Tsh {product.price}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center">
                            <span className="mr-1">📦</span>
                            Stock: {product.quantity}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* Cart Items */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-6">
              <h2 className="text-xl font-bold mb-6 text-slate-900 dark:text-white flex items-center">
                <span className="mr-2">🛒</span>
                Cart Items ({cart.items.length})
              </h2>

              {cart.items.length === 0 ? (
                <div className="text-center py-12">
                  <span className="text-6xl mb-4 block">🛒</span>
                  <p className="text-slate-500 dark:text-slate-400 text-lg mb-2">Your cart is empty</p>
                  <p className="text-slate-400 dark:text-slate-500">Add some products to get started!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.items.map((item) => (
                    <div key={item.id} className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-600 shadow-lg hover:shadow-xl transition-all duration-300">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <h4 className="font-bold text-lg text-slate-900 dark:text-white mb-1">{item.name}</h4>
                          <div className="flex items-center space-x-4 text-sm">
                            <span className="text-slate-600 dark:text-slate-400">
                              <span className="font-semibold text-green-600 dark:text-green-400">Tsh {Math.round(item.price || 0).toLocaleString()}</span> each
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">•</span>
                            <span className="text-slate-500 dark:text-slate-400">{item.category}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="w-8 h-8 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50 rounded-full transition-all duration-200 flex items-center justify-center hover:scale-110"
                          title="Remove item"
                        >
                          <span className="text-lg">×</span>
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center bg-white dark:bg-slate-700 rounded-xl border-2 border-slate-200 dark:border-slate-600 shadow-sm hover:shadow-md transition-all duration-200 group">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="w-10 h-10 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-l-lg hover:from-red-600 hover:to-red-700 transition-all duration-200 flex items-center justify-center font-bold text-lg shadow-sm hover:shadow-md transform hover:scale-105"
                              disabled={item.quantity <= 1}
                            >
                              <span className="text-xl">−</span>
                            </button>
                            <div className="relative">
                              <input
                                type="number"
                                min="1"
                                max={item.stock}
                                value={item.quantity}
                                onChange={(e) => {
                                  const newQuantity = parseInt(e.target.value) || 1;
                                  updateQuantity(item.id, newQuantity);
                                }}
                                onBlur={(e) => {
                                  const value = parseInt(e.target.value);
                                  if (!value || value < 1) {
                                    updateQuantity(item.id, 1);
                                  } else if (value > item.stock) {
                                    updateQuantity(item.id, item.stock);
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    (e.target as HTMLInputElement).blur();
                                  }
                                }}
                                onFocus={(e) => {
                                  e.target.select();
                                }}
                                placeholder="Type quantity"
                                className="w-28 h-10 text-center border-0 bg-white dark:bg-slate-600 text-slate-900 dark:text-white font-bold text-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-blue-50 dark:focus:bg-slate-500 transition-all duration-200 cursor-text hover:bg-slate-50 dark:hover:bg-slate-500"
                                style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }}
                                title="Click to edit quantity manually"
                              />
                              <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">qty</span>
                              </div>
                            </div>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="w-10 h-10 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-r-lg hover:from-green-600 hover:to-green-700 transition-all duration-200 flex items-center justify-center font-bold text-lg shadow-sm hover:shadow-md transform hover:scale-105"
                              disabled={item.quantity >= item.stock}
                            >
                              <span className="text-xl">+</span>
                            </button>
                          </div>
                          <div className="flex flex-col space-y-1">
                            <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-lg">
                              Stock: {item.stock}
                            </div>
                            <div className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded-lg font-medium">
                              ✏️ Click to type quantity
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-3 border border-green-200 dark:border-green-800">
                            <p className="text-xs text-green-600 dark:text-green-400 font-medium mb-1">Total</p>
                            <p className="font-bold text-lg text-green-700 dark:text-green-300">
                              Tsh {Math.round(item.total || 0).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel - Cart Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-6 sticky top-4">
              <h2 className="text-xl font-bold mb-6 text-slate-900 dark:text-white flex items-center">
                <span className="mr-2">📋</span>
                Cart Summary
              </h2>

              {/* Customer Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Customer</label>
                <select
                  value={cart.selectedCustomer?.id.toString() || ''}
                  onChange={(e) => selectCustomer(customers.find(c => c.id.toString() === e.target.value) || null)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} - {customer.phone}
                    </option>
                  ))}
                </select>
              </div>

              {/* Totals */}
              <div className="space-y-3 border-t border-slate-200 dark:border-slate-700 pt-4 mb-6">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Subtotal:</span>
                  <span>Tsh {Math.round(cart.subtotal || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Tax (16%):</span>
                  <span>Tsh {Math.round(cart.tax || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Discount:</span>
                  <span className="text-red-600 dark:text-red-400">-Tsh {Math.round(cart.discount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xl font-bold text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700 pt-3">
                  <span>Total:</span>
                  <span className="text-green-600 dark:text-green-400">Tsh {Math.round(cart.total || 0).toLocaleString()}</span>
                </div>
              </div>

              {/* Discount Input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Discount (Tsh)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={cart.discount || 0}
                  onChange={(e) => applyDiscount(Number(e.target.value), 'fixed')}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={processPayment}
                  disabled={cart.items.length === 0 || !cart.selectedCustomer}
                  className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:from-slate-400 disabled:to-slate-500 text-white rounded-xl font-bold text-lg transition-all duration-300 transform hover:scale-105 disabled:transform-none disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                      Processing...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center">
                      <span className="mr-2">💳</span>
                      Complete Sale
                    </div>
                  )}
                </button>
                <button
                  onClick={() => {
                    setCart({
                      items: [],
                      selectedCustomer: null,
                      subtotal: 0,
                      tax: 0,
                      discount: 0,
                      total: 0,
                      paymentMethod: 'cash'
                    });
                    saveCart({
                      items: [],
                      selectedCustomer: null,
                      subtotal: 0,
                      tax: 0,
                      discount: 0,
                      total: 0,
                      paymentMethod: 'cash'
                    });
                    announceSuccess('Cart cleared');
                  }}
                  className="w-full px-6 py-3 bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white rounded-xl font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
                >
                  <span className="mr-2">🗑️</span>
                  Clear Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {checkoutStep === 'complete' && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 max-w-md w-full text-center border border-slate-200 dark:border-slate-700">
            <div className="text-green-500 text-6xl mb-6">✅</div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Sale Completed!</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-8">The sale has been processed successfully.</p>
            <AccessibleButton
              onClick={() => setCheckoutStep('cart')}
              variant="primary"
              size="md"
              className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white rounded-xl font-medium transition-all duration-300 transform hover:scale-105"
            >
              Start New Sale
            </AccessibleButton>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShoppingCart; 