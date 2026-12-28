export const CATEGORIES = [
  'Textbooks',
  'Stationery',
  'Clothes',
  'Room Essentials',
  'Electronics',
  'Other',
];

export const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

export const ITEM_STATUSES = ['AVAILABLE', 'RESERVED', 'COMPLETED'];

export function formatPrice(listingType, price) {
  if (listingType === 'DONATE') return 'Free';
  const num = Number(price || 0);
  if (Number.isNaN(num) || num <= 0) return '₹0';
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
