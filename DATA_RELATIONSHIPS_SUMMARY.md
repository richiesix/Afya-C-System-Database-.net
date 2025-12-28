# 🏥 AFYAC Pharmacy POS System - Data Relationships & Real-Time Communication

## 📋 Overview

This document provides a comprehensive overview of the data relationships and real-time communication features implemented in the AFYAC Pharmacy POS System. The system ensures that all modules communicate seamlessly and provide real-time updates across the entire application.

## 🔗 Core Data Relationships

### 1. User Relationships
```mermaid
graph TD
    User --> Sales[Sales Created]
    User --> Returns[Returns Processed]
    User --> Expenses[Expenses Created]
    User --> Transactions[Financial Transactions]
    User --> InventoryTransfers[Inventory Transfers]
    User --> AuditLogs[Audit Trail]
    User --> Notifications[Notifications]
    User --> ApprovedExpenses[Expenses Approved]
```

### 2. Product Relationships
```mermaid
graph TD
    Product --> ProductCategory[Product Category]
    Product --> SaleItems[Sale Items]
    Product --> PurchaseItems[Purchase Items]
    Product --> ReturnItems[Return Items]
    Product --> WarehouseItems[Warehouse Items]
    Product --> TransferItems[Transfer Items]
    Product --> Analytics[Analytics Data]
    Product --> Notifications[Stock Alerts]
```

### 3. Sales Relationships
```mermaid
graph TD
    Sale --> Customer[Customer]
    Sale --> User[Created By]
    Sale --> SaleItems[Sale Items]
    Sale --> Returns[Returns]
    Sale --> Analytics[Sales Analytics]
    Sale --> Transactions[Financial Transactions]
    Sale --> Notifications[Sale Notifications]
```

### 4. Inventory Relationships
```mermaid
graph TD
    Purchase --> Supplier[Supplier]
    Purchase --> PurchaseItems[Purchase Items]
    Purchase --> Analytics[Inventory Analytics]
    Purchase --> Transactions[Financial Transactions]
    
    Return --> Customer[Customer]
    Return --> OriginalSale[Original Sale]
    Return --> ReturnItems[Return Items]
    Return --> Notifications[Return Notifications]
    
    InventoryTransfer --> FromWarehouse[From Warehouse]
    InventoryTransfer --> ToWarehouse[To Warehouse]
    InventoryTransfer --> TransferItems[Transfer Items]
    InventoryTransfer --> User[Managed By]
```

### 5. Financial Relationships
```mermaid
graph TD
    Expense --> ExpenseCategory[Expense Category]
    Expense --> User[Created By]
    Expense --> ApprovedByUser[Approved By]
    Expense --> Transactions[Financial Transactions]
    Expense --> Notifications[Expense Notifications]
    
    Account --> Transactions[Account Transactions]
    Transaction --> Account[Account]
    Transaction --> User[Created By]
```

## ⚡ Real-Time Communication Features

### 1. Automatic Inventory Updates

#### Sales → Inventory
- **Trigger**: When a sale is created
- **Action**: Automatically reduces product quantities
- **Real-time Updates**:
  - Product stock levels updated immediately
  - Low stock alerts generated if threshold reached
  - Analytics updated for sales performance
  - Dashboard metrics refreshed

```csharp
// Example: Sale creation triggers multiple updates
public async Task<SaleDto> CreateSaleAsync(CreateSaleDto dto)
{
    var sale = await _saleRepository.CreateAsync(sale);
    
    // 1. Update inventory
    await _dataRelationshipService.UpdateInventoryOnSaleAsync(sale.SaleID);
    
    // 2. Generate analytics
    await _dataRelationshipService.GenerateSalesAnalyticsAsync(DateTime.UtcNow.Date);
    
    // 3. Check for alerts
    await _dataRelationshipService.CheckLowStockAlertsAsync();
    
    return MapToDto(sale);
}
```

#### Purchases → Inventory
- **Trigger**: When a purchase is created
- **Action**: Automatically increases product quantities
- **Real-time Updates**:
  - Product stock levels updated immediately
  - Expiry date tracking for new products
  - Inventory analytics updated
  - Cost calculations updated

#### Returns → Inventory
- **Trigger**: When a return is approved
- **Action**: Conditionally restores product quantities
- **Real-time Updates**:
  - Stock restored only for "good" condition items
  - Return analytics updated
  - Customer analytics updated

#### Transfers → Warehouse
- **Trigger**: When inventory transfer is completed
- **Action**: Updates warehouse stock levels
- **Real-time Updates**:
  - Source warehouse stock reduced
  - Destination warehouse stock increased
  - Transfer analytics updated

### 2. Real-Time Analytics Generation

#### Sales Analytics
- **Metrics Tracked**:
  - Daily, weekly, monthly revenue
  - Average order value
  - Top selling products
  - Customer segments
  - Profit margins

#### Inventory Analytics
- **Metrics Tracked**:
  - Stock turnover rates
  - Inventory value
  - Low stock alerts
  - Expiry tracking
  - Category performance

#### Customer Analytics
- **Metrics Tracked**:
  - Customer lifetime value
  - Purchase patterns
  - Customer segments
  - Retention rates
  - Top customers

#### Financial Analytics
- **Metrics Tracked**:
  - Revenue trends
  - Expense analysis
  - Profit margins
  - Cash flow
  - Account balances

### 3. Real-Time Notifications & Alerts

#### Low Stock Alerts
- **Trigger**: When product quantity ≤ minimum stock level
- **Notification Type**: Warning
- **Category**: Inventory
- **Real-time Action**: Immediate notification generation

#### Expiry Alerts
- **Trigger**: When product expires within 30 days
- **Notification Type**: Warning/Error (based on days until expiry)
- **Category**: Inventory
- **Real-time Action**: Daily expiry checks

