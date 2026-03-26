// ============================================
// SFA PRO — Seed: données de départ
// Commande: npm run db:seed
// ============================================

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Début du seed...');

  // ── Zones ──────────────────────────────────
  const zones = await Promise.all([
    prisma.zone.upsert({ where: { nom: 'Casablanca-Est' },   update: {}, create: { nom: 'Casablanca-Est',   ville: 'Casablanca' } }),
    prisma.zone.upsert({ where: { nom: 'Casablanca-Ouest' }, update: {}, create: { nom: 'Casablanca-Ouest', ville: 'Casablanca' } }),
    prisma.zone.upsert({ where: { nom: 'Rabat-Salé' },       update: {}, create: { nom: 'Rabat-Salé',       ville: 'Rabat' } }),
    prisma.zone.upsert({ where: { nom: 'Marrakech' },        update: {}, create: { nom: 'Marrakech',        ville: 'Marrakech' } }),
    prisma.zone.upsert({ where: { nom: 'Fès-Meknès' },      update: {}, create: { nom: 'Fès-Meknès',      ville: 'Fès' } }),
  ]);
  console.log('✅ Zones créées');

  // ── Utilisateurs ────────────────────────────
  const hashedPass = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@sfa.ma' },
    update: {},
    create: {
      matricule: 'ADM-001',
      email: 'admin@sfa.ma',
      password: hashedPass,
      nom: 'Idrissi', prenom: 'Karim',
      role: 'ADMIN',
      telephone: '0600000001',
    }
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@sfa.ma' },
    update: {},
    create: {
      matricule: 'MGR-001',
      email: 'manager@sfa.ma',
      password: hashedPass,
      nom: 'Mansouri', prenom: 'Sara',
      role: 'MANAGER',
      telephone: '0600000002',
      zoneId: zones[0].id,
    }
  });

  const commercial1 = await prisma.user.upsert({
    where: { email: 'ahmed.benali@sfa.ma' },
    update: {},
    create: {
      matricule: 'V-0042',
      email: 'ahmed.benali@sfa.ma',
      password: hashedPass,
      nom: 'Benali', prenom: 'Ahmed',
      role: 'COMMERCIAL',
      telephone: '0612345678',
      zoneId: zones[0].id,
      managerId: manager.id,
    }
  });

  const commercial2 = await prisma.user.upsert({
    where: { email: 'youssef.zouaki@sfa.ma' },
    update: {},
    create: {
      matricule: 'V-0043',
      email: 'youssef.zouaki@sfa.ma',
      password: hashedPass,
      nom: 'Zouaki', prenom: 'Youssef',
      role: 'COMMERCIAL',
      telephone: '0623456789',
      zoneId: zones[2].id,
      managerId: manager.id,
    }
  });
  console.log('✅ Utilisateurs créés');

  // ── Clients ─────────────────────────────────
  const clients = await Promise.all([
    prisma.client.upsert({ where: { id: 1 }, update: {}, create: { nom: 'Grande Surface Hay Hassani', type: 'GMS',       ville: 'Casablanca', adresse: 'Bd Hay Hassani', contact: 'Berrada Aïcha',  telephone: '0522234567', frequenceVisite: 'HEBDO',    caObjectif: 50000, zoneId: zones[0].id } }),
    prisma.client.upsert({ where: { id: 2 }, update: {}, create: { nom: 'Superette Atlas Maarif',     type: 'SUPERETTE', ville: 'Casablanca', adresse: 'Rue Maarif',     contact: 'Filali Mohamed', telephone: '0522345678', frequenceVisite: 'HEBDO',    caObjectif: 15000, zoneId: zones[0].id } }),
    prisma.client.upsert({ where: { id: 3 }, update: {}, create: { nom: 'Marjane Hay Hassani',        type: 'GMS',       ville: 'Casablanca', adresse: 'Centre Marjane', contact: 'Alami Rachid',   telephone: '0522456789', frequenceVisite: 'HEBDO',    caObjectif: 40000, zoneId: zones[0].id } }),
    prisma.client.upsert({ where: { id: 4 }, update: {}, create: { nom: 'Épicerie Bel Horizon',       type: 'EPICERIE',  ville: 'Casablanca', adresse: 'Hay El Farah',   contact: 'Saadi Karim',    telephone: '0661567890', frequenceVisite: 'BI_HEBDO', caObjectif: 5000,  zoneId: zones[0].id } }),
    prisma.client.upsert({ where: { id: 5 }, update: {}, create: { nom: 'Carrefour Maarif',           type: 'GMS',       ville: 'Casablanca', adresse: 'Bd Zerktouni',   contact: 'Benali Fatima',  telephone: '0522678901', frequenceVisite: 'HEBDO',    caObjectif: 55000, zoneId: zones[1].id } }),
  ]);
  console.log('✅ Clients créés');

  // ── Produits ────────────────────────────────
  const produits = await Promise.all([
    prisma.produit.upsert({ where: { code: 'LC001' }, update: {}, create: { code: 'LC001', nom: 'Lait Central 1L',      categorie: 'Lait',    unite: 'Carton (12)', prixHT: 65,   stockActuel: 1250, stockSeuil: 200 } }),
    prisma.produit.upsert({ where: { code: 'YD002' }, update: {}, create: { code: 'YD002', nom: 'Yaourt Danone 125g',   categorie: 'Yaourt',  unite: 'Plateau (12)', prixHT: 45,  stockActuel: 890,  stockSeuil: 150 } }),
    prisma.produit.upsert({ where: { code: 'FK003' }, update: {}, create: { code: 'FK003', nom: 'Fromage Kiri 8P',      categorie: 'Fromage', unite: 'Boîte',       prixHT: 23.8, stockActuel: 324,  stockSeuil: 100 } }),
    prisma.produit.upsert({ where: { code: 'BP004' }, update: {}, create: { code: 'BP004', nom: 'Beurre Président 250g', categorie: 'Beurre',  unite: 'Unité',       prixHT: 31.7, stockActuel: 186,  stockSeuil: 80  } }),
    prisma.produit.upsert({ where: { code: 'CF005' }, update: {}, create: { code: 'CF005', nom: 'Crème fraîche 200ml',  categorie: 'Crème',   unite: 'Unité',       prixHT: 20.8, stockActuel: 45,   stockSeuil: 60  } }),
    prisma.produit.upsert({ where: { code: 'JF007' }, update: {}, create: { code: 'JF007', nom: 'Jus Randa Orange 1L', categorie: 'Jus',     unite: 'Carton (12)', prixHT: 80,   stockActuel: 22,   stockSeuil: 50  } }),
    prisma.produit.upsert({ where: { code: 'WA008' }, update: {}, create: { code: 'WA008', nom: 'Aïn Saïss 1.5L',      categorie: 'Eau',     unite: 'Pack (6)',    prixHT: 15,   stockActuel: 780,  stockSeuil: 200 } }),
  ]);
  console.log('✅ Produits créés');

  // ── Objectifs ───────────────────────────────
  await prisma.objectif.upsert({
    where: { commercialId_periode: { commercialId: commercial1.id, periode: '2025-01' } },
    update: {},
    create: { commercialId: commercial1.id, periode: '2025-01', caObjectif: 100000, nbVisitesObj: 80, dnObjectif: 85, nvxClientsObj: 5 }
  });
  await prisma.objectif.upsert({
    where: { commercialId_periode: { commercialId: commercial2.id, periode: '2025-01' } },
    update: {},
    create: { commercialId: commercial2.id, periode: '2025-01', caObjectif: 90000, nbVisitesObj: 70, dnObjectif: 80, nvxClientsObj: 4 }
  });
  console.log('✅ Objectifs créés');

  console.log('\n🎉 Seed terminé! Comptes créés:');
  console.log('   Admin:    admin@sfa.ma / password123');
  console.log('   Manager:  manager@sfa.ma / password123');
  console.log('   Commercial: ahmed.benali@sfa.ma / password123');
}

main()
  .catch(e => { console.error('❌ Erreur seed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
