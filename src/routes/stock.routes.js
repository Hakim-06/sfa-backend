const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const prisma = new PrismaClient();
router.use(authenticate, authorize('ADMIN','MANAGER'));
router.get('/', async (req,res) => {
  try {
    const produits = await prisma.produit.findMany({ where:{actif:true}, orderBy:{nom:'asc'} });
    const result = produits.map(p => ({...p, statutStock: p.stockActuel===0?'RUPTURE':p.stockActuel<p.stockSeuil?'FAIBLE':'OK'}));
    res.json({ data:result, total:result.length });
  } catch(e) { res.status(500).json({error:'Erreur serveur'}); }
});
router.post('/entree', async (req,res) => {
  try {
    const {produitId,quantite,motif} = req.body;
    if (!produitId||!quantite) return res.status(400).json({error:'produitId et quantite requis'});
    await prisma.$transaction([
      prisma.produit.update({where:{id:parseInt(produitId)},data:{stockActuel:{increment:parseInt(quantite)}}}),
      prisma.mouvementStock.create({data:{produitId:parseInt(produitId),type:'ENTREE',quantite:parseInt(quantite),motif}})
    ]);
    res.json({message:'Stock mis à jour'});
  } catch(e) { res.status(500).json({error:'Erreur serveur'}); }
});
module.exports = router;