#### Pending Returns
- **Trigger**: When returns are in "pending" status
- **Notification Type**: Info
- **Category**: Returns
- **Real-time Action**: Batch notification generation

#### Pending Expenses
- **Trigger**: When expenses are in "pending" status
- **Notification Type**: Info
- **Category**: Financial
- **Real-time Action**: Batch notification generation

### 4. Cross-Module Communication

#### Dashboard Real-Time Updates
```csharp
public async Task<object> GetDashboardNotifications()
{
    // 1. Process all real-time updates
    await _dataRelationshipService.ProcessRealTimeUpdatesAsync();
    
    // 2. Get recent notifications
    var notifications = await _context.Notifications
        .Where(n => n.IsActive)
        .OrderByDescending(n => n.CreatedAt)
        .Take(10)
        .ToListAsync();
    
    // 3. Get alert counts
    var alerts = await GetAlertCounts();
    
    return new { notifications, alerts };
}
```

#### Comprehensive Analytics
```csharp
public async Task<Dictionary<string, object>> GetComprehensiveAnalyticsAsync()
{
    // 1. Update all analytics
    await UpdateAllAnalyticsAsync();
    
    // 2. Get cross-entity insights
    var insights = await GetCrossEntityInsightsAsync();
    
    // 3. Return comprehensive data
    return new Dictionary<string, object>
    {
        ["sales"] = await GetSalesAnalytics(),
        ["inventory"] = await GetInventoryAnalytics(),
        ["customers"] = await GetCustomerAnalytics(),
        ["financial"] = await GetFinancialAnalytics(),
        ["insights"] = insights
    };
}
```

## 🔄 Data Flow Patterns

### 1. Create → Update → Notify Pattern
```
1. User creates a sale
2. System updates inventory
3. System generates analytics
4. System checks for alerts
5. System creates notifications
6. Dashboard updates in real-time
```

### 2. Approve → Update → Notify Pattern
```
1. Manager approves return/expense
2. System updates related data
3. System generates notifications
4. Dashboard reflects changes
```

### 3. Transfer → Update → Sync Pattern
```
1. User initiates inventory transfer
2. System updates warehouse items
3. System syncs across warehouses
4. System updates analytics
```

## 📊 Real-Time Metrics

### Dashboard Metrics
- **Sales**: Today's sales, revenue, transactions
- **Inventory**: Stock levels, low stock count, total value
- **Customers**: Total customers, new customers this month
- **Financial**: Total expenses, account balances, net profit
- **Alerts**: Low stock, expiring products, pending items

### Notification System
- **Real-time Alerts**: Immediate notification generation
- **Batch Processing**: Daily checks for expiry and pending items
- **User-specific**: Notifications filtered by user role and permissions
- **Category-based**: Notifications organized by module (inventory, sales, financial)

## 🛡️ Data Integrity & Consistency

### 1. Transaction Management
- All related updates wrapped in database transactions
- Rollback on failure to maintain consistency
- Proper error handling and logging

### 2. Foreign Key Constraints
- Proper cascade delete behaviors configured
- Restrict deletes where appropriate
- Set null for optional relationships

### 3. Audit Trail
- All changes logged in AuditLog table
- User tracking for all operations
- Timestamp tracking for data lineage

### 4. Data Validation
- Input validation at API level
- Business rule validation in services
- Database constraint validation

## 🚀 Performance Optimizations

### 1. Indexing Strategy
- Primary key indexes on all tables
- Foreign key indexes for join performance
- Composite indexes for common queries
- Date-based indexes for analytics

### 2. Query Optimization
- Efficient Entity Framework queries
- Lazy loading for large datasets
- Pagination for list operations
- Selective includes for related data

### 3. Caching Strategy
- Application-level caching for frequently accessed data
- Database query result caching
- Analytics result caching

## 🔐 Security & Access Control

### 1. Role-Based Access
- Admin: Full system access
- Manager: Sales, inventory, expense approval
- Cashier: Sales processing, basic inventory
- Pharmacist: Product management, returns

### 2. Data Isolation
- User-specific notifications
- Role-based data access
- Audit trail for all operations

### 3. API Security
- JWT authentication
- Role-based authorization
- Input validation and sanitization

## 📈 Monitoring & Maintenance

### 1. Real-Time Monitoring
- Database performance monitoring
- API response time tracking
- Error rate monitoring
- User activity tracking

### 2. Maintenance Tasks
- Daily analytics generation
- Weekly data cleanup
- Monthly performance optimization
- Quarterly data archiving

## 🎯 Benefits of This Architecture

### 1. Real-Time Responsiveness
- Immediate updates across all modules
- Instant notification generation
- Live dashboard metrics
- Real-time analytics

### 2. Data Consistency
- Automatic relationship maintenance
- Transaction-based updates
- Proper error handling
- Audit trail tracking

### 3. Scalability
- Modular architecture
- Efficient database design
- Optimized queries
- Caching strategies

### 4. User Experience
- Instant feedback on actions
- Real-time alerts and notifications
- Comprehensive dashboard
- Cross-module insights

## 🔮 Future Enhancements

### 1. Advanced Analytics
- Predictive analytics for demand forecasting
- Machine learning for customer segmentation
- Automated reorder suggestions
- Trend analysis and reporting

### 2. Integration Capabilities
- External supplier APIs
- Payment gateway integration
- Email/SMS notifications
- Mobile app synchronization

### 3. Performance Improvements
- Real-time streaming analytics
- Advanced caching strategies
- Database optimization
- Microservices architecture

This comprehensive data relationship system ensures that the AFYAC Pharmacy POS System operates as a cohesive, real-time platform where all modules communicate seamlessly and provide immediate value to users through instant updates, alerts, and insights. 