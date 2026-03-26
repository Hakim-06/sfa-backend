// ============================================
// SFA PRO — Contrôleur Clients
// ============================================

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ── GET /api/clients ─────────────────────────
const getClients = async (req, res) => {
  try {
    const { search, type, zoneId, actif } = req.query;
    const user = req.user;

    const where = {};

    // Commercial voit seulement sa zone
    if (user.role === 'COMMERCIAL') {
      const userFull = await prisma.user.findUnique({ where: { id: user.id } });
      if (userFull.zoneId) where.zoneId = userFull.zoneId;
    }

    // Manager voit les zones de son équipe
    if (user.role === 'MANAGER' && zoneId) {
      where.zoneId = parseInt(zoneId);
    }

    if (search) {
      where.OR = [
        { nom: { contains: search, mode: 'insensitive' } },
        { contact: { contains: search, mode: 'insensitive' } },
        { ville: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (type) where.type = type;
    if (actif !== undefined) where.actif = actif === 'true';

    const clients = await prisma.client.findMany({
      where,
      include: {
        zone: { select: { nom: true } },
        _count: { select: { visites: true, commandes: true } }
      },
      orderBy: { nom: 'asc' }
    });

    return res.json({ data: clients, total: clients.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── GET /api/clients/:id ─────────────────────
const getClient = async (req, res) => {
  try {
    const client = await prisma.client.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        zone: true,
        visites: {
          orderBy: { dateVisite: 'desc' },
          take: 10,
          include: { commercial: { select: { nom: true, prenom: true } } }
        },
        commandes: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { lignes: { include: { produit: true } } }
        }
      }
    });

    if (!client) return res.status(404).json({ error: 'Client non trouvé' });

    return res.json(client);
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── POST /api/clients ────────────────────────
const createClient = async (req, res) => {
  try {
    const { nom, type, adresse, ville, telephone, contact, email, latitude, longitude, frequenceVisite, caObjectif, zoneId } = req.body;

    if (!nom || !type || !ville) {
      return res.status(400).json({ error: 'Nom, type et ville sont obligatoires' });
    }

    const client = await prisma.client.create({
      data: { nom, type, adresse, ville, telephone, contact, email, latitude, longitude, frequenceVisite, caObjectif: caObjectif ? parseFloat(caObjectif) : null, zoneId: zoneId ? parseInt(zoneId) : null }
    });

    return res.status(201).json({ message: 'Client créé', data: client });
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── PUT /api/clients/:id ─────────────────────
const updateClient = async (req, res) => {
  try {
    const { nom, type, adresse, ville, telephone, contact, email, frequenceVisite, caObjectif, actif, zoneId } = req.body;

    const client = await prisma.client.update({
      where: { id: parseInt(req.params.id) },
      data: { nom, type, adresse, ville, telephone, contact, email, frequenceVisite, caObjectif: caObjectif ? parseFloat(caObjectif) : undefined, actif, zoneId: zoneId ? parseInt(zoneId) : undefined }
    });

    return res.json({ message: 'Client mis à jour', data: client });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Client non trouvé' });
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── DELETE /api/clients/:id ─────────────────
const deleteClient = async (req, res) => {
  try {
    await prisma.client.update({
      where: { id: parseInt(req.params.id) },
      data: { actif: false }
    });
    return res.json({ message: 'Client désactivé' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Client non trouvé' });
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

module.exports = { getClients, getClient, createClient, updateClient, deleteClient };
