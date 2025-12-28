const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5002;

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

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pharmacy-global-data';

mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => {
        console.log('✅ Connected to MongoDB');
    })
    .catch((error) => {
        console.error('❌ MongoDB connection error:', error);
        console.log('⚠️  Server will continue running but warehouse features will not work');
        console.log('💡 To fix: Install and start MongoDB or use MongoDB Atlas');
    });

// Global Data Schema
const globalDataSchema = new mongoose.Schema({
    key: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    metadata: {
        type: {
            lastModified: {
                type: Date,
                default: Date.now
            },
            modifiedBy: {
                type: String,
                default: 'system'
            },
            version: {
                type: Number,
                default: 1
            }
        },
        default: {}
    }
}, {
    timestamps: true
});

// Create indexes for better performance
globalDataSchema.index({ key: 1 });
globalDataSchema.index({ 'metadata.lastModified': -1 });

const GlobalData = mongoose.model('GlobalData', globalDataSchema);

// Warehouse Schema
const warehouseSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    location: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500
    },
    address: {
        type: String,
        trim: true,
        maxlength: 200
    },
    city: {
        type: String,
        trim: true,
        maxlength: 50
    },
    state: {
        type: String,
        trim: true,
        maxlength: 50
    },
    zipCode: {
        type: String,
        trim: true,
        maxlength: 20
    },
    country: {
        type: String,
        trim: true,
        maxlength: 50,
        default: 'Kenya'
    },
    phone: {
        type: String,
        trim: true,
        maxlength: 20
    },
    email: {
        type: String,
        trim: true,
        maxlength: 100,
        lowercase: true
    },
    manager: {
        type: String,
        trim: true,
        maxlength: 100
    },
    capacity: {
        type: Number,
        default: 1000,
        min: 0
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'maintenance'],
        default: 'active'
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Create indexes for better performance
warehouseSchema.index({ name: 1 });
warehouseSchema.index({ location: 1 });
warehouseSchema.index({ status: 1 });
warehouseSchema.index({ isActive: 1 });

const Warehouse = mongoose.model('Warehouse', warehouseSchema);

// In-memory storage for when MongoDB is not available
let inMemoryWarehouses = [];
let nextWarehouseId = 1;

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        version: '1.0.0'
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

        const data = await GlobalData.findOne({ key: key.trim() });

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

