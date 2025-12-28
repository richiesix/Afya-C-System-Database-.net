# IMMEDIATE TROUBLESHOOTING GUIDE
## Product Not Appearing in List & Warehouse Assignment Issues

### 🚨 **CURRENT ISSUES**
1. **Products not appearing in the product list**
2. **Products not being assigned to selected warehouse**

### 🔧 **STEP-BY-STEP FIX**

#### **Step 1: Backend Server Setup**
```bash
# 1. Stop any running servers
taskkill /F /IM dotnet.exe

# 2. Navigate to backend
cd PharmacyPOS.API

# 3. Build the project
dotnet build

# 4. Start the server with detailed logging
dotnet run --urls "http://localhost:5001"
```

**Expected Output:**
```
=== DATABASE CONNECTION TEST ===
Creating database if it doesn't exist...
Database connection verified
Current counts - Warehouses: 0, Products: 0, WarehouseItems: 0
No warehouses found, seeding warehouses...
Seeded warehouses successfully
No products found, seeding products...
Seeded products successfully
Adding warehouse assignments...
Added warehouse assignments successfully
Final counts - Warehouses: 2, Products: 3, WarehouseItems: 3
=== DATABASE SETUP COMPLETE ===
```

#### **Step 2: Test Backend Endpoints**
```bash
# Test health endpoint
curl http://localhost:5001/api/products/health

# Test debug endpoint
curl http://localhost:5001/api/products/debug

# Test products endpoint
curl http://localhost:5001/api/products

# Test products with warehouses endpoint
curl http://localhost:5001/api/products/with-warehouses
```

**Expected Results:**
- Health endpoint should return: `{"Status":"Healthy","DatabaseConnected":true}`
- Debug endpoint should show: `{"ProductCount":3,"WarehouseCount":2,"WarehouseItemCount":3}`
- Products endpoints should return products with `success: true`

#### **Step 3: Frontend Testing**
```bash
# 1. Navigate to frontend
cd pharmacy-pos-frontend

# 2. Start frontend
npm start
```

**Expected Behavior:**
- Frontend should load at `http://localhost:3000`
- Navigate to Inventory Management
- Should see products in the list (not "0 Products")
- Console should show debug logs

#### **Step 4: Add Product Test**
1. **Click "Add Product"**
2. **Fill form with test data:**
   - Name: "Test Product"
   - Batch: "TEST001"
   - Quantity: 50
   - Unit Price: 10.00
   - Sale Price: 15.00
   - Warehouse: Select any warehouse
   - Expiry Date: Future date
3. **Click "Add Product"**
4. **Check backend console** for creation logs
5. **Verify product appears in list**

### 🔍 **DEBUGGING LOGS TO CHECK**

#### **Backend Console Logs:**
```
Creating product: Name=Test Product, WarehouseId=1
Product data: {"Name":"Test Product","WarehouseId":1,...}
Product created successfully: ID=4, Name=Test Product
Product verified in database: ID=4, Name=Test Product
Warehouse assignment verified: WarehouseID=1, Quantity=50
```

#### **Frontend Console Logs:**
```
Fetching products...
Raw API response: {success: true, data: [...]}
Using new format data: [...]
Processing product: {ProductID: 1, Name: "Paracetamol 500mg", ...}
Transformed products: [...]
Final products to set: [...]
Products state changed: {productsCount: 3, filteredCount: 3}
```

### 🚨 **COMMON ISSUES & SOLUTIONS**

#### **Issue 1: Backend won't start**
**Symptoms:** `dotnet run` fails or server doesn't respond
**Solutions:**
1. Check SQL Server LocalDB is installed
2. Run: `sqllocaldb start "MSSQLLocalDB"`
3. Check connection string in `appsettings.json`

#### **Issue 2: Database connection fails**
**Symptoms:** "Database connection failed" in logs
**Solutions:**
1. Install SQL Server LocalDB: `choco install sql-server-localdb`
2. Or use SQLite: Change connection string to use SQLite

#### **Issue 3: Products not seeding**
**Symptoms:** "No products found" in logs
**Solutions:**
1. Check database permissions
2. Manually trigger seeding: `POST /api/products/seed`

#### **Issue 4: Frontend shows "0 Products"**
**Symptoms:** Products exist in database but not in UI
**Solutions:**
1. Check browser console for API errors
2. Verify API endpoint is correct: `/api/products/with-warehouses`
3. Check CORS settings

#### **Issue 5: Warehouse assignment fails**
**Symptoms:** Products created but not assigned to warehouse
**Solutions:**
1. Check warehouse exists in database
2. Verify `WarehouseId` is being sent correctly
3. Check transaction handling in `ProductService.CreateAsync()`

### 📊 **VERIFICATION CHECKLIST**

- [ ] Backend server starts without errors
- [ ] Database seeding completes successfully
- [ ] Health endpoint returns `DatabaseConnected: true`
- [ ] Debug endpoint shows products > 0
- [ ] Products endpoint returns data
- [ ] Frontend loads without errors
- [ ] Product list shows products (not "0 Products")
- [ ] Add Product form works
- [ ] New products appear in list
- [ ] Warehouse assignments are created

### 🚀 **EXPECTED FINAL STATE**

After completing these steps:

1. **✅ Backend running** on `http://localhost:5001`
2. **✅ Database seeded** with 3 products and 2 warehouses
3. **✅ Frontend running** on `http://localhost:3000`
4. **✅ Product list shows** products (not "0 Products")
5. **✅ Add Product works** and new products appear
6. **✅ Warehouse assignments** are created correctly

### 🔧 **EMERGENCY FIXES**

If issues persist:

1. **Reset Database:**
   ```bash
   # Delete database and recreate
   sqllocaldb stop "MSSQLLocalDB"
   sqllocaldb delete "MSSQLLocalDB"
   sqllocaldb start "MSSQLLocalDB"
   ```

2. **Use SQLite Instead:**
   ```json
   // In appsettings.json
   "ConnectionStrings": {
     "DefaultConnection": "Data Source=PharmacyPOS.db"
   }
   ```

3. **Manual Seeding:**
   ```bash
   curl -X POST http://localhost:5001/api/products/seed
   ```

The comprehensive debugging and logging will help identify the exact issue! 🎯 