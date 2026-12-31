const chatService = require('../services/chatService');
const asyncHandler = require('../utils/asyncHandler');

const listConversations = asyncHandler(async (req, res) => {
  const conversations = await chatService.getUserConversations(req.user.id);
  res.status(200).json({
    success: true,
    data: { conversations },
  });
});

const getMessages = asyncHandler(async (req, res) => {
  const data = await chatService.getMessages(req.params.id, req.user.id);
  res.status(200).json({
    success: true,
    data,
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  const message = await chatService.sendMessage(req.params.id, req.user.id, req.body.body);
  res.status(201).json({
    success: true,
    message: 'Message sent.',
    data: { message },
  });
});

const deleteMessage = asyncHandler(async (req, res) => {
  await chatService.deleteMessage(req.params.id, req.params.messageId, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Message deleted.',
  });
});

module.exports = {
  listConversations,
  getMessages,
  sendMessage,
  deleteMessage,
};
