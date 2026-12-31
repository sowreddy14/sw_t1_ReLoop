const express = require('express');
const requestController = require('../controllers/requestController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createRequestSchema } = require('../validators/requestChatValidators');

const router = express.Router();

router.use(authenticate);

router.post('/', validate(createRequestSchema), requestController.create);
router.get('/my-requests', requestController.myRequests);
router.get('/incoming', requestController.incoming);
router.patch('/:id/accept', requestController.accept);
router.patch('/:id/reject', requestController.reject);

module.exports = router;
