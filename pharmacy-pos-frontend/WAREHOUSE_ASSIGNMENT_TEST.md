# Warehouse Assignment Test Guide

## 🎯 **TESTING OBJECTIVES**

1. ✅ **Verify products show correct warehouse assignments**
2. ✅ **Test warehouse filtering functionality**
3. ✅ **Verify Add Product with warehouse assignment**
4. ✅ **Test Edit Product warehouse assignment**
5. ✅ **Verify "No warehouse assigned" display**

## 🧪 **TESTING PROCEDURE**

### **Step 1: Backend Verification**
```bash
# Start backend server
cd PharmacyPOS.API
dotnet run --urls "http://localhost:5001"

# Test API endpoints
curl http://localhost:5001/api/products/health
curl http://localhost:5001/api/warehouses
curl http://localhost:5001/api/products/with-warehouses
```

**Expected Results:**
- Health: `{"status":"Healthy","databaseConnected":true}`
- Warehouses: `{"success":true,"data":[...]}`
- Products: `{"success":true,"data":[...]}` with warehouse data

### **Step 2: Frontend Testing**
```bash
# Start frontend
cd pharmacy-pos-frontend
npm start
```

**Navigate to:** `http://localhost:3000` → Inventory Management

### **Step 3: Product List Verification**

#### **3.1 Check Existing Products**
- ✅ **Products with warehouses** should show warehouse names as colored badges
- ✅ **Products without warehouses** should show "No warehouse assigned" in gray
- ✅ **Warehouse badges** should be clickable and show quantity

#### **3.2 Test Warehouse Filter**
- ✅ **Select "All Warehouses"** - should show all products
- ✅ **Select specific warehouse** - should show only products assigned to that warehouse
- ✅ **Filter should work with search** - combine warehouse filter with text search

### **Step 4: Add Product Test**

#### **4.1 Add Product with Warehouse**
1. **Click "Add Product"**
2. **Fill form:**
   - Name: "Test Product with Warehouse"
   - Batch: "TEST001"
   - Quantity: 50
   - Unit Price: 10.00
   - Sale Price: 15.00
   - **Warehouse**: Select any warehouse (required)
   - Expiry Date: Future date
3. **Click "Add Product"**
4. **Expected Results:**
   - ✅ Product appears in list immediately
   - ✅ Product shows warehouse assignment badge
   - ✅ Warehouse filter shows the product when that warehouse is selected

#### **4.2 Add Product without Warehouse**
1. **Click "Add Product"**
2. **Fill form without selecting warehouse**
3. **Click "Add Product"**
4. **Expected Results:**
   - ✅ Form should show error: "Please select a warehouse to assign this product to"
   - ✅ Product should not be created

### **Step 5: Edit Product Test**

#### **5.1 Edit Warehouse Assignment**
1. **Click edit button (✏️) on any product**
2. **Change warehouse assignment**
3. **Save changes**
4. **Expected Results:**
   - ✅ Product should show updated warehouse assignment
   - ✅ Warehouse filter should reflect the change

#### **5.2 Remove Warehouse Assignment**
1. **Click edit button (✏️) on any product**
2. **Remove warehouse assignment**
3. **Save changes**
4. **Expected Results:**
   - ✅ Product should show "No warehouse assigned"

### **Step 6: Console Log Verification**

#### **6.1 Backend Console Logs**
```
Creating product: Name=Test Product, WarehouseId=1
Product data: {"Name":"Test Product","WarehouseId":1,...}
Product created successfully: ID=X, Name=Test Product
Product verified in database: ID=X, Name=Test Product
Warehouse assignment verified: WarehouseID=1, Quantity=50
```

#### **6.2 Frontend Console Logs**
```
Fetching products...
Raw API response: {success: true, data: [...]}
Using new format data: [...]
Processing product: {productID: X, name: "Test Product", ...}
Product Test Product has 1 warehouse assignments: [...]
Mapped warehouse: {id: 1, name: "Warehouse Name", quantity: 50}
Final validated product Test Product has 1 warehouses: [...]
Products state changed: {productsCount: X, searchTerm: "", warehouseFilter: 0, filteredCount: X}
```

## 📊 **VERIFICATION CHECKLIST**

### **Backend Verification**
- [ ] Backend server starts without errors
- [ ] Health endpoint returns `DatabaseConnected: true`
- [ ] Warehouses endpoint returns warehouse data
- [ ] Products endpoint returns products with warehouse data
- [ ] No foreign key constraint errors in logs

### **Frontend Verification**
- [ ] Frontend loads without errors
- [ ] Product list displays correctly
- [ ] Warehouse assignments show as badges
- [ ] "No warehouse assigned" shows for products without warehouses
- [ ] Warehouse filter dropdown works
- [ ] Search and warehouse filter work together

### **Add Product Verification**
- [ ] Add Product form opens
- [ ] Warehouse selection is required
- [ ] Product is created with warehouse assignment
- [ ] New product appears in list immediately
- [ ] Warehouse assignment is displayed correctly

### **Edit Product Verification**
- [ ] Edit form opens with current data
- [ ] Warehouse assignment can be changed
- [ ] Changes are saved correctly
- [ ] Updated assignment is displayed

### **Console Log Verification**
- [ ] Backend logs show product creation
- [ ] Backend logs show warehouse assignment
- [ ] Frontend logs show data processing
- [ ] Frontend logs show warehouse mapping
- [ ] No errors in console

## 🚨 **COMMON ISSUES & SOLUTIONS**

### **Issue 1: "No warehouse assigned" shows for products with warehouses**
**Solution:** Check frontend data mapping in `fetchProducts()` function

### **Issue 2: Warehouse filter doesn't work**
**Solution:** Verify warehouse filter logic in `filteredProducts` function

### **Issue 3: Add Product fails with warehouse assignment**
**Solution:** Check backend transaction logic in `ProductService.CreateAsync()`

### **Issue 4: Warehouse badges don't show**
**Solution:** Verify warehouse data structure in API response

## 🎯 **EXPECTED FINAL STATE**

After successful testing:

1. **✅ Product List**: Shows products with correct warehouse assignments
2. **✅ Warehouse Filter**: Filters products by warehouse
3. **✅ Add Product**: Works with warehouse assignment
4. **✅ Edit Product**: Allows warehouse assignment changes
5. **✅ Console Logs**: Show proper data flow
6. **✅ No Errors**: Clean console without errors

## 🔧 **DEBUGGING TIPS**

1. **Check Browser Console**: Look for data processing logs
2. **Check Backend Console**: Look for product creation logs
3. **Check Network Tab**: Verify API calls are successful
4. **Check Database**: Verify warehouse assignments exist
5. **Test with Different Data**: Try various warehouse combinations

The warehouse assignment functionality should now work **perfectly**! 🎉 