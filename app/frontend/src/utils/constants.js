export const ITEM_CATEGORIES = [
  'Textbooks',
  'Stationery',
  'Clothes',
  'Room Essentials',
  'Electronics',
  'Sports & Fitness',
  'Kitchen & Dining',
  'Other',
];

export const ITEM_CONDITIONS = ['New', 'Like New', 'Good', 'Fair', 'Used'];

export const LISTING_TYPES = {
  DONATE: 'DONATE',
  SELL: 'SELL',
};

export const ITEM_STATUS = {
  AVAILABLE: 'AVAILABLE',
  RESERVED: 'RESERVED',
  COMPLETED: 'COMPLETED',
};

export const REQUEST_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
};

export const EXCHANGE_STATUS = {
  ACCEPTED: 'ACCEPTED',
  HANDED_OVER: 'HANDED_OVER',
  COMPLETED: 'COMPLETED',
};

export const UPLOADS_BASE_URL =
  import.meta.env.VITE_UPLOADS_BASE_URL ||
  (import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '')
    : 'http://localhost:5000');

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${UPLOADS_BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}
