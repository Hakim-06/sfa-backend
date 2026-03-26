const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const prisma = new PrismaClient();
router.use(authenticate);
router.get('/', async (req,res) => {
  try {
    const where = {};
    if (req.query.search) where.OR = [{nom:{contains:req.query.search,mode:'insensitive'}},{code:{contains:req.query.search,mode:'insensitive'}}];
    if (req.query.categorie) where.categorie = req.query.categorie;
    if (req.query.actif !== undefined) where.actif = req.query.actif==='true';
    const produits = await prisma.produit.findMany({ where, orderBy:{nom:'asc'} });
    res.json({ data:produits, total:produits.length });
  } catch(e) { res.status(500).json({error:'Erreur serveur'}); }
});
router.get('/:id', async (req,res) => {
  try { const p = await prisma.produit.findUnique({where:{id:parseInt(req.params.id)}}); if(!p) return res.status(404).json({error:'Produit non trouvé'}); res.json(p); }
  catch(e) { res.status(500).json({error:'Erreur serveur'}); }
});
router.post('/', authorize('ADMIN','MANAGER'), async (req,res) => {
  try {
    const {code,nom,description,categorie,unite,prixHT,tauxTVA,stockSeuil} = req.body;
    if (!code||!nom||!prixHT) return res.status(400).json({error:'code, nom et prixHT requis'});
    const p = await prisma.produit.create({data:{code,nom,description,categorie:categorie||'Général',unite:unite||'Unité',prixHT:parseFloat(prixHT),tauxTVA:tauxTVA?parseFloat(tauxTVA):20,stockSeuil:stockSeuil?parseInt(stockSeuil):0}});
    res.status(201).json({message:'Produit créé',data:p});
  } catch(e) { if(e.code==='P2002') return res.status(400).json({error:'Code déjà utilisé'}); res.status(500).json({error:'Erreur serveur'}); }
});
router.put('/:id', authorize('ADMIN','MANAGER'), async (req,res) => {
  try { const {nom,prixHT,tauxTVA,stockSeuil,actif} = req.body; const p = await prisma.produit.update({where:{id:parseInt(req.params.id)},data:{nom,prixHT:prixHT?parseFloat(prixHT):undefined,tauxTVA:tauxTVA?parseFloat(tauxTVA):undefined,stockSeuil:stockSeuil?parseInt(stockSeuil):undefined,actif}}); res.json({message:'Produit mis à jour',data:p}); }
  catch(e) { res.status(500).json({error:'Erreur serveur'}); }
});
module.exports = router;
