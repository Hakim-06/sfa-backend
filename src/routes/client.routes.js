const express = require('express');
const router = express.Router();
const { getClients, getClient, createClient, updateClient, deleteClient } = require('../controllers/client.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/',     getClients);
router.get('/:id',  getClient);
router.post('/',    createClient);
router.put('/:id',  updateClient);
router.delete('/:id', authorize('ADMIN', 'MANAGER'), deleteClient);

module.exports = router;
