// ============================================
// SFA PRO — Contrôleur Commandes
// ============================================

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Générer numéro commande unique
async function genererNumero() {
  const count = await prisma.commande.count();
  const num = String(count + 1).padStart(4, '0');
  return `CMD-${num}`;
}

// Calculer totaux
function calculerTotaux(lignes) {
  let totalHT = 0, totalTTC = 0;
  for (const l of lignes) {
    const ht  = l.quantite * l.prixUnitaireHT;
    const ttc = ht * (1 + l.tauxTVA / 100);
    totalHT  += ht;
    totalTTC += ttc;
  }
  return {
    totalHT:  Math.round(totalHT  * 100) / 100,
    totalTTC: Math.round(totalTTC * 100) / 100,
  };
}

// ── GET /api/commandes ───────────────────────
const getCommandes = async (req, res) => {
  try {
    const { statut, clientId, commercialId, mois } = req.query;
    const user = req.user;
    const where = {};

    if (user.role === 'COMMERCIAL') where.commercialId = user.id;
    else if (commercialId) where.commercialId = parseInt(commercialId);

    if (statut) where.statut = statut;
    if (clientId) where.clientId = parseInt(clientId);

    if (mois) {
      const [year, month] = mois.split('-').map(Number);
      where.createdAt = {
        gte: new Date(year, month - 1, 1),
        lt:  new Date(year, month, 1),
      };
    }

    const commandes = await prisma.commande.findMany({
      where,
      include: {
        client:     { select: { id: true, nom: true, ville: true } },
        commercial: { select: { id: true, nom: true, prenom: true } },
        lignes:     { include: { produit: { select: { nom: true, code: true } } } }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Ajouter totaux
    const commandesAvecTotaux = commandes.map(c => ({
      ...c,
      ...calculerTotaux(c.lignes)
    }));

    return res.json({ data: commandesAvecTotaux, total: commandes.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── GET /api/commandes/:id ───────────────────
const getCommande = async (req, res) => {
  try {
    const commande = await prisma.commande.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        client: true,
        commercial: { select: { nom: true, prenom: true, email: true } },
        visite: true,
        lignes: { include: { produit: true } }
      }
    });

    if (!commande) return res.status(404).json({ error: 'Commande non trouvée' });

    return res.json({ ...commande, ...calculerTotaux(commande.lignes) });
  } catch (err) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── POST /api/commandes ──────────────────────
const createCommande = async (req, res) => {
  try {
    const { clientId, visiteId, lignes, dateLivSouhaitee, notes } = req.body;

    if (!clientId || !lignes || !lignes.length) {
      return res.status(400).json({ error: 'clientId et lignes sont obligatoires' });
    }

    // Vérifier que les produits existent
    for (const ligne of lignes) {
      const produit = await prisma.produit.findUnique({ where: { id: parseInt(ligne.produitId) } });
      if (!produit) return res.status(400).json({ error: `Produit ${ligne.produitId} non trouvé` });
      if (!produit.actif) return res.status(400).json({ error: `Produit ${produit.nom} inactif` });
    }

    const numero = await genererNumero();

    const commande = await prisma.commande.create({
      data: {
        numero,
        clientId:    parseInt(clientId),
        commercialId: req.user.id,
        visiteId:    visiteId ? parseInt(visiteId) : null,
        dateLivSouhaitee: dateLivSouhaitee ? new Date(dateLivSouhaitee) : null,
        notes,
        statut: 'EN_ATTENTE',
        lignes: {
          create: lignes.map(l => ({
            produitId:       parseInt(l.produitId),
            quantite:        parseInt(l.quantite),
            prixUnitaireHT:  parseFloat(l.prixUnitaireHT),
            tauxTVA:         parseFloat(l.tauxTVA || 20),
          }))
        }
      },
      include: {
        lignes: { include: { produit: true } },
        client: true,
      }
    });

    return res.status(201).json({
      message: `Commande ${numero} créée`,
      data: { ...commande, ...calculerTotaux(commande.lignes) }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ── PATCH /api/commandes/:id/statut ─────────
const updateStatut = async (req, res) => {
  try {
    const { statut } = req.body;
    const validStatuts = ['EN_ATTENTE', 'VALIDEE', 'EN_LIVRAISON', 'LIVREE', 'ANNULEE'];

    if (!validStatuts.includes(statut)) {
      return res.status(400).json({ error: `Statut invalide. Valeurs: ${validStatuts.join(', ')}` });
    }

    const commande = await prisma.commande.update({
      where: { id: parseInt(req.params.id) },
      data: { statut }
    });

    return res.json({ message: 'Statut mis à jour', data: commande });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Commande non trouvée' });
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

module.exports = { getCommandes, getCommande, createCommande, updateStatut };
