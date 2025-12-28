-- SQL Script to Find Duplicate Product-Warehouse Assignments
-- This helps identify data integrity issues where a product is assigned to the same warehouse and location multiple times.

-- USE PharmacyPOS; -- Set to your database name if not already connected.

PRINT '--- Finding Duplicate Warehouse Assignments ---';

-- This query lists products that are assigned to the same warehouse and location more than once.
-- The `AssignmentCount` column will show how many times it is duplicated.
SELECT
    p.Name AS ProductName,
    wi.ProductID,
    w.Name AS WarehouseName,
    wi.WarehouseID,
    wi.Location,
    COUNT(*) AS AssignmentCount
FROM
    WarehouseItems wi
JOIN
    Products p ON wi.ProductID = p.ProductID
JOIN
    Warehouses w ON wi.WarehouseID = w.WarehouseID
GROUP BY
    p.Name,
    wi.ProductID,
    w.Name,
    wi.WarehouseID,
    wi.Location
HAVING
    COUNT(*) > 1;

PRINT '--- How to Fix Duplicates ---';
PRINT 'For each group identified above, you need to merge the records.';
PRINT 'Example for a product with ProductID = 4 in WarehouseID = 1 at Location = ''Default'':';
PRINT '1. Calculate the total quantity: SELECT SUM(Quantity) FROM WarehouseItems WHERE ProductID = 4 AND WarehouseID = 1 AND Location = ''Default'';';
PRINT '2. Identify the record to keep (e.g., the one with the lowest WarehouseItemID).';
PRINT '3. Update the record to keep with the total quantity.';
PRINT '4. Delete the other duplicate records for that group.';
GO
