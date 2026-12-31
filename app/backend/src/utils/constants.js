const ROLES = Object.freeze({
  STUDENT: 'STUDENT',
  ADMIN: 'ADMIN',
});

const ITEM_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  RESERVED: 'RESERVED',
  COMPLETED: 'COMPLETED',
});

const LISTING_TYPE = Object.freeze({
  DONATE: 'DONATE',
  SELL: 'SELL',
});

const REQUEST_STATUS = Object.freeze({
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
});

const EXCHANGE_STATUS = Object.freeze({
  ACCEPTED: 'ACCEPTED',
  HANDED_OVER: 'HANDED_OVER',
  COMPLETED: 'COMPLETED',
});

const ITEM_CATEGORIES = Object.freeze([
  'Textbooks',
  'Stationery',
  'Clothes',
  'Room Essentials',
  'Electronics',
  'Sports & Fitness',
  'Kitchen & Dining',
  'Other',
]);

const ITEM_CONDITIONS = Object.freeze(['New', 'Like New', 'Good', 'Fair', 'Used']);

module.exports = {
  ROLES,
  ITEM_STATUS,
  LISTING_TYPE,
  REQUEST_STATUS,
  EXCHANGE_STATUS,
  ITEM_CATEGORIES,
  ITEM_CONDITIONS,
};
