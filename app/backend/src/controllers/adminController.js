const adminService = require('../services/adminService');
const asyncHandler = require('../utils/asyncHandler');

const listUsers = asyncHandler(async (_req, res) => {
  const users = await adminService.listAllUsers();
  res.status(200).json({
    success: true,
    data: { users },
  });
});

const listItems = asyncHandler(async (_req, res) => {
  const items = await adminService.listAllItems();
  res.status(200).json({
    success: true,
    data: { items },
  });
});

const removeItem = asyncHandler(async (req, res) => {
  await adminService.removeItemAsAdmin(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Listing removed by admin.',
  });
});

module.exports = {
  listUsers,
  listItems,
  removeItem,
};
