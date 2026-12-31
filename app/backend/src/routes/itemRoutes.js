const express = require('express');
const itemController = require('../controllers/itemController');
const { authenticate, optionalAuthenticate } = require('../middleware/auth');
const { uploadSingleImage } = require('../middleware/upload');
const validate = require('../middleware/validate');
const {
  createItemSchema,
  updateItemSchema,
  listItemsQuerySchema,
} = require('../validators/itemValidators');

const router = express.Router();

// Must come before /:id so Express doesn't treat static segments as an :id parameter
router.get('/stats', itemController.stats);
router.get('/colleges', itemController.colleges);
router.get('/my-listings', authenticate, itemController.myListings);

router.get('/', validate(listItemsQuerySchema, 'query'), itemController.list);
router.get('/:id', optionalAuthenticate, itemController.getById);

router.post(
  '/',
  authenticate,
  uploadSingleImage,
  validate(createItemSchema),
  itemController.create
);

router.put(
  '/:id',
  authenticate,
  uploadSingleImage,
  validate(updateItemSchema),
  itemController.update
);

router.delete('/:id', authenticate, itemController.remove);

module.exports = router;
