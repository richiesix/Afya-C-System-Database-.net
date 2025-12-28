# Global Data API

A Node.js + Express + MongoDB API for global data synchronization in the Pharmacy POS system.

## Features

- **Global Data Storage**: Store and retrieve key-value pairs globally
- **Real-time Synchronization**: Multiple users see updated data dynamically
- **MongoDB Integration**: Persistent storage with versioning and metadata
- **Rate Limiting**: Built-in protection against abuse
- **CORS Support**: Configured for frontend integration
- **Error Handling**: Comprehensive error handling and logging
- **Health Monitoring**: Health check endpoints for monitoring

## API Endpoints

### Health Check
- `GET /health` - Check API health and status

### Global Data Operations
- `GET /global/:key` - Fetch data by key
- `GET /global` - Fetch all data (with pagination)
- `POST /global` - Create or update data
- `PUT /global/:key` - Update specific data
- `DELETE /global/:key` - Delete data

## Installation

1. **Install Dependencies**
   ```bash
   cd global-api
   npm install
   ```

2. **Setup MongoDB**
   - Install MongoDB locally or use MongoDB Atlas
   - Default connection: `mongodb://localhost:27017/pharmacy-global-data`

3. **Environment Configuration**
   ```bash
   # Copy the example config
   cp config.js.example config.js
   
   # Edit config.js with your settings
   ```

4. **Start the Server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## API Usage Examples

### Create/Update Data
```javascript
// POST /global
{
  "key": "products",
  "value": [
    { "id": 1, "name": "Paracetamol", "price": 1.00 },
    { "id": 2, "name": "Amoxicillin", "price": 2.50 }
  ],
  "modifiedBy": "user123"
}
```

### Fetch Data
```javascript
// GET /global/products
{
  "success": true,
  "data": {
    "key": "products",
    "value": [...],
    "metadata": {
      "lastModified": "2025-08-31T15:30:00.000Z",
      "modifiedBy": "user123",
      "version": 1
    },
    "createdAt": "2025-08-31T15:30:00.000Z",
    "updatedAt": "2025-08-31T15:30:00.000Z"
  }
}
```

## Frontend Integration

The frontend uses React Context and custom hooks to interact with this API:

```typescript
import { useGlobalDataKey } from './hooks/useGlobalDataKey';

function MyComponent() {
  const { data, setData, isLoading, error } = useGlobalDataKey('products');
  
  const handleUpdate = async () => {
    await setData([...data, newProduct]);
  };
  
  return (
    <div>
      {isLoading && <div>Loading...</div>}
      {error && <div>Error: {error}</div>}
      {/* Your component content */}
    </div>
  );
}
```

## Data Migration

The system automatically migrates data from localStorage to the global API on first run:

1. **Automatic Migration**: Data is migrated from localStorage keys to global storage
2. **Backward Compatibility**: Old localStorage data is preserved during migration
3. **One-time Process**: Migration only happens once per user

## Security Features

- **Rate Limiting**: 1000 requests per 15 minutes per IP
- **CORS Protection**: Configured for specific origins
- **Input Validation**: All inputs are validated and sanitized
- **Error Handling**: Sensitive information is not exposed in errors

## Monitoring

- **Health Endpoint**: `GET /health` for uptime monitoring
- **Logging**: Comprehensive logging for debugging
- **Memory Usage**: Memory usage tracking in health endpoint

## Development

```bash
# Install dependencies
npm install

# Start in development mode
npm run dev

# The server will start on http://localhost:5002
```

## Production Deployment

1. Set environment variables
2. Configure MongoDB connection
3. Set up reverse proxy (nginx)
4. Enable SSL/TLS
5. Configure monitoring and logging

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   - Check if MongoDB is running
   - Verify connection string in config
   - Check network connectivity

2. **CORS Errors**
   - Verify frontend URL is in CORS configuration
   - Check if API is running on correct port

3. **Rate Limiting**
   - Check rate limit configuration
   - Monitor request frequency

### Logs

Check console output for detailed error messages and debugging information.

## License

MIT License - see LICENSE file for details.
