-- Create GlobalData table in the existing PharmacyPOS database
-- This table will store global key-value pairs for the frontend

USE PharmacyPOS;
GO

-- Create GlobalData table if it doesn't exist
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='GlobalData' AND xtype='U')
BEGIN
    CREATE TABLE GlobalData (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        [Key] NVARCHAR(255) NOT NULL UNIQUE,
        Value NVARCHAR(MAX) NOT NULL,
        LastModified DATETIME2 DEFAULT GETUTCDATE(),
        ModifiedBy NVARCHAR(100) DEFAULT 'system',
        Version INT DEFAULT 1,
        CreatedAt DATETIME2 DEFAULT GETUTCDATE(),
        UpdatedAt DATETIME2 DEFAULT GETUTCDATE()
    );
    
    PRINT 'GlobalData table created successfully';
END
ELSE
BEGIN
    PRINT 'GlobalData table already exists';
END
GO

-- Create indexes for better performance
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_GlobalData_Key')
BEGIN
    CREATE INDEX IX_GlobalData_Key ON GlobalData([Key]);
    PRINT 'Index IX_GlobalData_Key created successfully';
END
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_GlobalData_LastModified')
BEGIN
    CREATE INDEX IX_GlobalData_LastModified ON GlobalData(LastModified DESC);
    PRINT 'Index IX_GlobalData_LastModified created successfully';
END
GO

-- Insert some sample data
IF NOT EXISTS (SELECT * FROM GlobalData WHERE [Key] = 'products')
BEGIN
    INSERT INTO GlobalData ([Key], Value, ModifiedBy) VALUES 
    ('products', '[]', 'system'),
    ('warehouses', '[{"id":1,"name":"Main Warehouse","location":"Building A","address":"123 Main St","contactPerson":"John Doe","phone":"555-0001","email":"main@warehouse.com","isActive":true}]', 'system'),
    ('users', '[{"userID":1,"username":"admin","password":"admin123","role":"Admin","firstName":"John","lastName":"Administrator","email":"admin@pharmacy.com","phone":"555-0001","isActive":true}]', 'system');
    
    PRINT 'Sample data inserted successfully';
END
GO

PRINT 'GlobalData table setup completed successfully';
