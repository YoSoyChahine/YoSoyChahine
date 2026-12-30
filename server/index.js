require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const profileRoutes = require('./routes/profile');

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Trust proxy (Render / reverse proxies)
app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "default-src": ["'self'"],
        "script-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        "font-src": ["'self'", "https://fonts.gstatic.com"],
        "img-src": ["'self'", "data:", "https:", "blob:"],
        "connect-src": ["'self'"],
        "frame-ancestors": ["'none'"],
        "base-uri": ["'self'"],
        "form-action": ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// CORS
const corsOrigin = process.env.CORS_ORIGIN || (isProd ? false : '*');
app.use(
  cors({
    origin:
      !corsOrigin || corsOrigin === '*'
        ? isProd
          ? false
          : true
        : corsOrigin.split(',').map((s) => s.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '512kb' }));
app.use(morgan(isProd ? 'combined' : 'dev'));

// Hide tech fingerprint
app.disable('x-powered-by');

// Rate limits
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

const strictLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth', strictLimiter);
app.use('/api/projects', (req, res, next) => {
  if (['POST', 'PUT', 'DELETE'].includes(req.method)) return strictLimiter(req, res, next);
  next();
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/profile', profileRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// Static
const publicDir = path.join(__dirname, '..', 'public');
app.use(
  express.static(publicDir, {
    maxAge: isProd ? '1h' : 0,
    etag: true,
  })
);

app.get('/admin*', (_req, res) => {
  res.sendFile(path.join(publicDir, 'admin', 'index.html'));
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno' });
});

async function ensureAdmin() {
  const Admin = require('./models/Admin');
  const username = String(process.env.ADMIN_USERNAME || 'admin').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD != null ? String(process.env.ADMIN_PASSWORD) : '';

  if (!password || password.length < 8) {
    console.warn('ADMIN_PASSWORD missing or short — admin user not auto-created');
    return;
  }

  const existing = await Admin.findOne({ username });
  const passwordHash = await Admin.hashPassword(password);

  if (existing) {
    if (String(process.env.FORCE_ADMIN_RESET || '') === '1') {
      existing.passwordHash = passwordHash;
      await existing.save();
      console.log('Admin password reset:', username);
    } else {
      console.log('Admin ready:', username);
    }
    return;
  }

  await Admin.create({ username, passwordHash });
  console.log('Admin created:', username);
}

async function start() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Falta MONGODB_URI');
    process.exit(1);
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET debe tener al menos 32 caracteres');
    process.exit(1);
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('MongoDB conectado');

  await ensureAdmin();

  app.listen(PORT, () => {
    console.log(`Servidor en puerto ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Error al iniciar:', err);
  process.exit(1);
});
