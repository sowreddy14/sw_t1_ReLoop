const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, requireRole } = require('../middleware/auth');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authenticate, requireRole(ROLES.ADMIN));

router.get('/users', adminController.listUsers);
router.get('/items', adminController.listItems);
router.delete('/items/:id', adminController.removeItem);

module.exports = router;
