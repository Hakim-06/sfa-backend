const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const prisma = new PrismaClient();
router.use(authenticate);
router.get('/', authorize('ADMIN','MANAGER'), async (req, res) => {
  try {
    const users = await prisma.user.findMany({ where: req.query.role ? { role: req.query.role } : {}, select: { id:true, matricule:true, email:true, nom:true, prenom:true, telephone:true, role:true, actif:true, zone:true, createdAt:true }, orderBy: { nom:'asc' } });
    res.json({ data: users, total: users.length });
  } catch(e) { res.status(500).json({ error:'Erreur serveur' }); }
});
router.post('/', authorize('ADMIN'), async (req, res) => {
  try {
    const { matricule, email, password, nom, prenom, telephone, role, zoneId, managerId } = req.body;
    if (!matricule||!email||!password||!nom||!prenom) return res.status(400).json({ error:'Champs requis manquants' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { matricule, email:email.toLowerCase(), password:hashed, nom, prenom, telephone, role:role||'COMMERCIAL', zoneId:zoneId?parseInt(zoneId):null, managerId:managerId?parseInt(managerId):null }, select:{id:true,matricule:true,email:true,nom:true,prenom:true,role:true} });
    res.status(201).json({ message:'Utilisateur créé', data:user });
  } catch(e) { if(e.code==='P2002') return res.status(400).json({error:'Email ou matricule déjà utilisé'}); res.status(500).json({error:'Erreur serveur'}); }
});
router.patch('/:id/actif', authorize('ADMIN'), async (req, res) => {
  try { const user = await prisma.user.update({ where:{id:parseInt(req.params.id)}, data:{actif:req.body.actif}, select:{id:true,nom:true,actif:true} }); res.json({message:'Statut mis à jour',data:user}); }
  catch(e) { res.status(500).json({error:'Erreur serveur'}); }
});
module.exports = router;
