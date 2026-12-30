const express = require('express');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const Admin = require('../models/Admin');
const auth = require('../middleware/auth');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: { error: 'Demasiados intentos. Espera 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});

function isSafeUsername(u) {
  return typeof u === 'string' && /^[a-zA-Z0-9._-]{3,32}$/.test(u.trim());
}

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
    }
    if (!isSafeUsername(username)) {
      return res.status(400).json({ error: 'Usuario inválido' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const admin = await Admin.findOne({ username: username.toLowerCase().trim() });
    if (!admin) {
      await new Promise((r) => setTimeout(r, 200 + Math.random() * 200));
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const valid = await admin.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const token = jwt.sign(
      { id: admin._id.toString(), username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: '6h', algorithm: 'HS256' }
    );

    res.json({
      token,
      username: admin.username,
      expiresIn: 6 * 60 * 60,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Error interno' });
  }
});

router.get('/me', auth, (req, res) => {
  res.json({ username: req.admin.username });
});

router.post('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Faltan campos' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 10 || newPassword.length > 128) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener entre 10 y 128 caracteres' });
    }
    if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return res.status(400).json({ error: 'La contraseña debe incluir letras y números' });
    }

    const admin = await Admin.findById(req.admin.id);
    if (!admin) return res.status(401).json({ error: 'No autorizado' });

    const valid = await admin.comparePassword(currentPassword);
    if (!valid) return res.status(401).json({ error: 'Contraseña actual incorrecta' });

    admin.passwordHash = await Admin.hashPassword(newPassword);
    await admin.save();
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error interno' });
  }
});

module.exports = router;
