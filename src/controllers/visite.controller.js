// ============================================
// SFA PRO — Contrôleur Visites
// ============================================

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ── GET /api/visites ─────────────────────────
const getVisites = async (req, res) => {
  try {
    const { date, statut, commercialId } = req.query;
    const user = req.user;
    const where = {};

    // Commercial voit uniquement ses visites
    if (user.role === 'COMMERCIAL') {
      where.commercialId = user.id;
    } else if (commercialId) {
      where.commercialId = parseInt(commercialId);
    }

    if (statut) where.statut = statut;

    if (date) {
      const d = new Date(date);
      const debut = new Date(d.setHours(0, 0, 0, 0));
      const fin   = new Date(d.setHours(23, 59, 59, 999));
      where.dateVisite = { gte: debut, lte: fin };
    }

    const visites = await prisma.visite.findMany({
      where,
      include: {
        client:     { select: { id: true, nom: true, type: true, ville: true, adresse: true } },
        commercial: { select: { id: true, nom: true, prenom: true } },
        commande:   { select: { id: true, numero: true } }
      },
      orderBy: { dateVisite: 'desc' }
    });

    return res.json({ data: visites, total: visites.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── GET /api/visites/:id ─────────────────────
const getVisite = async (req, res) => {
  try {
    const visite = await prisma.visite.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        client: true,
        commercial: { select: { id: true, nom: true, prenom: true } },
        commande: { include: { lignes: { include: { produit: true } } } }
      }
    });

    if (!visite) return res.status(404).json({ error: 'Visite non trouvée' });
    return res.json(visite);
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── POST /api/visites ────────────────────────
const createVisite = async (req, res) => {
  try {
    const { clientId, dateVisite, typeVisite } = req.body;

    if (!clientId) return res.status(400).json({ error: 'clientId requis' });

    const visite = await prisma.visite.create({
      data: {
        clientId:    parseInt(clientId),
        commercialId: req.user.id,
        dateVisite:  dateVisite ? new Date(dateVisite) : new Date(),
        typeVisite:  typeVisite || 'VENTE',
        statut:      'PLANIFIEE',
      },
      include: { client: true }
    });

    return res.status(201).json({ message: 'Visite créée', data: visite });
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── POST /api/visites/:id/checkin ────────────
const checkIn = async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    const visiteId = parseInt(req.params.id);

    const visite = await prisma.visite.findUnique({ where: { id: visiteId } });

    if (!visite) return res.status(404).json({ error: 'Visite non trouvée' });
    if (visite.commercialId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
    if (visite.checkIn) return res.status(400).json({ error: 'Check-in déjà effectué' });

    const updated = await prisma.visite.update({
      where: { id: visiteId },
      data: {
        checkIn: new Date(),
        statut: 'EN_COURS',
        latitudeCheckIn:  latitude  ? parseFloat(latitude)  : null,
        longitudeCheckIn: longitude ? parseFloat(longitude) : null,
      }
    });

    return res.json({ message: '✅ Check-in enregistré', data: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── POST /api/visites/:id/checkout ───────────
const checkOut = async (req, res) => {
  try {
    const { notes, resultat, typeVisite } = req.body;
    const visiteId = parseInt(req.params.id);

    const visite = await prisma.visite.findUnique({ where: { id: visiteId } });

    if (!visite) return res.status(404).json({ error: 'Visite non trouvée' });
    if (visite.commercialId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
    if (!visite.checkIn) return res.status(400).json({ error: 'Check-in requis avant check-out' });
    if (visite.checkOut) return res.status(400).json({ error: 'Check-out déjà effectué' });

    const checkOutTime = new Date();
    const dureeMs = checkOutTime - new Date(visite.checkIn);
    const dureeMinutes = Math.round(dureeMs / 60000);

    const updated = await prisma.visite.update({
      where: { id: visiteId },
      data: {
        checkOut: checkOutTime,
        dureeMinutes,
        statut: 'TERMINEE',
        notes:     notes    || visite.notes,
        resultat:  resultat || visite.resultat,
        typeVisite: typeVisite || visite.typeVisite,
      }
    });

    return res.json({ message: '✅ Check-out enregistré', data: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

module.exports = { getVisites, getVisite, createVisite, checkIn, checkOut };
