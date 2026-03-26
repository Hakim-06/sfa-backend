// ============================================
// SFA PRO — Contrôleur Authentification
// ============================================

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ── POST /api/auth/login ─────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email et mot de passe requis' });
    }

    // Chercher l'utilisateur
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { zone: true }
    });

    if (!user) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    if (!user.actif) {
      return res.status(401).json({ error: 'Compte désactivé — contactez l\'admin' });
    }

    // Vérifier le mot de passe
    const passwordOk = await bcrypt.compare(password, user.password);
    if (!passwordOk) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    // Générer le token JWT
    const token = jwt.sign(
      {
        id:     user.id,
        email:  user.email,
        role:   user.role,
        nom:    user.nom,
        prenom: user.prenom,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // Réponse sans le mot de passe
    const { password: _pw, ...userSafe } = user;

    return res.json({
      message: 'Connexion réussie',
      token,
      user: userSafe,
    });

  } catch (err) {
    console.error('Erreur login:', err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── GET /api/auth/me ─────────────────────────
const me = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, matricule: true, email: true,
        nom: true, prenom: true, telephone: true,
        role: true, actif: true, createdAt: true,
        zone: true,
        manager: { select: { id: true, nom: true, prenom: true } },
      }
    });

    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    return res.json(user);
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── POST /api/auth/change-password ──────────
const changePassword = async (req, res) => {
  try {
    const { ancienPassword, nouveauPassword } = req.body;

    if (!ancienPassword || !nouveauPassword) {
      return res.status(400).json({ error: 'Ancien et nouveau mot de passe requis' });
    }

    if (nouveauPassword.length < 6) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    const ok = await bcrypt.compare(ancienPassword, user.password);
    if (!ok) {
      return res.status(400).json({ error: 'Ancien mot de passe incorrect' });
    }

    const hashed = await bcrypt.hash(nouveauPassword, 10);
    await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } });

    return res.json({ message: 'Mot de passe modifié avec succès' });
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

module.exports = { login, me, changePassword };
