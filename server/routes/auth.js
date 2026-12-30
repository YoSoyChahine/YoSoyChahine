const express = require('express');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const Admin = require('../models/Admin');
const auth = require('../middleware/auth');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Demasiados intentos. Probá más tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const username = String((req.body && req.body.username) || '')
      .toLowerCase()
      .trim();
    const password = req.body && req.body.password;

    if (!username || !password) {
      return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
    }
    if (username.length < 2 || username.length > 64) {
      return res.status(400).json({ error: 'Usuario inválido' });
    }
    if (typeof password !== 'string' || password.length < 1 || password.length > 128) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const admin = await Admin.findOne({ username });
    if (!admin) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const valid = await admin.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error('JWT_SECRET missing');
      return res.status(500).json({ error: 'Error de configuración' });
    }

    const token = jwt.sign(
      { id: String(admin._id), username: admin.username },
      secret,
      { expiresIn: '12h' }
    );

    res.json({ token, username: admin.username });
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
    const currentPassword = req.body && req.body.currentPassword;
    const newPassword = req.body && req.body.newPassword;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Faltan campos' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener entre 8 y 128 caracteres' });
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
