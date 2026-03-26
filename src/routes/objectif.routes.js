const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const prisma = new PrismaClient();
router.use(authenticate);
router.get('/', async (req,res) => {
  try {
    const where = {};
    if (req.user.role==='COMMERCIAL') where.commercialId = req.user.id;
    else if (req.query.commercialId) where.commercialId = parseInt(req.query.commercialId);
    if (req.query.periode) where.periode = req.query.periode;
    const objectifs = await prisma.objectif.findMany({ where, include:{commercial:{select:{nom:true,prenom:true}}}, orderBy:{periode:'desc'} });
    res.json({ data:objectifs });
  } catch(e) { res.status(500).json({error:'Erreur serveur'}); }
});
router.post('/', authorize('ADMIN','MANAGER'), async (req,res) => {
  try {
    const {commercialId,periode,caObjectif,nbVisitesObj,dnObjectif,nvxClientsObj} = req.body;
    if (!commercialId||!periode||!caObjectif||!nbVisitesObj) return res.status(400).json({error:'Champs requis manquants'});
    const obj = await prisma.objectif.upsert({
      where:{commercialId_periode:{commercialId:parseInt(commercialId),periode}},
      update:{caObjectif:parseFloat(caObjectif),nbVisitesObj:parseInt(nbVisitesObj),dnObjectif:dnObjectif?parseFloat(dnObjectif):null,nvxClientsObj:nvxClientsObj?parseInt(nvxClientsObj):null},
      create:{commercialId:parseInt(commercialId),periode,caObjectif:parseFloat(caObjectif),nbVisitesObj:parseInt(nbVisitesObj),dnObjectif:dnObjectif?parseFloat(dnObjectif):null,nvxClientsObj:nvxClientsObj?parseInt(nvxClientsObj):null}
    });
    res.json({message:'Objectif enregistré',data:obj});
  } catch(e) { res.status(500).json({error:'Erreur serveur'}); }
});
module.exports = router;
