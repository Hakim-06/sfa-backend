// ── commande.routes.js ──────────────────────
const express = require('express');
const commandeRouter = express.Router();
const { getCommandes, getCommande, createCommande, updateStatut } = require('../controllers/commande.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

commandeRouter.use(authenticate);
commandeRouter.get('/',                 getCommandes);
commandeRouter.get('/:id',             getCommande);
commandeRouter.post('/',               createCommande);
commandeRouter.patch('/:id/statut',    authorize('ADMIN','MANAGER'), updateStatut);

module.exports.commandeRoutes = commandeRouter;

// ── produit.routes.js ───────────────────────
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const produitRouter = express.Router();
produitRouter.use(authenticate);

produitRouter.get('/', async (req, res) => {
  try {
    const { search, categorie, actif } = req.query;
    const where = {};
    if (search) where.OR = [{ nom: { contains: search, mode: 'insensitive' } }, { code: { contains: search, mode: 'insensitive' } }];
    if (categorie) where.categorie = categorie;
    if (actif !== undefined) where.actif = actif === 'true';
    const produits = await prisma.produit.findMany({ where, orderBy: { nom: 'asc' } });
    res.json({ data: produits, total: produits.length });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

produitRouter.get('/:id', async (req, res) => {
  try {
    const p = await prisma.produit.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!p) return res.status(404).json({ error: 'Produit non trouvé' });
    res.json(p);
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

produitRouter.post('/', authorize('ADMIN', 'MANAGER'), async (req, res) => {
  try {
    const { code, nom, description, categorie, unite, prixHT, tauxTVA, stockSeuil } = req.body;
    if (!code || !nom || !prixHT) return res.status(400).json({ error: 'code, nom et prixHT requis' });
    const p = await prisma.produit.create({ data: { code, nom, description, categorie: categorie||'Général', unite: unite||'Unité', prixHT: parseFloat(prixHT), tauxTVA: tauxTVA ? parseFloat(tauxTVA) : 20, stockSeuil: stockSeuil ? parseInt(stockSeuil) : 0 } });
    res.status(201).json({ message: 'Produit créé', data: p });
  } catch (e) {
    if (e.code === 'P2002') return res.status(400).json({ error: 'Code produit déjà utilisé' });
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

produitRouter.put('/:id', authorize('ADMIN', 'MANAGER'), async (req, res) => {
  try {
    const { nom, description, categorie, unite, prixHT, tauxTVA, stockSeuil, actif } = req.body;
    const p = await prisma.produit.update({ where: { id: parseInt(req.params.id) }, data: { nom, description, categorie, unite, prixHT: prixHT ? parseFloat(prixHT) : undefined, tauxTVA: tauxTVA ? parseFloat(tauxTVA) : undefined, stockSeuil: stockSeuil ? parseInt(stockSeuil) : undefined, actif } });
    res.json({ message: 'Produit mis à jour', data: p });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

module.exports.produitRoutes = produitRouter;

// ── stock.routes.js ─────────────────────────
const stockRouter = express.Router();
stockRouter.use(authenticate, authorize('ADMIN', 'MANAGER'));

stockRouter.get('/', async (req, res) => {
  try {
    const produits = await prisma.produit.findMany({
      where: { actif: true },
      include: { mouvementsStock: { orderBy: { createdAt: 'desc' }, take: 5 } },
      orderBy: { nom: 'asc' }
    });
    const result = produits.map(p => ({
      ...p,
      statutStock: p.stockActuel === 0 ? 'RUPTURE' : p.stockActuel < p.stockSeuil ? 'FAIBLE' : 'OK'
    }));
    res.json({ data: result, total: result.length });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

stockRouter.post('/entree', async (req, res) => {
  try {
    const { produitId, quantite, motif } = req.body;
    if (!produitId || !quantite) return res.status(400).json({ error: 'produitId et quantite requis' });
    await prisma.$transaction([
      prisma.produit.update({ where: { id: parseInt(produitId) }, data: { stockActuel: { increment: parseInt(quantite) } } }),
      prisma.mouvementStock.create({ data: { produitId: parseInt(produitId), type: 'ENTREE', quantite: parseInt(quantite), motif } })
    ]);
    res.json({ message: 'Stock mis à jour' });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

stockRouter.get('/alertes', async (req, res) => {
  try {
    const produits = await prisma.produit.findMany({ where: { actif: true, OR: [{ stockActuel: { lte: prisma.produit.fields.stockSeuil } }] } });
    const alertes = await prisma.$queryRaw`SELECT * FROM produits WHERE actif = true AND stock_actuel <= stock_seuil`;
    res.json({ data: alertes });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

module.exports.stockRoutes = stockRouter;

// ── objectif.routes.js ──────────────────────
const objectifRouter = express.Router();
objectifRouter.use(authenticate);

objectifRouter.get('/', async (req, res) => {
  try {
    const { commercialId, periode } = req.query;
    const where = {};
    if (req.user.role === 'COMMERCIAL') where.commercialId = req.user.id;
    else if (commercialId) where.commercialId = parseInt(commercialId);
    if (periode) where.periode = periode;
    const objectifs = await prisma.objectif.findMany({ where, include: { commercial: { select: { nom: true, prenom: true, zone: true } } }, orderBy: { periode: 'desc' } });
    res.json({ data: objectifs });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

objectifRouter.post('/', authorize('ADMIN', 'MANAGER'), async (req, res) => {
  try {
    const { commercialId, periode, caObjectif, nbVisitesObj, dnObjectif, nvxClientsObj } = req.body;
    if (!commercialId || !periode || !caObjectif || !nbVisitesObj) return res.status(400).json({ error: 'Champs requis: commercialId, periode, caObjectif, nbVisitesObj' });
    const obj = await prisma.objectif.upsert({
      where: { commercialId_periode: { commercialId: parseInt(commercialId), periode } },
      update: { caObjectif: parseFloat(caObjectif), nbVisitesObj: parseInt(nbVisitesObj), dnObjectif: dnObjectif ? parseFloat(dnObjectif) : null, nvxClientsObj: nvxClientsObj ? parseInt(nvxClientsObj) : null },
      create: { commercialId: parseInt(commercialId), periode, caObjectif: parseFloat(caObjectif), nbVisitesObj: parseInt(nbVisitesObj), dnObjectif: dnObjectif ? parseFloat(dnObjectif) : null, nvxClientsObj: nvxClientsObj ? parseInt(nvxClientsObj) : null }
    });
    res.json({ message: 'Objectif enregistré', data: obj });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

module.exports.objectifRoutes = objectifRouter;

// ── user.routes.js ───────────────────────────
const userRouter = express.Router();
userRouter.use(authenticate);

userRouter.get('/', authorize('ADMIN', 'MANAGER'), async (req, res) => {
  try {
    const { role, zoneId, actif } = req.query;
    const where = {};
    if (role) where.role = role;
    if (zoneId) where.zoneId = parseInt(zoneId);
    if (actif !== undefined) where.actif = actif === 'true';
    const users = await prisma.user.findMany({
      where,
      select: { id: true, matricule: true, email: true, nom: true, prenom: true, telephone: true, role: true, actif: true, zone: true, manager: { select: { nom: true, prenom: true } }, createdAt: true },
      orderBy: { nom: 'asc' }
    });
    res.json({ data: users, total: users.length });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

userRouter.post('/', authorize('ADMIN'), async (req, res) => {
  const bcrypt = require('bcryptjs');
  try {
    const { matricule, email, password, nom, prenom, telephone, role, zoneId, managerId } = req.body;
    if (!matricule || !email || !password || !nom || !prenom) return res.status(400).json({ error: 'Champs requis: matricule, email, password, nom, prenom' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { matricule, email: email.toLowerCase(), password: hashed, nom, prenom, telephone, role: role || 'COMMERCIAL', zoneId: zoneId ? parseInt(zoneId) : null, managerId: managerId ? parseInt(managerId) : null },
      select: { id: true, matricule: true, email: true, nom: true, prenom: true, role: true }
    });
    res.status(201).json({ message: 'Utilisateur créé', data: user });
  } catch (e) {
    if (e.code === 'P2002') return res.status(400).json({ error: 'Email ou matricule déjà utilisé' });
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

userRouter.patch('/:id/actif', authorize('ADMIN'), async (req, res) => {
  try {
    const { actif } = req.body;
    const user = await prisma.user.update({ where: { id: parseInt(req.params.id) }, data: { actif }, select: { id: true, nom: true, actif: true } });
    res.json({ message: 'Statut mis à jour', data: user });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur' }); }
});

module.exports.userRoutes = userRouter;

// ── dashboard.routes.js ──────────────────────
const dashboardRouter = express.Router();
const { getStats, getCaMensuel, getTopVendeurs, getActivites } = require('../controllers/dashboard.controller');

dashboardRouter.use(authenticate);
dashboardRouter.get('/stats',        getStats);
dashboardRouter.get('/ca-mensuel',   getCaMensuel);
dashboardRouter.get('/top-vendeurs', authorize('ADMIN', 'MANAGER'), getTopVendeurs);
dashboardRouter.get('/activites',    getActivites);

module.exports.dashboardRoutes = dashboardRouter;
