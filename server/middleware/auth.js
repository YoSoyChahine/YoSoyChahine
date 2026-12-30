const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const token = header.slice(7).trim();
  if (!token || token.length > 2048) {
    return res.status(401).json({ error: 'Token inválido' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    if (!payload.id || !payload.username) {
      return res.status(401).json({ error: 'Token inválido' });
    }
    req.admin = { id: payload.id, username: payload.username };
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

module.exports = authMiddleware;