// GET /global - Fetch all global data (for debugging/admin purposes)
app.get('/global', async (req, res) => {
    try {
        const { limit = 100, skip = 0 } = req.query;

        const data = await GlobalData.find({})
            .sort({ 'metadata.lastModified': -1 })
            .limit(parseInt(limit))
            .skip(parseInt(skip))
            .select('key value metadata createdAt updatedAt');

        const total = await GlobalData.countDocuments();

        res.json({
            success: true,
            data: data,
            pagination: {
                total,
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

        // Check if data already exists
        const existingData = await GlobalData.findOne({ key: trimmedKey });

        let result;
        if (existingData) {
            // Update existing data
            existingData.value = value;
            existingData.metadata.lastModified = new Date();
            existingData.metadata.modifiedBy = modifiedBy;
            existingData.metadata.version += 1;

            result = await existingData.save();
        } else {
            // Create new data
            result = await GlobalData.create({
                key: trimmedKey,
                value: value,
                metadata: {
                    lastModified: new Date(),
                    modifiedBy: modifiedBy,
                    version: 1
                }
            });
        }

        res.json({
            success: true,
            message: existingData ? 'Data updated successfully' : 'Data created successfully',
            data: {
                key: result.key,
                value: result.value,
                metadata: result.metadata,
                createdAt: result.createdAt,
                updatedAt: result.updatedAt
            }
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

        const result = await GlobalData.findOneAndUpdate(
            { key: trimmedKey },
            {
                value: value,
                metadata: {
                    lastModified: new Date(),
                    modifiedBy: modifiedBy,
                    version: { $inc: 1 }
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true
            }
        );

        res.json({
            success: true,
            message: 'Data updated successfully',
            data: {
                key: result.key,
                value: result.value,
                metadata: result.metadata,
                createdAt: result.createdAt,
                updatedAt: result.updatedAt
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

        const result = await GlobalData.findOneAndDelete({ key: key.trim() });

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Data not found for the specified key'
            });
        }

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

// ==================== WAREHOUSE API ENDPOINTS ====================

// GET /api/warehouses - Get all warehouses
app.get('/api/warehouses', async (req, res) => {
    try {
        const { status, isActive, limit = 100, skip = 0 } = req.query;

        // Check if MongoDB is connected
        if (mongoose.connection.readyState !== 1) {
            console.log('MongoDB not connected, using in-memory storage');

            // Use in-memory storage
            let filteredWarehouses = [...inMemoryWarehouses];

            // Apply filters
            if (status) {
                filteredWarehouses = filteredWarehouses.filter(w => w.status === status);
            }
            if (isActive !== undefined) {
                const isActiveBool = isActive === 'true';
                filteredWarehouses = filteredWarehouses.filter(w => w.isActive === isActiveBool);
            }

            // Sort by createdAt (newest first)
            filteredWarehouses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            // Apply pagination
            const total = filteredWarehouses.length;
            const warehouses = filteredWarehouses.slice(parseInt(skip), parseInt(skip) + parseInt(limit));

            return res.json({
                success: true,
                data: warehouses,
                pagination: {
                    total,
                    limit: parseInt(limit),
                    skip: parseInt(skip),
                    hasMore: (parseInt(skip) + parseInt(limit)) < total
                }
            });
        }

        // MongoDB is connected, use database
        const filter = {};
        if (status) filter.status = status;
        if (isActive !== undefined) filter.isActive = isActive === 'true';

        const warehouses = await Warehouse.find(filter)
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip(parseInt(skip))
            .select('-__v');

        const total = await Warehouse.countDocuments(filter);

        res.json({
            success: true,
            data: warehouses,
            pagination: {
                total,
                limit: parseInt(limit),
                skip: parseInt(skip),
                hasMore: (parseInt(skip) + parseInt(limit)) < total
            }
        });
    } catch (error) {
        console.error('Error fetching warehouses:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// GET /api/warehouses/:id - Get warehouse by ID
app.get('/api/warehouses/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid warehouse ID'
            });
        }

        const warehouse = await Warehouse.findById(id).select('-__v');

        if (!warehouse) {
            return res.status(404).json({
                success: false,
                message: 'Warehouse not found'
            });
        }

        res.json({
            success: true,
            data: warehouse
        });
    } catch (error) {
        console.error('Error fetching warehouse:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// POST /api/warehouses - Create new warehouse
app.post('/api/warehouses', async (req, res) => {
    try {
        const {
            name,
            location,
            description,
            address,
            city,
            state,
            zipCode,
            country,
            phone,
            email,
            manager,
            capacity,
            status
        } = req.body;

        // Validation
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Warehouse name is required'
            });
        }

        if (!location || !location.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Warehouse location is required'
            });
        }

        // Check if MongoDB is connected
        if (mongoose.connection.readyState !== 1) {
            console.log('MongoDB not connected, using in-memory storage');

            // Check if warehouse with same name already exists in memory
            const existingWarehouse = inMemoryWarehouses.find(w =>
                w.name.toLowerCase() === name.trim().toLowerCase() && w.isActive
            );

            if (existingWarehouse) {
                return res.status(400).json({
                    success: false,
                    message: 'A warehouse with this name already exists'
                });
            }

            // Create new warehouse in memory
            const newWarehouse = {
                _id: `warehouse_${nextWarehouseId++}`,
                name: name.trim(),
                location: location.trim(),
                description: description?.trim() || '',
                address: address?.trim() || '',
                city: city?.trim() || '',
                state: state?.trim() || '',
                zipCode: zipCode?.trim() || '',
                country: country?.trim() || 'Kenya',
                phone: phone?.trim() || '',
                email: email?.trim() || '',
                manager: manager?.trim() || '',
                capacity: capacity || 1000,
                status: status || 'active',
                isActive: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            inMemoryWarehouses.push(newWarehouse);

            return res.status(201).json({
                success: true,
                message: 'Warehouse created successfully (in-memory)',
                data: newWarehouse
            });
        }

        // MongoDB is connected, use database
        // Check if warehouse with same name already exists
        const existingWarehouse = await Warehouse.findOne({
            name: name.trim(),
            isActive: true
        });

        if (existingWarehouse) {
            return res.status(400).json({
                success: false,
                message: 'A warehouse with this name already exists'
            });
        }

        // Create new warehouse
        const warehouse = new Warehouse({
            name: name.trim(),
            location: location.trim(),
            description: description?.trim(),
            address: address?.trim(),
            city: city?.trim(),
            state: state?.trim(),
            zipCode: zipCode?.trim(),
            country: country?.trim() || 'Kenya',
            phone: phone?.trim(),
            email: email?.trim(),
            manager: manager?.trim(),
            capacity: capacity || 1000,
            status: status || 'active'
        });

        const savedWarehouse = await warehouse.save();

        res.status(201).json({
            success: true,
            message: 'Warehouse created successfully',
            data: savedWarehouse
        });
    } catch (error) {
        console.error('Error creating warehouse:', error);

        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: errors
            });
        }

        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// PUT /api/warehouses/:id - Update warehouse
app.put('/api/warehouses/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid warehouse ID'
            });
        }

        // Remove fields that shouldn't be updated
        delete updateData._id;
        delete updateData.createdAt;
        delete updateData.updatedAt;
        delete updateData.__v;

        // Trim string fields
        Object.keys(updateData).forEach(key => {
            if (typeof updateData[key] === 'string') {
                updateData[key] = updateData[key].trim();
            }
        });

        // Check if name is being updated and if it conflicts
        if (updateData.name) {
            const existingWarehouse = await Warehouse.findOne({
                name: updateData.name,
                _id: { $ne: id },
                isActive: true
            });

            if (existingWarehouse) {
                return res.status(400).json({
                    success: false,
                    message: 'A warehouse with this name already exists'
                });
            }
        }

        const warehouse = await Warehouse.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).select('-__v');

        if (!warehouse) {
            return res.status(404).json({
                success: false,
                message: 'Warehouse not found'
            });
        }

        res.json({
            success: true,
            message: 'Warehouse updated successfully',
            data: warehouse
        });
    } catch (error) {
        console.error('Error updating warehouse:', error);

        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: errors
            });
        }

        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// DELETE /api/warehouses/:id - Delete warehouse (soft delete)
app.delete('/api/warehouses/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid warehouse ID'
            });
        }

        const warehouse = await Warehouse.findByIdAndUpdate(
            id,
            { isActive: false, status: 'inactive' },
            { new: true }
        ).select('-__v');

        if (!warehouse) {
            return res.status(404).json({
                success: false,
                message: 'Warehouse not found'
            });
        }

        res.json({
            success: true,
            message: 'Warehouse deleted successfully',
            data: warehouse
        });
    } catch (error) {
        console.error('Error deleting warehouse:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// GET /api/warehouses/active - Get only active warehouses
app.get('/api/warehouses/active', async (req, res) => {
    try {
        // Check if MongoDB is connected
        if (mongoose.connection.readyState !== 1) {
            console.log('MongoDB not connected, using in-memory storage');

            // Use in-memory storage
            const activeWarehouses = inMemoryWarehouses.filter(w =>
                w.isActive && w.status === 'active'
            ).sort((a, b) => a.name.localeCompare(b.name));

            return res.json({
                success: true,
                data: activeWarehouses
            });
        }

        // MongoDB is connected, use database
        const warehouses = await Warehouse.find({
            isActive: true,
            status: 'active'
        })
            .sort({ name: 1 })
            .select('-__v');

        res.json({
            success: true,
            data: warehouses
        });
    } catch (error) {
        console.error('Error fetching active warehouses:', error);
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
    console.log(`🚀 Global API Server running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    mongoose.connection.close(() => {
        console.log('MongoDB connection closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    mongoose.connection.close(() => {
        console.log('MongoDB connection closed');
        process.exit(0);
    });
});
