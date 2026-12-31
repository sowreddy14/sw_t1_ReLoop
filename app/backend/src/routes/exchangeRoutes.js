const express = require('express');
const exchangeController = require('../controllers/exchangeController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/my-exchanges', exchangeController.myExchanges);
router.patch('/:id/mark-handed-over', exchangeController.markHandedOver);
router.patch('/:id/confirm-received', exchangeController.confirmReceived);

module.exports = router;
