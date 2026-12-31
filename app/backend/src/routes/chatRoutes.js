const express = require('express');
const chatController = require('../controllers/chatController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendMessageSchema } = require('../validators/requestChatValidators');

const router = express.Router();

router.use(authenticate);

router.get('/', chatController.listConversations);
router.get('/:id/messages', chatController.getMessages);
router.post('/:id/messages', validate(sendMessageSchema), chatController.sendMessage);
router.delete('/:id/messages/:messageId', chatController.deleteMessage);

module.exports = router;
