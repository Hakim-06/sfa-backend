// ============================================
// SFA PRO — Contrôleur Dashboard & KPIs
// ============================================

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ── GET /api/dashboard/stats ─────────────────
// KPIs principaux du dashboard
const getStats = async (req, res) => {
  try {
    const user = req.user;
    const now = new Date();
    const debutMois = new Date(now.getFullYear(), now.getMonth(), 1);
    const finMois   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const today     = new Date(now.setHours(0, 0, 0, 0));
    const todayEnd  = new Date(now.setHours(23, 59, 59, 999));

    const where = user.role === 'COMMERCIAL' ? { commercialId: user.id } : {};

    // Visites aujourd'hui
    const visitesToday = await prisma.visite.count({
      where: { ...where, dateVisite: { gte: today, lte: todayEnd } }
    });

    const visitesDoneToday = await prisma.visite.count({
      where: { ...where, dateVisite: { gte: today, lte: todayEnd }, statut: 'TERMINEE' }
    });

    // Commandes ce mois
    const commandesMois = await prisma.commande.findMany({
      where: { ...where, createdAt: { gte: debutMois, lte: finMois }, statut: { not: 'ANNULEE' } },
      include: { lignes: true }
    });

    // Calculer CA mois
    let caMois = 0;
    for (const cmd of commandesMois) {
      for (const l of cmd.lignes) {
        caMois += l.quantite * l.prixUnitaireHT * (1 + l.tauxTVA / 100);
      }
    }

    // Clients actifs
    const clientsActifs = await prisma.client.count({
      where: { actif: true, ...(user.role === 'COMMERCIAL' ? {} : {}) }
    });

    // Objectif du mois pour commercial
    let objectifMois = null;
    if (user.role === 'COMMERCIAL') {
      const periode = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      objectifMois = await prisma.objectif.findUnique({
        where: { commercialId_periode: { commercialId: user.id, periode } }
      });
    }

    return res.json({
      visitesToday,
      visitesDoneToday,
      nbCommandesMois: commandesMois.length,
      caMois: Math.round(caMois),
      clientsActifs,
      objectifMois,
      tauxRealisationCA: objectifMois
        ? Math.round((caMois / objectifMois.caObjectif) * 100)
        : null,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── GET /api/dashboard/ca-mensuel ────────────
// CA des 6 derniers mois
const getCaMensuel = async (req, res) => {
  try {
    const user = req.user;
    const where = user.role === 'COMMERCIAL' ? { commercialId: user.id } : {};
    const results = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const debut = new Date(d.getFullYear(), d.getMonth(), 1);
      const fin   = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);

      const commandes = await prisma.commande.findMany({
        where: { ...where, createdAt: { gte: debut, lte: fin }, statut: { not: 'ANNULEE' } },
        include: { lignes: true }
      });

      let ca = 0;
      for (const cmd of commandes) {
        for (const l of cmd.lignes) {
          ca += l.quantite * l.prixUnitaireHT * (1 + l.tauxTVA / 100);
        }
      }

      results.push({
        mois: debut.toLocaleDateString('fr-MA', { month: 'short', year: '2-digit' }),
        ca: Math.round(ca),
        nbCommandes: commandes.length,
      });
    }

    return res.json(results);
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── GET /api/dashboard/top-vendeurs ──────────
const getTopVendeurs = async (req, res) => {
  try {
    const now = new Date();
    const debutMois = new Date(now.getFullYear(), now.getMonth(), 1);

    const vendeurs = await prisma.user.findMany({
      where: { role: 'COMMERCIAL', actif: true },
      select: {
        id: true, nom: true, prenom: true,
        zone: { select: { nom: true } },
        commandes: {
          where: { createdAt: { gte: debutMois }, statut: { not: 'ANNULEE' } },
          include: { lignes: true }
        },
        visites: {
          where: { dateVisite: { gte: debutMois } },
          select: { statut: true }
        }
      }
    });

    const topVendeurs = vendeurs.map(v => {
      let ca = 0;
      for (const cmd of v.commandes) {
        for (const l of cmd.lignes) {
          ca += l.quantite * l.prixUnitaireHT * (1 + l.tauxTVA / 100);
        }
      }
      const visitesRealisees = v.visites.filter(vi => vi.statut === 'TERMINEE').length;
      return {
        id: v.id,
        nom: v.nom,
        prenom: v.prenom,
        zone: v.zone?.nom,
        ca: Math.round(ca),
        nbCommandes: v.commandes.length,
        visitesRealisees,
      };
    }).sort((a, b) => b.ca - a.ca);

    return res.json(topVendeurs);
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── GET /api/dashboard/activites ─────────────
const getActivites = async (req, res) => {
  try {
    const user = req.user;
    const where = user.role === 'COMMERCIAL' ? { commercialId: user.id } : {};

    const visites = await prisma.visite.findMany({
      where: { ...where, checkIn: { not: null } },
      include: {
        client:     { select: { nom: true } },
        commercial: { select: { nom: true, prenom: true } },
        commande:   { select: { numero: true } }
      },
      orderBy: { checkIn: 'desc' },
      take: 20
    });

    return res.json(visites);
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

module.exports = { getStats, getCaMensuel, getTopVendeurs, getActivites };
