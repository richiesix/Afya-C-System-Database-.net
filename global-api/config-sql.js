module.exports = {
    PORT: process.env.PORT || 5002,
    NODE_ENV: process.env.NODE_ENV || 'development',

    // SQL Server Configuration
    SQL_SERVER: process.env.SQL_SERVER || 'localhost',
    SQL_DATABASE: process.env.SQL_DATABASE || 'PharmacyPOS',
    SQL_USER: process.env.SQL_USER || 'sa',
    SQL_PASSWORD: process.env.SQL_PASSWORD || 'YourStrong@Passw0rd',
    SQL_ENCRYPT: process.env.SQL_ENCRYPT === 'true' || false,
    SQL_TRUST_CERT: process.env.SQL_TRUST_CERT === 'true' || true,

    // Security
    JWT_SECRET: process.env.JWT_SECRET || 'your-super-secret-jwt-key-here-change-in-production',
    API_KEY: process.env.API_KEY || 'your-api-key-here',

    // Rate Limiting
    RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
    RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 1000
};
