const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');

const app = express();
const PORT = process.env.PORT || 5002;

// In-memory storage (for development without MongoDB)
const globalDataStore = new Map();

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

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        version: '1.0.0',
        storage: 'in-memory',
        dataCount: globalDataStore.size
    });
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

        const data = globalDataStore.get(key.trim());

        if (!data) {
            return res.status(404).json({
                success: false,
                message: 'Data not found for the specified key'
            });
        }

        res.json({
            success: true,
            data: {
                key: data.key,
                value: data.value,
                metadata: data.metadata,
                createdAt: data.createdAt,
                updatedAt: data.updatedAt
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

        const allData = Array.from(globalDataStore.values())
            .sort((a, b) => new Date(b.metadata.lastModified) - new Date(a.metadata.lastModified))
            .slice(parseInt(skip), parseInt(skip) + parseInt(limit));

        res.json({
            success: true,
            data: allData,
            pagination: {
                total: globalDataStore.size,
                limit: parseInt(limit),
                skip: parseInt(skip),
                hasMore: (parseInt(skip) + parseInt(limit)) < globalDataStore.size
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
        const now = new Date();

        // Check if data already exists
        const existingData = globalDataStore.get(trimmedKey);

        let result;
        if (existingData) {
            // Update existing data
            result = {
                key: trimmedKey,
                value: value,
                metadata: {
                    lastModified: now,
                    modifiedBy: modifiedBy,
                    version: existingData.metadata.version + 1
                },
                createdAt: existingData.createdAt,
                updatedAt: now
            };
        } else {
            // Create new data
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

        globalDataStore.set(trimmedKey, result);

        res.json({
            success: true,
            message: existingData ? 'Data updated successfully' : 'Data created successfully',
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
        const now = new Date();
        const existingData = globalDataStore.get(trimmedKey);

        const result = {
            key: trimmedKey,
            value: value,
            metadata: {
                lastModified: now,
                modifiedBy: modifiedBy,
                version: existingData ? existingData.metadata.version + 1 : 1
            },
            createdAt: existingData ? existingData.createdAt : now,
            updatedAt: now
        };

        globalDataStore.set(trimmedKey, result);

        res.json({
            success: true,
            message: 'Data updated successfully',
            data: result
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

        const result = globalDataStore.get(key.trim());

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Data not found for the specified key'
            });
        }

        globalDataStore.delete(key.trim());

        res.json({
            success: true,
            message: 'Data deleted successfully',
            data: {
                key: result.key,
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
app.listen(PORT, () => {
    console.log(`🚀 Global API Server (In-Memory) running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`💾 Storage: In-Memory (data will be lost on restart)`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    process.exit(0);
});
