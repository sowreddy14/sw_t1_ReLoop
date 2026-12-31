const exchangeService = require('../services/exchangeService');
const asyncHandler = require('../utils/asyncHandler');

const myExchanges = asyncHandler(async (req, res) => {
  const exchanges = await exchangeService.getMyExchanges(req.user.id);
  res.status(200).json({
    success: true,
    data: { exchanges },
  });
});

const markHandedOver = asyncHandler(async (req, res) => {
  const exchange = await exchangeService.markHandedOver(req.params.id, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Item marked as handed over. Waiting for requester confirmation.',
    data: { exchange },
  });
});

const confirmReceived = asyncHandler(async (req, res) => {
  const exchange = await exchangeService.confirmReceived(req.params.id, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Receipt confirmed. Exchange completed!',
    data: { exchange },
  });
});

module.exports = {
  myExchanges,
  markHandedOver,
  confirmReceived,
};
