import React, { useState, useEffect } from 'react';
import { productService } from '../services/productService';
import { Product, ProductWarehouseAssignment } from '../types';
import { AuditLogService } from '../services/auditLogService';
import { InventorySalesRelationshipService } from '../services/inventorySalesRelationshipService';
import { PushNotificationService } from '../services/pushNotificationService';
// import { warehouseService } from '../services/warehouseService';
import { useAuth } from '../contexts/AuthContext';
import { useWarehouses } from '../contexts/WarehouseContext';
import { apiService } from '../services/api';

const Inventory: React.FC = () => {
  const { user } = useAuth();
  const { activeWarehouses, loading: warehousesLoading, refreshWarehouses } = useWarehouses();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState<string>("0"); // "0" means "All warehouses"
  const [showAddForm, setShowAddForm] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    category: '',
    barcode: '',
    batchNo: '',
    expiryDate: '',
    quantity: 0,
    unitPrice: 0,
    price: 0,
    minimumStockLevel: 10,
    warehouseId: '0'
  });
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Add product error and success states
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Warehouse assignment states for edit product
  const [warehouseAssignments, setWarehouseAssignments] = useState<ProductWarehouseAssignment[]>([]);
  const [loadingWarehouseAssignments, setLoadingWarehouseAssignments] = useState(false);

  // Stock adjustment states
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [adjustAmount, setAdjustAmount] = useState(0);
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [adjustSuccess, setAdjustSuccess] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState(false);

  // Bulk import states
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);

  // Calculate stats
  const lowStockCount = products?.filter(p => p.quantity <= 10 && p.quantity > 0).length || 0;
  const outOfStockCount = products?.filter(p => p.quantity === 0).length || 0;
  const totalValue = products?.reduce((sum, product) => sum + (product.price * product.quantity), 0) || 0;

  // Debug state
  const [showDebug, setShowDebug] = useState(false);
  const [debugData, setDebugData] = useState<any>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  // Clear success message when form is opened
  useEffect(() => {
    if (showAddForm) {
      setError(null);
      setSuccess(null);
    }
  }, [showAddForm]);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      console.log('Fetching products from API...');

      // Fetch products from API
      const response = await apiService.get('/api/products');
      const productsData = response.success ? response.data : [];

      console.log('Products from API:', productsData);
      setDebugData(productsData);

      // The products are already in the correct format from the global API
      const finalProducts = productsData.map((product: any) => {
        // Ensure warehouses is an array (lowercase w from API)
        const warehouses = Array.isArray(product.warehouses) ? product.warehouses : [];

        const warehouseData = warehouses.map((warehouse: any) => ({
          id: warehouse.id,
          name: warehouse.name,
          quantity: warehouse.quantity,
        }));

        const totalQuantity = warehouseData.reduce((sum: number, wh: { quantity: number }) => sum + wh.quantity, 0);

        return {
          id: product.id,
          name: product.name,
          description: product.description || '',
          category: product.category || 'General',
          barcode: product.barcode || product.batchNo,
          batchNo: product.batchNo,
          expiryDate: product.expiryDate ? new Date(product.expiryDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          quantity: totalQuantity,
          unitPrice: product.unitPrice || 0,
          price: product.price || 0,
          minimumStockLevel: product.minimumStockLevel || 10,
          supplierId: product.supplierId,
          createdAt: product.createdAt,
          updatedAt: product.updatedAt,
          warehouses: warehouseData,
        };
      });

      console.log('Final products to set:', finalProducts);
      setProducts(finalProducts);
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Force refresh warehouses (for the reload button)
  const handleRefreshWarehouses = async () => {
    console.log('Inventory: Manually refreshing warehouses...');
    await refreshWarehouses();
  };

  // Enhanced function to open Add Product form with fresh warehouse data
  const handleOpenAddForm = async () => {
    console.log('Inventory: Opening Add Product form - refreshing warehouses...');
    setShowAddForm(true);
    // Refresh warehouses every time the form opens
    await refreshWarehouses();
  };

  // Enhanced function to open Bulk Import form with fresh warehouse data
  const handleOpenBulkImport = async () => {
    console.log('Inventory: Opening Bulk Import form - refreshing warehouses...');
    setShowBulkImport(true);
    // Refresh warehouses every time the form opens
    await refreshWarehouses();
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();

    // Enhanced validation
    if (!newProduct.name.trim()) {
      alert('Please enter a product name.');
      return;
    }

    if (!newProduct.batchNo.trim()) {
      alert('Please enter a batch number.');
      return;
    }

    if (!newProduct.expiryDate) {
      alert('Please select an expiry date.');
      return;
    }

    if (newProduct.quantity < 0) {
      alert('Quantity cannot be negative.');
      return;
    }

    if (newProduct.unitPrice <= 0) {
      alert('Unit price must be greater than zero.');
      return;
    }

    if (newProduct.price <= 0) {
      alert('Sale price must be greater than zero.');
      return;
    }

    // Validate warehouse selection
    if (!newProduct.warehouseId || newProduct.warehouseId === '0') {
      alert('Please select a warehouse to assign this product to.');
      return;
    }

    // Check if warehouses exist
    if (activeWarehouses.length === 0) {
      alert('No active warehouses available. Please add a warehouse before creating products.');
      return;
    }

    // Validate warehouse exists
    const selectedWarehouse = activeWarehouses.find(w => w.id === newProduct.warehouseId);
    if (!selectedWarehouse) {
      alert('Selected warehouse not found. Please refresh the warehouse list and try again.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      console.log('Adding product with data:', newProduct);

      const success = await productService.createProduct(newProduct);

      if (!success) {
        throw new Error('Failed to add product to global storage');
      }

      // Get the updated product list
      const updatedProducts = await productService.getProducts();
      const addedProduct = updatedProducts[updatedProducts.length - 1];

      console.log('Product added successfully:', addedProduct);

      // --- FIX STARTS HERE ---

      // 1. Optimistically update the product list state
      setProducts(prevProducts => [...prevProducts, addedProduct]);

      // 2. Close form and reset
      setShowAddForm(false);
      resetForm(); // Use the existing resetForm function

      // 3. Show success message
      const assignedWarehouse = activeWarehouses.find(w => w.id === newProduct.warehouseId);
      const warehouseName = assignedWarehouse ? assignedWarehouse.name : 'Selected Warehouse';
      setSuccess(`Product "${addedProduct.name}" has been successfully added and assigned to ${warehouseName}.`);

      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess(null);
      }, 5000);

      // 4. Log and send notifications (no change needed here)
      if (user) {
        try {
          await AuditLogService.logProductCreated(
            user.userID.toString() || 'unknown',
            user.username || 'unknown',
            addedProduct
          );

          await InventorySalesRelationshipService.updateAnalyticsOnInventoryChange(
            addedProduct.id,
            'add',
            addedProduct.quantity,
            user.userID.toString()
          );

          if (PushNotificationService.getPermissionStatus().granted) {
            const template = PushNotificationService.getInventoryUpdateTemplate({
              productId: addedProduct.id,
              productName: addedProduct.name,
              newQuantity: addedProduct.quantity
            });
            template.body = `${addedProduct.name} has been added to inventory and assigned to ${warehouseName}`;
            await PushNotificationService.showNotificationIfEnabled(template);
          }
        } catch (error) {
          console.warn('Failed to log or send notification for product creation:', error);
        }
      }

      // 5. Optionally, you can still refetch to ensure consistency with the backend.
      // This is good practice but the UI will feel instant because of the optimistic update.
      await fetchProducts();
      await refreshWarehouses();

      // --- FIX ENDS HERE ---

    } catch (error) {
      console.error('Error adding product:', error);

      // Show user-friendly error message
      let errorMessage = 'Failed to add product. ';
      if (error instanceof Error) {
        errorMessage += error.message;
      } else {
        errorMessage += 'Please check your input and try again.';
      }

      setError(errorMessage);

      // Keep form open so user can fix the issue
      setShowAddForm(true);
    } finally {
      setSubmitting(false);
    }
  };

  // Check for low stock and expiring products
  useEffect(() => {
    if (products.length > 0) {
      const lowStockProducts = products.filter(p => p.quantity <= 10);
      const expiringProducts = products.filter(p => {
        if (!p.expiryDate) return false;
        const daysUntilExpiry = Math.ceil((new Date(p.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
      });

      // Send notifications for critical alerts
      if (PushNotificationService.getPermissionStatus().granted) {
        lowStockProducts.forEach(product => {
          const template = PushNotificationService.getLowStockTemplate(product);
          PushNotificationService.showNotificationIfEnabled(template);
        });

        expiringProducts.forEach(product => {
          const template = PushNotificationService.getExpiringProductTemplate(product);
          PushNotificationService.showNotificationIfEnabled(template);
        });
      }
    }
  }, [products]);

  const filteredProducts = (products || []).filter(product => {
    // Null-safe filtering with fallbacks
    const productName = product?.name ?? '';
    const productBatchNo = product?.batchNo ?? '';
    const searchTermLower = searchTerm.toLowerCase();

    // Search term filtering
    const matchesSearch = productName.toLowerCase().includes(searchTermLower) ||
      productBatchNo.toLowerCase().includes(searchTermLower);

    // Warehouse filtering
    let matchesWarehouse = true;
    if (warehouseFilter !== "0") {
      // Check if product has warehouses and if any match the filter
      matchesWarehouse = !!(product.warehouses && product.warehouses.some((warehouse: any) =>
        warehouse.id === warehouseFilter
      ));
    }

    return matchesSearch && matchesWarehouse;
  });

  // Debug products state changes
  useEffect(() => {
    console.log('Products state changed:', {
      productsCount: products.length,
      products: products,
      searchTerm: searchTerm,
      warehouseFilter: warehouseFilter,
      filteredCount: filteredProducts.length
    });
  }, [products, searchTerm, warehouseFilter, filteredProducts]);

  // Handler to open adjust modal
  const openAdjustModal = (product: Product) => {
    setAdjustProduct(product);
    setAdjustAmount(0);
    setAdjustReason('');
    setAdjustError(null);
    setAdjustSuccess(null);
    setShowStockModal(true);
  };

  // Handler to close adjust modal
  const closeAdjustModal = () => {
    setAdjustProduct(null);
    setAdjustAmount(0);
    setAdjustReason('');
    setAdjustError(null);
    setAdjustSuccess(null);
    setShowStockModal(false);
  };

  // Load warehouse assignments for a product
  const loadWarehouseAssignments = async (productId: string) => {
    setLoadingWarehouseAssignments(true);
    try {
      // Use the new API endpoint to get warehouse assignments
      const assignments = await apiService.getProductWarehouseAssignments(productId);

      // Convert to ProductWarehouseAssignment format
      const warehouseAssignments: ProductWarehouseAssignment[] = assignments.map((item: any) => ({
        id: item.warehouseItemID,
        warehouseId: item.warehouseID,
        warehouseName: item.warehouseName || activeWarehouses.find(w => w.id === item.warehouseID)?.name || 'Unknown',
        quantity: item.quantity,
        expiryDate: editingProduct?.expiryDate || new Date().toISOString().split('T')[0],
        batchNo: editingProduct?.batchNo || '',
        location: item.location || '',
        minStockLevel: 10, // Default value
        maxStockLevel: 100, // Default value
        reorderPoint: 20, // Default value
        isNew: false,
        isDeleted: false
      }));

      setWarehouseAssignments(warehouseAssignments);
    } catch (error) {
      console.error('Error loading warehouse assignments:', error);
      setEditError('Failed to load warehouse assignments');
    } finally {
      setLoadingWarehouseAssignments(false);
    }
  };

  // Add new warehouse assignment
  const addWarehouseAssignment = () => {
    const newAssignment: ProductWarehouseAssignment = {
      warehouseId: '0',
      warehouseName: '',
      quantity: 0,
      expiryDate: new Date().toISOString().split('T')[0],
      batchNo: '',
      location: '',
      minStockLevel: 10,
      maxStockLevel: 100,
      reorderPoint: 20,
      isNew: true,
      isDeleted: false
    };
    setWarehouseAssignments([...warehouseAssignments, newAssignment]);
  };

  // Update warehouse assignment
  const updateWarehouseAssignment = (index: number, updates: Partial<ProductWarehouseAssignment>) => {
    const updatedAssignments = [...warehouseAssignments];
    updatedAssignments[index] = { ...updatedAssignments[index], ...updates };

    // If warehouse selection changes, update warehouse name
    if (updates.warehouseId) {
      const warehouse = activeWarehouses.find(w => w.id === updates.warehouseId);
      if (warehouse) {
        updatedAssignments[index].warehouseName = warehouse.name;
      }
    }

    setWarehouseAssignments(updatedAssignments);
  };

  // Remove warehouse assignment
  const removeWarehouseAssignment = (index: number) => {
    const updatedAssignments = [...warehouseAssignments];
    if (updatedAssignments[index].isNew) {
      // Remove completely if it's a new assignment
      updatedAssignments.splice(index, 1);
    } else {
      // Mark for deletion if it's an existing assignment
      updatedAssignments[index].isDeleted = true;
    }
    setWarehouseAssignments(updatedAssignments);
  };

  // Validate warehouse assignments
  const validateWarehouseAssignments = (): string | null => {
    const activeAssignments = warehouseAssignments.filter(a => !a.isDeleted);

    // Check for duplicates
    const warehouseIds = activeAssignments.map(a => a.warehouseId);
    const duplicates = warehouseIds.filter((id, index) => warehouseIds.indexOf(id) !== index);
    if (duplicates.length > 0) {
      return 'Cannot assign the same product to a warehouse multiple times';
    }

    // Check required fields
    for (const assignment of activeAssignments) {
      if (!assignment.warehouseId) {
        return 'Please select a warehouse for all assignments';
      }
      if (!assignment.batchNo.trim()) {
        return 'Batch number is required for all warehouse assignments';
      }
      if (!assignment.expiryDate) {
        return 'Expiry date is required for all warehouse assignments';
      }
    }

    return null;
  };

  // Handler to open edit modal
  const openEditModal = async (product: Product) => {
    setEditingProduct({ ...product });
    setIsEditing(true);
    setEditError(null);
    setEditSuccess(null);

    // Load warehouse assignments for this product
    await loadWarehouseAssignments(product.id);
  };

  // Handler to close edit modal
  const closeEditModal = () => {
    setEditingProduct(null);
    setIsEditing(false);
    setEditError(null);
    setEditSuccess(null);
    setWarehouseAssignments([]);
    setLoadingWarehouseAssignments(false);
  };

  // Handler to submit edit
  const handleEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    setEditError(null);
    setEditSuccess(null);

    // Validate warehouse assignments
    const warehouseValidationError = validateWarehouseAssignments();
    if (warehouseValidationError) {
      setEditError(warehouseValidationError);
      return;
    }

    try {
      // Convert warehouse assignments to the format expected by the API
      const apiWarehouseAssignments = warehouseAssignments.map((assignment: ProductWarehouseAssignment) => ({
        warehouseItemID: assignment.id,
        warehouseID: assignment.warehouseId,
        quantity: assignment.quantity,
        location: assignment.location || '',
        minStockLevel: assignment.minStockLevel,
        maxStockLevel: assignment.maxStockLevel,
        reorderPoint: assignment.reorderPoint,
        isDeleted: assignment.isDeleted || false
      }));

      // Update the product with warehouse assignments
      const updateData = {
        ...editingProduct,
        warehouseAssignments: apiWarehouseAssignments
      };

      await apiService.updateProduct(editingProduct.id, updateData);

      // Refresh the product list to get updated warehouse data
      await fetchProducts();

      // Log the edit
      if (user) {
        await AuditLogService.logProductUpdated(
          user.userID.toString() || 'unknown',
          user.username || 'unknown',
          editingProduct,
          products.find(p => p.id === editingProduct.id) || {}
        );
      }

      setEditSuccess('Product and warehouse assignments updated successfully!');
      setTimeout(() => {
        closeEditModal();
      }, 1500);
    } catch (error: any) {
      console.error('Product edit error:', error);

      // Fallback: Update product in local storage
      try {
        const products = await apiService.getProducts();
        const updatedProducts = products.map(p =>
          p.id === editingProduct.id
            ? editingProduct
            : p
        );

        // Update local storage
        localStorage.setItem('pharmacy_products', JSON.stringify(updatedProducts));

        // Refresh the product list to get updated warehouse data
        await fetchProducts();

        // Log the edit
        if (user) {
          await AuditLogService.logProductUpdated(
            user.userID.toString() || 'unknown',
            user.username || 'unknown',
            editingProduct,
            products.find(p => p.id === editingProduct.id) || {}
          );
        }

        setEditSuccess('Product updated successfully! (Warehouse assignments may need manual sync)');
        setTimeout(() => {
          closeEditModal();
        }, 1500);
      } catch (fallbackError) {
        console.error('Fallback edit failed:', fallbackError);
        setEditError('Failed to update product. Please check your connection and try again.');
      }
    }
  };



  // Handler to submit adjustment
  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustProduct) return;

    // Validate input
    if (adjustAmount === 0) {
      setAdjustError('Please enter a non-zero adjustment amount');
      return;
    }

    if (!adjustReason.trim()) {
      setAdjustError('Please provide a reason for the adjustment');
      return;
    }

    setAdjustError(null);
    setAdjustSuccess(null);
    setAdjusting(true);

    // Debug logging
    console.log('Starting stock adjustment...');
    console.log('Product:', adjustProduct);
    console.log('Adjustment amount:', adjustAmount);
    console.log('Reason:', adjustReason);

    try {
      // Calculate new quantity
      const newQuantity = Math.max(0, adjustProduct.quantity + adjustAmount);
      console.log('New quantity will be:', newQuantity);

      // Update product via API with fallback
      let updatedProduct: Product;
      try {
        console.log('Attempting API update...');
        updatedProduct = await apiService.updateProduct(adjustProduct.id, {
          ...adjustProduct,
          quantity: newQuantity
        });
        console.log('API update successful:', updatedProduct);
      } catch (apiError) {
        console.warn('API update failed, using local fallback:', apiError);

        // Fallback: Update local storage directly
        const products = await apiService.getProducts();
        const productIndex = products.findIndex((p: Product) => p.id === adjustProduct.id);

        if (productIndex === -1) {
          throw new Error('Product not found in local storage');
        }

        updatedProduct = {
          ...products[productIndex],
          quantity: newQuantity,
          updatedAt: new Date().toISOString()
        };

        products[productIndex] = updatedProduct;
        localStorage.setItem('pharmacy_products', JSON.stringify(products));
        console.log('Local storage update successful:', updatedProduct);
      }

      // Update local state
      setProducts(prev => prev.map((p: Product) =>
        p.id === adjustProduct.id ? updatedProduct : p
      ));
      console.log('Local state updated');

      // Log the adjustment
      if (user) {
        try {
          console.log('Logging stock adjustment...');
          await AuditLogService.logStockAdjustment(
            user.userID.toString() || 'unknown',
            user.username || 'unknown',
            adjustProduct,
            adjustProduct.quantity,
            newQuantity,
            adjustReason
          );
          console.log('Stock adjustment logged successfully');

          // Update analytics with stock adjustment
          const changeType = adjustAmount > 0 ? 'add' : 'remove';
          await InventorySalesRelationshipService.updateAnalyticsOnInventoryChange(
            adjustProduct.id,
            changeType,
            Math.abs(adjustAmount),
            user.userID.toString()
          );
          console.log('Analytics updated successfully');
        } catch (logError) {
          console.warn('Failed to log stock adjustment:', logError);
          // Don't fail the entire operation if logging fails
        }
      }

      setAdjustSuccess(`Stock adjusted successfully! New quantity: ${newQuantity}`);
      console.log('Stock adjustment completed successfully');

      // Close modal after success
      setTimeout(() => {
        closeAdjustModal();
      }, 1500);

    } catch (error: any) {
      console.error('Stock adjustment error:', error);

      // Provide more specific error messages
      let errorMessage = 'Failed to adjust stock. Please try again.';

      if (error.message.includes('Product not found')) {
        errorMessage = 'Product not found. Please refresh the page and try again.';
      } else if (error.message.includes('API update failed')) {
        errorMessage = 'Network error. Stock was updated locally but may not sync with server.';
      } else if (error.message.includes('Failed to update product')) {
        errorMessage = 'Unable to update product. Please check your connection and try again.';
      }

      setAdjustError(errorMessage);
    } finally {
      setAdjusting(false);
    }
  };

  // Handle file upload for bulk import
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'text/csv') {
      setSelectedFile(file);
    } else {
      alert('Please select a valid CSV file');
    }
  };

  // Handle bulk import
  const handleBulkImport = async () => {
    if (!selectedFile) return;

    setImporting(true);
    try {
      const text = await selectedFile.text();
      const lines = text.split('\n');

      const importedProducts: any[] = [];
      const activeWarehouseIds = activeWarehouses.map(w => w.id);
      const invalidRows: string[] = [];

      for (let i = 1; i < lines.length; i++) {
        if (lines[i].trim()) {
          const values = lines[i].split(',');
          const warehouseId = values[10] || '0';

          // Validate warehouse ID
          if (warehouseId === '0' || !activeWarehouseIds.includes(warehouseId)) {
            invalidRows.push(`Row ${i + 1}: Invalid or missing warehouse ID (${values[10]})`);
            continue;
          }

          const product = {
            name: values[0] || '',
            description: values[1] || '',
            category: values[2] || '',
            barcode: values[3] || '',
            batchNo: values[4] || '',
            expiryDate: values[5] || '',
            quantity: parseInt(values[6]) || 0,
            unitPrice: parseFloat(values[7]) || 0,
            price: parseFloat(values[8]) || 0,
            minimumStockLevel: parseInt(values[9]) || 10,
            warehouseId: warehouseId
          };
          importedProducts.push(product);
        }
      }

      // Show validation errors if any
      if (invalidRows.length > 0) {
        alert(`Import validation errors:\n${invalidRows.join('\n')}\n\nPlease fix these errors and try again.`);
        return;
      }

      if (importedProducts.length === 0) {
        alert('No valid products found in CSV file.');
        return;
      }

      // Add products one by one
      for (const product of importedProducts) {
        await productService.createProduct(product);
      }

      await fetchProducts();
      setShowBulkImport(false);
      setSelectedFile(null);
      alert(`Successfully imported ${importedProducts.length} products with warehouse assignments.`);

    } catch (error) {
      console.error('Bulk import error:', error);
      alert('Failed to import products. Please check your CSV format.');
    } finally {
      setImporting(false);
    }
  };

  // Handle delete product
  const handleDeleteProduct = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      setProductToDelete(product);
      setShowDeleteConfirm(true);
    }
  };

  // Confirm delete product
  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;

    try {
      await apiService.deleteProduct(productToDelete.id);
      setProducts(prev => prev.filter(p => p.id !== productToDelete.id));
      setShowDeleteConfirm(false);
      setProductToDelete(null);

      // Log the deletion
      if (user) {
        await AuditLogService.logProductDeleted(
          user.userID.toString() || 'unknown',
          user.username || 'unknown',
          productToDelete
        );
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product. Please try again.');
    }
  };

  // Cancel delete product
  const cancelDeleteProduct = () => {
    setShowDeleteConfirm(false);
    setProductToDelete(null);
  };

  // Reset form
  const resetForm = () => {
    setNewProduct({
      name: '',
      description: '',
      category: '',
      barcode: '',
      batchNo: '',
      expiryDate: '',
      quantity: 0,
      unitPrice: 0,
      price: 0,
      minimumStockLevel: 10,
      warehouseId: '0'
    });
  };

  // Handle warehouse click to show details (removed unused function)

  // Fix warehouse assignments function
  const fixWarehouseAssignments = async () => {
    try {
      console.log('Fixing warehouse assignments...');
      const response = await fetch('/api/products/fix-warehouse-assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      console.log('Fix warehouse assignments result:', result);

      if (result.success) {
        alert(`✅ ${result.message}`);
        // Refresh products after fixing
        await fetchProducts();
      } else {
        alert(`❌ Error: ${result.message}`);
      }
    } catch (error) {
      console.error('Error fixing warehouse assignments:', error);
      alert('❌ Error fixing warehouse assignments. Check console for details.');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <div className="container-mobile py-4 sm:py-6">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Inventory Management
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
            Manage your pharmacy inventory and stock levels
          </p>
        </div>

        {/* Success Message */}
        {success && (
          <div className="mb-4 p-4 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 rounded-lg border border-green-200 dark:border-green-800">
            <div className="flex items-center">
              <span className="mr-2">✅</span>
              {success}
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid-mobile-4 mb-6 sm:mb-8">
          <div className="mobile-stats-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Total Products</p>
                <p className="mobile-stats-value">{products.length}</p>
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <span className="text-blue-600 dark:text-blue-400 text-lg sm:text-xl">📦</span>
              </div>
            </div>
          </div>

          <div className="mobile-stats-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Low Stock Items</p>
                <p className="mobile-stats-value">{lowStockCount}</p>
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-yellow-100 dark:bg-yellow-900 rounded-lg flex items-center justify-center">
                <span className="text-yellow-600 dark:text-yellow-400 text-lg sm:text-xl">⚠️</span>
              </div>
            </div>
          </div>

          <div className="mobile-stats-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Out of Stock</p>
                <p className="mobile-stats-value">{outOfStockCount}</p>
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center">
                <span className="text-red-600 dark:text-red-400 text-lg sm:text-xl">🚫</span>
              </div>
            </div>
          </div>

          <div className="mobile-stats-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Total Value</p>
                <p className="mobile-stats-value">Tsh {Math.round(totalValue).toLocaleString()}</p>
              </div>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <span className="text-green-600 dark:text-green-400 text-lg sm:text-xl">💰</span>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Actions */}
        <div className="mobile-card mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0 sm:space-x-4">
            <div className="flex-1 flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="mobile-search"
              />
              <select
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
                className="mobile-search"
              >
                <option value={0}>All Warehouses</option>
                {activeWarehouses.map(warehouse => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={handleOpenAddForm}
                className="mobile-btn-primary"
              >
                <span className="mr-2">➕</span>
                Add Product
              </button>
              <button
                onClick={handleOpenBulkImport}
                className="mobile-btn-secondary"
              >
                <span className="mr-2">📥</span>
                Import
              </button>
              <button
                onClick={() => setShowDebug(!showDebug)}
                className="mobile-btn-secondary"
              >
                <span className="mr-2">🐛</span>
                Debug
              </button>
              <button
                onClick={fixWarehouseAssignments}
                className="mobile-btn-secondary"
              >
                <span className="mr-2">🔧</span>
                Fix Assignments
              </button>
            </div>
          </div>
        </div>

        {/* Products Table */}
        <div className="mobile-card">
          <div className="mobile-card-header">
            <h3 className="mobile-card-title">Products</h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {filteredProducts.length} products
            </span>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="mobile-table-wrapper">
              <table className="mobile-table">
                <thead className="mobile-table-header">
                  <tr>
                    <th className="mobile-table-header-cell">Product</th>
                    <th className="mobile-table-header-cell">Category</th>
                    <th className="mobile-table-header-cell">Stock</th>
                    <th className="mobile-table-header-cell">Warehouse</th>
                    <th className="mobile-table-header-cell">Price</th>
                    <th className="mobile-table-header-cell">Status</th>
                    <th className="mobile-table-header-cell">Actions</th>
                  </tr>
                </thead>
                <tbody className="mobile-table-body">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="mobile-table-row">
                      <td className="mobile-table-cell">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                            <span className="text-blue-600 dark:text-blue-400 text-xs font-medium">
                              {product.name?.charAt(0)?.toUpperCase() || '?'}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                              {product.name || 'Unknown Product'}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {product.barcode}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="mobile-table-cell">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                          {product.category}
                        </span>
                      </td>
                      <td className="mobile-table-cell">
                        <div className="flex items-center space-x-2">
                          <span className={`text-sm font-medium ${product.quantity === 0 ? 'text-red-600 dark:text-red-400' :
                            product.quantity <= 10 ? 'text-yellow-600 dark:text-yellow-400' :
                              'text-green-600 dark:text-green-400'
                            }`}>
                            {product.quantity}
                          </span>
                          {product.quantity <= 10 && product.quantity > 0 && (
                            <span className="text-xs text-yellow-600 dark:text-yellow-400">⚠️</span>
                          )}
                          {product.quantity === 0 && (
                            <span className="text-xs text-red-600 dark:text-red-400">🚫</span>
                          )}
                        </div>
                      </td>
                      <td className="mobile-table-cell">
                        <div className="flex flex-wrap gap-1">
                          {product.warehouses && product.warehouses.length > 0 ? (
                            product.warehouses.map((warehouse, index) => (
                              <span key={warehouse.id || index} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 mx-1">
                                {warehouse.name} ({warehouse.quantity})
                              </span>
                            ))
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                              No warehouse assigned
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="mobile-table-cell">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          Tsh {Math.round(product.price).toLocaleString()}
                        </span>
                      </td>
                      <td className="mobile-table-cell">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${product.quantity === 0 ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                          product.quantity <= 10 ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                            'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          }`}>
                          {product.quantity === 0 ? 'Out of Stock' :
                            product.quantity <= 10 ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="mobile-table-cell">
                        <div className="flex items-center space-x-1">
                          <button
                            onClick={() => openEditModal(product)}
                            className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 rounded"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => openAdjustModal(product)}
                            className="p-1 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900 rounded"
                            title="Adjust Stock"
                          >
                            📊
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(product.id)}
                            className="p-1 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900 rounded"
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filteredProducts.length === 0 && !isLoading && (
            <div className="text-center py-12">
              <div className="text-gray-400 dark:text-gray-500 text-4xl mb-4">📦</div>
              <p className="text-gray-500 dark:text-gray-400">No products found</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                {searchTerm ? 'Try adjusting your search terms' : 'Add your first product to get started'}
              </p>
            </div>
          )}
        </div>

        {/* Debug Section */}
        {showDebug && (
          <div className="mobile-card mb-6">
            <div className="mobile-card-header">
              <h3 className="mobile-card-title">Debug Information</h3>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <h4 className="font-semibold mb-2">Raw API Response:</h4>
              <div className="text-xs bg-gray-100 dark:bg-gray-700 p-2 rounded mb-4 max-h-40 overflow-y-auto">
                <pre>{JSON.stringify(debugData, null, 2)}</pre>
              </div>
              <h4 className="font-semibold mb-2">Products with Warehouse Data:</h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {products.map((product, index) => (
                  <div key={product.id} className="text-xs border p-2 rounded">
                    <div><strong>Product:</strong> {product.name || 'Unknown Product'} (ID: {product.id})</div>
                    <div><strong>Warehouses:</strong> {product.warehouses ? product.warehouses.length : 0}</div>
                    <div><strong>Warehouse Data:</strong> {JSON.stringify(product.warehouses, null, 2)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Product Modal */}
      {showAddForm && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-2xl w-full border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Add New Product</h3>

            {/* Error and Success Messages */}
            {error && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded">
                {error}
              </div>
            )}
            {success && (
              <div className="mb-4 p-3 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 rounded">
                {success}
              </div>
            )}

            <form onSubmit={handleAddProduct} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <input
                    type="text"
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Barcode</label>
                  <input
                    type="text"
                    required
                    value={newProduct.barcode}
                    onChange={(e) => setNewProduct({ ...newProduct, barcode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Batch Number</label>
                  <input
                    type="text"
                    required
                    value={newProduct.batchNo}
                    onChange={(e) => setNewProduct({ ...newProduct, batchNo: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quantity</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={newProduct.quantity}
                    onChange={(e) => setNewProduct({ ...newProduct, quantity: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Unit Price</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={newProduct.unitPrice}
                    onChange={(e) => setNewProduct({ ...newProduct, unitPrice: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sale Price</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Minimum Stock Level</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={newProduct.minimumStockLevel}
                    onChange={(e) => setNewProduct({ ...newProduct, minimumStockLevel: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Assign to Warehouse *
                    </label>
                    <button
                      type="button"
                      onClick={handleRefreshWarehouses}
                      disabled={warehousesLoading}
                      className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded disabled:opacity-50"
                    >
                      <span className="mr-1">🔄</span>
                      {warehousesLoading ? 'Loading...' : 'Reload'}
                    </button>
                  </div>

                  {activeWarehouses.length === 0 && !warehousesLoading ? (
                    <div className="w-full px-3 py-2 border border-red-300 dark:border-red-600 rounded-lg bg-red-50 dark:bg-red-900/20">
                      <p className="text-red-600 dark:text-red-400 text-sm">
                        ⚠️ No active warehouses available. Please create one first.
                      </p>
                      <p className="text-red-500 dark:text-red-300 text-xs mt-1">
                        Go to Administration → Warehouse Management to add warehouses.
                      </p>
                    </div>
                  ) : warehousesLoading ? (
                    <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700">
                      <p className="text-gray-600 dark:text-gray-400 text-sm flex items-center">
                        <span className="animate-spin mr-2">⟳</span>
                        Loading warehouses...
                      </p>
                    </div>
                  ) : (
                    <select
                      required
                      value={newProduct.warehouseId}
                      onChange={(e) => setNewProduct({ ...newProduct, warehouseId: e.target.value })}
                      className={`form-select w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white ${newProduct.warehouseId === '0'
                        ? 'border-red-300 dark:border-red-600'
                        : 'border-gray-300 dark:border-gray-600'
                        }`}
                    >
                      <option value={0}>-- Select Warehouse --</option>
                      {activeWarehouses.map((wh) => (
                        <option key={wh.id} value={wh.id}>
                          {wh.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {newProduct.warehouseId === '0' && activeWarehouses.length > 0 && (
                    <p className="text-red-600 dark:text-red-400 text-xs mt-1">
                      Please select a warehouse to assign this product
                    </p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                  <textarea
                    value={newProduct.description}
                    onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    required
                    value={newProduct.expiryDate}
                    onChange={(e) => setNewProduct({ ...newProduct, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowAddForm(false);
                  }}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || activeWarehouses.length === 0}
                  className={`px-4 py-2 rounded transition-colors ${submitting || activeWarehouses.length === 0
                    ? 'bg-gray-400 dark:bg-gray-600 text-gray-200 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                >
                  {submitting ? 'Adding...' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {isEditing && editingProduct && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-6xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Edit Product</h3>
            {editError && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded">
                {editError}
              </div>
            )}
            {editSuccess && (
              <div className="mb-4 p-3 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 rounded">
                {editSuccess}
              </div>
            )}
            <form onSubmit={handleEditProduct} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <input
                    type="text"
                    value={editingProduct.category || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Barcode</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.barcode}
                    onChange={(e) => setEditingProduct({ ...editingProduct, barcode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Batch Number</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.batchNo}
                    onChange={(e) => setEditingProduct({ ...editingProduct, batchNo: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quantity</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={editingProduct.quantity}
                    onChange={(e) => setEditingProduct({ ...editingProduct, quantity: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Unit Price</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={editingProduct.unitPrice}
                    onChange={(e) => setEditingProduct({ ...editingProduct, unitPrice: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sale Price</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Minimum Stock Level</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={editingProduct.minimumStockLevel}
                    onChange={(e) => setEditingProduct({ ...editingProduct, minimumStockLevel: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                  <textarea
                    value={editingProduct.description || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    required
                    value={editingProduct.expiryDate}
                    onChange={(e) => setEditingProduct({ ...editingProduct, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Warehouse Assignment Section */}
              <div className="border-t border-gray-200 dark:border-gray-600 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white">📦 Warehouse Assignments</h4>
                  <button
                    type="button"
                    onClick={addWarehouseAssignment}
                    className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    + Add Warehouse
                  </button>
                </div>

                {loadingWarehouseAssignments ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-2"></div>
                    <span className="text-gray-600 dark:text-gray-400">Loading warehouse assignments...</span>
                  </div>
                ) : warehouseAssignments.length === 0 ? (
                  <div className="text-center py-8 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="text-gray-400 text-2xl mb-2">📦</div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">No warehouse assignments yet</p>
                    <button
                      type="button"
                      onClick={addWarehouseAssignment}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Add first warehouse assignment
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {warehouseAssignments
                      .filter(assignment => !assignment.isDeleted)
                      .map((assignment, index) => (
                        <div key={index} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Warehouse *
                              </label>
                              <select
                                value={assignment.warehouseId}
                                onChange={(e) => updateWarehouseAssignment(index, { warehouseId: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-600 dark:text-white"
                                required
                              >
                                <option value={0}>Select Warehouse</option>
                                {activeWarehouses
                                  .filter(warehouse =>
                                    // Allow current warehouse or warehouses not already assigned
                                    warehouse.id === assignment.warehouseId ||
                                    !warehouseAssignments.some(a => a.warehouseId === warehouse.id && !a.isDeleted && a !== assignment)
                                  )
                                  .map(warehouse => (
                                    <option key={warehouse.id} value={warehouse.id}>
                                      {warehouse.name} - {warehouse.city}
                                    </option>
                                  ))
                                }
                              </select>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Quantity *
                              </label>
                              <input
                                type="number"
                                value={assignment.quantity}
                                onChange={(e) => updateWarehouseAssignment(index, { quantity: parseInt(e.target.value) || 0 })}
                                min="0"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-600 dark:text-white"
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Batch Number *
                              </label>
                              <input
                                type="text"
                                value={assignment.batchNo}
                                onChange={(e) => updateWarehouseAssignment(index, { batchNo: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-600 dark:text-white"
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Expiry Date *
                              </label>
                              <input
                                type="date"
                                value={assignment.expiryDate}
                                onChange={(e) => updateWarehouseAssignment(index, { expiryDate: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-600 dark:text-white"
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Location (Optional)
                              </label>
                              <input
                                type="text"
                                value={assignment.location || ''}
                                onChange={(e) => updateWarehouseAssignment(index, { location: e.target.value })}
                                placeholder="e.g., A1-Shelf-2"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-600 dark:text-white"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Min Stock Level
                              </label>
                              <input
                                type="number"
                                value={assignment.minStockLevel}
                                onChange={(e) => updateWarehouseAssignment(index, { minStockLevel: parseInt(e.target.value) || 0 })}
                                min="0"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-600 dark:text-white"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Max Stock Level
                              </label>
                              <input
                                type="number"
                                value={assignment.maxStockLevel}
                                onChange={(e) => updateWarehouseAssignment(index, { maxStockLevel: parseInt(e.target.value) || 0 })}
                                min="0"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-600 dark:text-white"
                              />
                            </div>

                            <div className="flex items-end">
                              <button
                                type="button"
                                onClick={() => removeWarehouseAssignment(index)}
                                className="w-full px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                              >
                                🗑️ Remove
                              </button>
                            </div>
                          </div>

                          {/* Warning indicators */}
                          <div className="mt-3 flex flex-wrap gap-2">
                            {assignment.quantity === 0 && (
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300">
                                ❌ Out of Stock
                              </span>
                            )}
                            {assignment.quantity <= assignment.minStockLevel && assignment.quantity > 0 && (
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300">
                                ⚠️ Low Stock
                              </span>
                            )}
                            {new Date(assignment.expiryDate) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && (
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300">
                                ⏰ Expires Soon
                              </span>
                            )}
                            {assignment.isNew && (
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300">
                                ✨ New Assignment
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                >
                  Update Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {showStockModal && adjustProduct && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
              Adjust Stock: {adjustProduct.name}
            </h3>
            {adjustError && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded">
                {adjustError}
              </div>
            )}
            {adjustSuccess && (
              <div className="mb-4 p-3 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 rounded">
                {adjustSuccess}
              </div>
            )}
            <form onSubmit={handleAdjustStock} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Current Quantity</label>
                <input
                  type="number"
                  value={adjustProduct.quantity}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">New Quantity</label>
                <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-gray-900 dark:text-white font-medium">
                  {Math.max(0, adjustProduct.quantity + adjustAmount)} units
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Adjustment Amount</label>
                <input
                  type="number"
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(parseInt(e.target.value) || 0)}
                  min={-adjustProduct.quantity}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Positive for add, negative for remove"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Min: -{adjustProduct.quantity} (to avoid negative stock)
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reason</label>
                <textarea
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Enter reason for stock adjustment"
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={closeAdjustModal}
                  className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  {adjusting ? 'Adjusting...' : 'Adjust Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showBulkImport && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Bulk Import Products</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Select a CSV file to import multiple products at once.
              The CSV should have the following columns: Name, Description, Category, Barcode, Batch Number, Expiry Date, Quantity, Unit Price, Sale Price, Minimum Stock Level, <strong>Warehouse ID</strong> (required - use active warehouse IDs).
            </p>
            {activeWarehouses.length === 0 && (
              <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <p className="text-yellow-800 dark:text-yellow-200 text-sm">
                  ⚠️ No active warehouses available. Please add warehouses before importing products.
                </p>
              </div>
            )}
            {activeWarehouses.length > 0 && (
              <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-blue-800 dark:text-blue-200 text-sm font-medium">Available Warehouse IDs:</p>
                  <button
                    type="button"
                    onClick={handleRefreshWarehouses}
                    disabled={warehousesLoading}
                    className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 focus:outline-none disabled:opacity-50"
                  >
                    <span className="mr-1">🔄</span>
                    {warehousesLoading ? 'Loading...' : 'Refresh'}
                  </button>
                </div>
                <div className="space-y-1">
                  {activeWarehouses.map(warehouse => (
                    <p key={warehouse.id} className="text-blue-700 dark:text-blue-300 text-xs">
                      • ID: {warehouse.id} - {warehouse.name} ({warehouse.city})
                    </p>
                  ))}
                </div>
              </div>
            )}
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 dark:text-gray-400 focus:outline-none file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 dark:file:bg-blue-900 dark:file:text-blue-100"
            />
            <div className="mt-4 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowBulkImport(false)}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkImport}
                className={`px-4 py-2 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${!selectedFile || importing || activeWarehouses.length === 0
                  ? 'bg-gray-400 dark:bg-gray-600 text-gray-200 cursor-not-allowed'
                  : 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500'
                  }`}
                disabled={!selectedFile || importing || activeWarehouses.length === 0}
              >
                {importing ? 'Importing...' : 'Import Products'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && productToDelete && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-30 dark:bg-opacity-75">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Confirm Deletion</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Are you sure you want to delete "{productToDelete.name}"? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={cancelDeleteProduct}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;