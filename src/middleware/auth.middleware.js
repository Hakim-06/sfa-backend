// ============================================
// SFA PRO — Middleware Authentification JWT
// ============================================

const jwt = require('jsonwebtoken');

// ── Vérifier le token JWT ───────────────────
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token manquant — veuillez vous connecter' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email, role, nom, prenom }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expirée — reconnectez-vous' });
    }
    return res.status(401).json({ error: 'Token invalide' });
  }
};

// ── Vérifier les rôles ──────────────────────
// Usage: authorize('ADMIN') ou authorize('ADMIN', 'MANAGER')
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Accès refusé — rôle requis: ${roles.join(' ou ')}`
      });
    }
    next();
  };
};

module.exports = { authenticate, authorize };
