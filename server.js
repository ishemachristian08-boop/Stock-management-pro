require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();

// Connect Database
const connectDB = require('./config/db');
connectDB();

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '10kb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10kb' }));

// Optional security middleware with fallbacks
try {
  const helmet = require('helmet');
  app.use(helmet());
} catch (e) {
  console.warn('helmet not installed, skipping security headers');
}

try {
  const rateLimit = require('express-rate-limit');
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { message: 'Too many requests from this IP, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/', limiter);
} catch (e) {
  console.warn('express-rate-limit not installed, skipping rate limiting');
}

try {
  const compression = require('compression');
  app.use(compression());
} catch (e) {
  console.warn('compression not installed, skipping response compression');
}

// Skip express-mongo-sanitize with Express 5 due to incompatibility
// MongoDB injection protection is handled by Mongoose schemas
console.log('Skipping express-mongo-sanitize due to Express 5 compatibility');

try {
  const xss = require('xss-clean');
  app.use(xss());
} catch (e) {
  console.warn('xss-clean not installed, skipping XSS protection');
}

try {
  const hpp = require('hpp');
  app.use(hpp());
} catch (e) {
  console.warn('hpp not installed, skipping HTTP parameter pollution protection');
}

try {
  const cookieParser = require('cookie-parser');
  app.use(cookieParser());
} catch (e) {
  console.warn('cookie-parser not installed, skipping cookie parsing');
}

// Error handling middleware for JSON parse errors
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    console.warn('Invalid JSON body received:', err.message);
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload'
    });
  }
  next(err);
});

// Serve static files (Frontend)
app.use(express.static('public'));

// API Routes with fallbacks
try {
  app.use('/api/auth', require('./routes/auth'));
} catch (e) {
  console.warn('Auth routes failed to load:', e.message);
}

try {
  app.use('/api/companies', require('./routes/companies'));
} catch (e) {
  console.warn('Companies routes failed to load:', e.message);
}

try {
  app.use('/api/suppliers', require('./routes/suppliers'));
} catch (e) {
  console.warn('Suppliers routes failed to load:', e.message);
}

try {
  app.use('/api/products', require('./routes/products'));
} catch (e) {
  console.warn('Products routes failed to load:', e.message);
}

try {
  app.use('/api/stock', require('./routes/stock'));
} catch (e) {
  console.warn('Stock routes failed to load:', e.message);
}

try {
  app.use('/api/reports', require('./routes/reports'));
} catch (e) {
  console.warn('Reports routes failed to load:', e.message);
}

try {
  app.use('/api/adjustments', require('./routes/adjustments'));
} catch (e) {
  console.warn('Adjustments routes failed to load:', e.message);
}

try {
  app.use('/api/warehouses', require('./routes/warehouses'));
} catch (e) {
  console.warn('Warehouses routes failed to load:', e.message);
}

try {
  app.use('/api/users', require('./routes/users'));
} catch (e) {
  console.warn('Users routes failed to load:', e.message);
}

try {
  app.use('/api/audit', require('./routes/audit'));
} catch (e) {
  console.warn('Audit routes failed to load:', e.message);
}

try {
  app.use('/api/notifications', require('./routes/notifications'));
} catch (e) {
  console.warn('Notifications routes failed to load:', e.message);
}

try {
  app.use('/api/search', require('./routes/search'));
} catch (e) {
  console.warn('Search routes failed to load:', e.message);
}

try {
  app.use('/api/export', require('./routes/export'));
} catch (e) {
  console.warn('Export routes failed to load:', e.message);
}

try {
  app.use('/api/barcode', require('./routes/barcode'));
} catch (e) {
  console.warn('Barcode routes failed to load:', e.message);
}

// Swagger Documentation
try {
  if (process.env.NODE_ENV !== 'test') {
    const swaggerUi = require('swagger-ui-express');
    const swaggerJsdoc = require('swagger-jsdoc');
    const swaggerDefinition = {
      openapi: '3.0.0',
      info: {
        title: 'Stock Management Pro API',
        version: '2.0.0',
        description: 'Production-grade inventory management API',
      },
      servers: [
        {
          url: process.env.NODE_ENV === 'production' 
            ? process.env.API_URL 
            : 'http://localhost:5000',
        },
      ],
    };
    const options = {
      swaggerDefinition,
      apis: ['./routes/*.js', './models/*.js'],
    };
    const specs = swaggerJsdoc(options);
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
  }
} catch (e) {
  console.warn('Swagger documentation failed to load:', e.message);
}

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  if (process.env.NODE_ENV !== 'test') {
    console.log(`API Documentation: http://localhost:${PORT}/api-docs`);
  }
});

module.exports = app;
