const express = require('express');
const router = express.Router();
const { getVisites, getVisite, createVisite, checkIn, checkOut } = require('../controllers/visite.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/',              getVisites);
router.get('/:id',           getVisite);
router.post('/',             createVisite);
router.post('/:id/checkin',  checkIn);
router.post('/:id/checkout', checkOut);

module.exports = router;
