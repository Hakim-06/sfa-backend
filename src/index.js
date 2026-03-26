// ============================================
// SFA PRO — Serveur Principal
// ============================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes      = require('./routes/auth.routes');
const userRoutes      = require('./routes/user.routes');
const clientRoutes    = require('./routes/client.routes');
const visiteRoutes    = require('./routes/visite.routes');
const commandeRoutes  = require('./routes/commande.routes');
const produitRoutes   = require('./routes/produit.routes');
const stockRoutes     = require('./routes/stock.routes');
const objectifRoutes  = require('./routes/objectif.routes');
const dashboardRoutes = require('./routes/dashboard.routes');

const app = express();

// ── Middlewares globaux ──────────────────────
app.use(cors({
  origin: '*', // En production, mettez votre domaine exact
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Logging simple ───────────────────────────
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ── Routes ──────────────────────────────────
app.get('/', (_req, res) => res.json({ message: '🚀 SFA Pro API — Opérationnelle', version: '1.0.0' }));

app.use('/api/auth',      authRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/clients',   clientRoutes);
app.use('/api/visites',   visiteRoutes);
app.use('/api/commandes', commandeRoutes);
app.use('/api/produits',  produitRoutes);
app.use('/api/stock',     stockRoutes);
app.use('/api/objectifs', objectifRoutes);
app.use('/api/dashboard', dashboardRoutes);

// ── 404 ─────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Route non trouvée' }));

// ── Erreurs globales ─────────────────────────
app.use((err, _req, res, _next) => {
  console.error('❌ Erreur:', err);
  res.status(500).json({ error: 'Erreur interne du serveur' });
});

// ── Démarrage ────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n✅ SFA Pro API démarrée sur http://localhost:${PORT}`);
  console.log(`📊 Environnement: ${process.env.NODE_ENV || 'development'}\n`);
});
