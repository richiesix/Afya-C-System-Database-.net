-- SQL Cleanup Script for PharmacyPOS Database
-- Restores data integrity by removing orphaned and invalid records.

-- Best practice: Always back up your database before running delete scripts.
-- USE PharmacyPOS; -- Set to your database name if not already connected.

BEGIN TRANSACTION;

-- Step 1: Delete WarehouseItems that are linked to non-existent Products.
-- This cleans up orphaned records in the linking table (WarehouseItem) that point to a ProductID that no longer exists.
DELETE FROM WarehouseItems
WHERE ProductID NOT IN (SELECT ProductID FROM Products);

PRINT 'Step 1: Deleted ' + CAST(@@ROWCOUNT AS VARCHAR) + ' orphaned warehouse items (linked to non-existent products).';

-- Step 2: Delete Products that have a null or empty name.
-- These are considered invalid data and can cause "Unknown Product" issues in the UI.
DELETE FROM Products
WHERE Name IS NULL OR LTRIM(RTRIM(Name)) = '';

PRINT 'Step 2: Deleted ' + CAST(@@ROWCOUNT AS VARCHAR) + ' products with a null or empty name.';

-- Step 3: Delete Products that are not assigned to any warehouse.
-- This enforces the business rule that a product must exist in at least one warehouse.
DELETE FROM Products
WHERE ProductID NOT IN (SELECT DISTINCT ProductID FROM WarehouseItems);

PRINT 'Step 3: Deleted ' + CAST(@@ROWCOUNT AS VARCHAR) + ' products with no warehouse assignments.';

-- Step 4: Safety check to clean up any newly orphaned WarehouseItems.
-- This is relevant if your database does not have cascading deletes enabled on the foreign key.
DELETE FROM WarehouseItems
WHERE ProductID NOT IN (SELECT ProductID FROM Products);

PRINT 'Step 4 (Safety Check): Deleted ' + CAST(@@ROWCOUNT AS VARCHAR) + ' additional orphaned warehouse items.';

PRINT '----------------------------------------------------';
PRINT 'Cleanup script finished.';
PRINT 'Review the changes and then COMMIT to make them permanent, or ROLLBACK to undo them.';
PRINT 'Example:';
PRINT '  COMMIT;';
PRINT '  -- or';
PRINT '  ROLLBACK;';
GO

-- To verify what will be deleted before committing, you can run these SELECT statements:
/*
PRINT '--- Verification Queries (run before commit) ---';

PRINT 'Orphaned WarehouseItems to be deleted:';
SELECT * FROM WarehouseItems WHERE ProductID NOT IN (SELECT ProductID FROM Products);

PRINT 'Products with no name to be deleted:';
SELECT * FROM Products WHERE Name IS NULL OR LTRIM(RTRIM(Name)) = '';

PRINT 'Products with no warehouse assignments to be deleted:';
SELECT * FROM Products WHERE ProductID NOT IN (SELECT DISTINCT ProductID FROM WarehouseItems);
*/
