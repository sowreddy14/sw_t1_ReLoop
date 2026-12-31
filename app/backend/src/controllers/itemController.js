const itemService = require('../services/itemService');
const asyncHandler = require('../utils/asyncHandler');

const create = asyncHandler(async (req, res) => {
  const item = await itemService.createItem(req.user.id, req.body, req.file);
  res.status(201).json({
    success: true,
    message: 'Item listed successfully.',
    data: { item },
  });
});

const list = asyncHandler(async (req, res) => {
  const items = await itemService.listItems(req.query);
  res.status(200).json({
    success: true,
    data: { items },
  });
});

const getById = asyncHandler(async (req, res) => {
  const item = await itemService.getItemById(req.params.id, req.user?.id || null);
  res.status(200).json({
    success: true,
    data: { item },
  });
});

const myListings = asyncHandler(async (req, res) => {
  const items = await itemService.getMyListings(req.user.id);
  res.status(200).json({
    success: true,
    data: { items },
  });
});

const update = asyncHandler(async (req, res) => {
  const removeImage = req.body.remove_image === 'true' || req.body.remove_image === true;
  const item = await itemService.updateItem(req.params.id, req.user.id, req.body, req.file, removeImage);
  res.status(200).json({
    success: true,
    message: 'Listing updated successfully.',
    data: { item },
  });
});

const remove = asyncHandler(async (req, res) => {
  await itemService.deleteItem(req.params.id, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Listing deleted successfully.',
  });
});

const stats = asyncHandler(async (_req, res) => {
  const summary = await itemService.getPublicStats();
  res.status(200).json({
    success: true,
    data: { stats: summary },
  });
});

const colleges = asyncHandler(async (_req, res) => {
  const collegeList = await itemService.getCollegeNames();
  res.status(200).json({
    success: true,
    data: { colleges: collegeList },
  });
});

module.exports = {
  create,
  list,
  getById,
  myListings,
  update,
  remove,
  stats,
  colleges,
};
