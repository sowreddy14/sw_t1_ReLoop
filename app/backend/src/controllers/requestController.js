const requestService = require('../services/requestService');
const asyncHandler = require('../utils/asyncHandler');

const create = asyncHandler(async (req, res) => {
  const request = await requestService.createRequest(req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Request submitted successfully.',
    data: { request },
  });
});

const myRequests = asyncHandler(async (req, res) => {
  const requests = await requestService.getMyRequests(req.user.id);
  res.status(200).json({
    success: true,
    data: { requests },
  });
});

const incoming = asyncHandler(async (req, res) => {
  const requests = await requestService.getIncomingRequests(req.user.id);
  res.status(200).json({
    success: true,
    data: { requests },
  });
});

const accept = asyncHandler(async (req, res) => {
  const result = await requestService.acceptRequest(req.params.id, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Request accepted. The item is now reserved and a chat has been opened.',
    data: result,
  });
});

const reject = asyncHandler(async (req, res) => {
  const request = await requestService.rejectRequest(req.params.id, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Request rejected.',
    data: { request },
  });
});

module.exports = {
  create,
  myRequests,
  incoming,
  accept,
  reject,
};
