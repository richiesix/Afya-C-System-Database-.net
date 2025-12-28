const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');

const app = express();
const PORT = process.env.PORT || 5002;

// SQL Server configuration - using LocalDB like the main application
const sqlConfig = {
    server: process.env.SQL_SERVER || '(localdb)\\mssqllocaldb',
    database: process.env.SQL_DATABASE || 'PharmacyPOS',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
        trustedConnection: true
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

// Security middleware
app.use(helmet());
app.use(compression());

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // limit each IP to 1000 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// CORS configuration
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:3001', 'https://localhost:3000', 'https://localhost:3001'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Initialize SQL Server connection
let pool;

async function initializeDatabase() {
    try {
        console.log('Connecting to SQL Server...');
        pool = await sql.connect(sqlConfig);
        console.log('✅ Connected to SQL Server');

        // Create GlobalData table if it doesn't exist
        await createGlobalDataTable();
        console.log('✅ GlobalData table ready');
    } catch (error) {
        console.error('❌ SQL Server connection error:', error);
        process.exit(1);
    }
}

async function createGlobalDataTable() {
    try {
        const request = pool.request();
        await request.query(`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='GlobalData' AND xtype='U')
            CREATE TABLE GlobalData (
                Id INT IDENTITY(1,1) PRIMARY KEY,
                [Key] NVARCHAR(255) NOT NULL UNIQUE,
                Value NVARCHAR(MAX) NOT NULL,
                LastModified DATETIME2 DEFAULT GETUTCDATE(),
                ModifiedBy NVARCHAR(100) DEFAULT 'system',
                Version INT DEFAULT 1,
                CreatedAt DATETIME2 DEFAULT GETUTCDATE(),
                UpdatedAt DATETIME2 DEFAULT GETUTCDATE()
            )
        `);

        // Create indexes for better performance
        await request.query(`
            IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_GlobalData_Key')
            CREATE INDEX IX_GlobalData_Key ON GlobalData([Key])
        `);

        await request.query(`
            IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_GlobalData_LastModified')
            CREATE INDEX IX_GlobalData_LastModified ON GlobalData(LastModified DESC)
        `);
    } catch (error) {
        console.error('Error creating GlobalData table:', error);
        throw error;
    }
}

// Health check endpoint
app.get('/health', async (req, res) => {
    try {
        const request = pool.request();
        const result = await request.query('SELECT COUNT(*) as count FROM GlobalData');

        res.json({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            version: '1.0.0',
            storage: 'sql-server',
            dataCount: result.recordset[0].count,
            database: sqlConfig.database,
            server: sqlConfig.server
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// GET /global/:key - Fetch global data by key
app.get('/global/:key', async (req, res) => {
    try {
        const { key } = req.params;

        if (!key || key.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Key is required'
            });
        }

        const request = pool.request();
        request.input('key', sql.NVarChar, key.trim());

        const result = await request.query(`
            SELECT [Key], Value, LastModified, ModifiedBy, Version, CreatedAt, UpdatedAt
            FROM GlobalData 
            WHERE [Key] = @key
        `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Data not found for the specified key'
            });
        }

        const data = result.recordset[0];
        res.json({
            success: true,
            data: {
                key: data.Key,
                value: JSON.parse(data.Value),
                metadata: {
                    lastModified: data.LastModified,
                    modifiedBy: data.ModifiedBy,
                    version: data.Version
                },
                createdAt: data.CreatedAt,
                updatedAt: data.UpdatedAt
            }
        });
    } catch (error) {
        console.error('Error fetching global data:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// GET /global - Fetch all global data
app.get('/global', async (req, res) => {
    try {
        const { limit = 100, skip = 0 } = req.query;

        const request = pool.request();
        request.input('limit', sql.Int, parseInt(limit));
        request.input('skip', sql.Int, parseInt(skip));

        const result = await request.query(`
            SELECT [Key], Value, LastModified, ModifiedBy, Version, CreatedAt, UpdatedAt
            FROM GlobalData 
            ORDER BY LastModified DESC
            OFFSET @skip ROWS
            FETCH NEXT @limit ROWS ONLY
        `);

        const countResult = await pool.request().query('SELECT COUNT(*) as total FROM GlobalData');
        const total = countResult.recordset[0].total;

        const data = result.recordset.map(row => ({
            key: row.Key,
            value: JSON.parse(row.Value),
            metadata: {
                lastModified: row.LastModified,
                modifiedBy: row.ModifiedBy,
                version: row.Version
            },
            createdAt: row.CreatedAt,
            updatedAt: row.UpdatedAt
        }));

        res.json({
            success: true,
            data: data,
            pagination: {
                total: total,
                limit: parseInt(limit),
                skip: parseInt(skip),
                hasMore: (parseInt(skip) + parseInt(limit)) < total
            }
        });
    } catch (error) {
        console.error('Error fetching all global data:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// POST /global - Save or update global data
app.post('/global', async (req, res) => {
    try {
        const { key, value, modifiedBy = 'system' } = req.body;

        if (!key || key.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Key is required'
            });
        }

        if (value === undefined || value === null) {
            return res.status(400).json({
                success: false,
                message: 'Value is required'
            });
        }

        const trimmedKey = key.trim();
        const valueJson = JSON.stringify(value);
        const now = new Date();

        const request = pool.request();
        request.input('key', sql.NVarChar, trimmedKey);
        request.input('value', sql.NVarChar(sql.MAX), valueJson);
        request.input('modifiedBy', sql.NVarChar, modifiedBy);
        request.input('now', sql.DateTime2, now);

        // Check if data exists
        const checkResult = await request.query(`
            SELECT Id, Version FROM GlobalData WHERE [Key] = @key
        `);

        let result;
        if (checkResult.recordset.length > 0) {
            // Update existing data
            const existingData = checkResult.recordset[0];
            const newVersion = existingData.Version + 1;

            await request.query(`
                UPDATE GlobalData 
                SET Value = @value, 
                    LastModified = @now, 
                    ModifiedBy = @modifiedBy, 
                    Version = @newVersion,
                    UpdatedAt = @now
                WHERE [Key] = @key
            `);

            result = {
                key: trimmedKey,
                value: value,
                metadata: {
                    lastModified: now,
                    modifiedBy: modifiedBy,
                    version: newVersion
                },
                createdAt: existingData.CreatedAt,
                updatedAt: now
            };
        } else {
            // Create new data
            await request.query(`
                INSERT INTO GlobalData ([Key], Value, LastModified, ModifiedBy, Version, CreatedAt, UpdatedAt)
                VALUES (@key, @value, @now, @modifiedBy, 1, @now, @now)
            `);

            result = {
                key: trimmedKey,
                value: value,
                metadata: {
                    lastModified: now,
                    modifiedBy: modifiedBy,
                    version: 1
                },
                createdAt: now,
                updatedAt: now
            };
        }

        res.json({
            success: true,
            message: checkResult.recordset.length > 0 ? 'Data updated successfully' : 'Data created successfully',
            data: result
        });
    } catch (error) {
        console.error('Error saving global data:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// PUT /global/:key - Update specific global data
app.put('/global/:key', async (req, res) => {
    try {
        const { key } = req.params;
        const { value, modifiedBy = 'system' } = req.body;

        if (!key || key.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Key is required'
            });
        }

        if (value === undefined || value === null) {
            return res.status(400).json({
                success: false,
                message: 'Value is required'
            });
        }

        const trimmedKey = key.trim();
        const valueJson = JSON.stringify(value);
        const now = new Date();

        const request = pool.request();
        request.input('key', sql.NVarChar, trimmedKey);
        request.input('value', sql.NVarChar(sql.MAX), valueJson);
        request.input('modifiedBy', sql.NVarChar, modifiedBy);
        request.input('now', sql.DateTime2, now);

        // Use MERGE to insert or update
        await request.query(`
            MERGE GlobalData AS target
            USING (SELECT @key AS [Key], @value AS Value, @modifiedBy AS ModifiedBy, @now AS LastModified) AS source
            ON target.[Key] = source.[Key]
            WHEN MATCHED THEN
                UPDATE SET 
                    Value = source.Value,
                    LastModified = source.LastModified,
                    ModifiedBy = source.ModifiedBy,
                    Version = target.Version + 1,
                    UpdatedAt = source.LastModified
            WHEN NOT MATCHED THEN
                INSERT ([Key], Value, LastModified, ModifiedBy, Version, CreatedAt, UpdatedAt)
                VALUES (source.[Key], source.Value, source.LastModified, source.ModifiedBy, 1, source.LastModified, source.LastModified);
        `);

        // Get the result
        const resultRequest = pool.request();
        resultRequest.input('key', sql.NVarChar, trimmedKey);
        const result = await resultRequest.query(`
            SELECT [Key], Value, LastModified, ModifiedBy, Version, CreatedAt, UpdatedAt
            FROM GlobalData 
            WHERE [Key] = @key
        `);

        const data = result.recordset[0];
        res.json({
            success: true,
            message: 'Data updated successfully',
            data: {
                key: data.Key,
                value: JSON.parse(data.Value),
                metadata: {
                    lastModified: data.LastModified,
                    modifiedBy: data.ModifiedBy,
                    version: data.Version
                },
                createdAt: data.CreatedAt,
                updatedAt: data.UpdatedAt
            }
        });
    } catch (error) {
        console.error('Error updating global data:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// DELETE /global/:key - Delete global data
app.delete('/global/:key', async (req, res) => {
    try {
        const { key } = req.params;

        if (!key || key.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Key is required'
            });
        }

        const request = pool.request();
        request.input('key', sql.NVarChar, key.trim());

        // Get the data before deleting
        const getResult = await request.query(`
            SELECT [Key] FROM GlobalData WHERE [Key] = @key
        `);

        if (getResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Data not found for the specified key'
            });
        }

        // Delete the data
        await request.query(`
            DELETE FROM GlobalData WHERE [Key] = @key
        `);

        res.json({
            success: true,
            message: 'Data deleted successfully',
            data: {
                key: getResult.recordset[0].Key,
                deletedAt: new Date()
            }
        });
    } catch (error) {
        console.error('Error deleting global data:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint not found',
        path: req.originalUrl
    });
});

// Start server
async function startServer() {
    try {
        await initializeDatabase();

        app.listen(PORT, () => {
            console.log(`🚀 Global API Server (SQL Server) running on port ${PORT}`);
            console.log(`📊 Health check: http://localhost:${PORT}/health`);
            console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`💾 Storage: SQL Server (${sqlConfig.database})`);
            console.log(`🔗 Server: ${sqlConfig.server}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully');
    if (pool) {
        await pool.close();
        console.log('SQL Server connection closed');
    }
    process.exit(0);
});

process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully');
    if (pool) {
        await pool.close();
        console.log('SQL Server connection closed');
    }
    process.exit(0);
});

startServer();
