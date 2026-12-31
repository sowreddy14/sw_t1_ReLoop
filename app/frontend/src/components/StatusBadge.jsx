const BADGE_STYLES = {
  AVAILABLE:
    'bg-blue-100 text-blue-800 border-blue-200',
  RESERVED:
    'bg-amber-100 text-amber-800 border-amber-200',
  COMPLETED:
    'bg-slate-200 text-slate-700 border-slate-300',
  PENDING:
    'bg-sky-100 text-sky-800 border-sky-200',
  ACCEPTED:
    'bg-emerald-100 text-emerald-800 border-emerald-200',
  REJECTED:
    'bg-red-100 text-red-700 border-red-200',
  HANDED_OVER:
    'bg-indigo-100 text-indigo-800 border-indigo-200',
  DONATE: 'bg-primary text-white border-primary',
  SELL: 'bg-slate-900 text-white border-slate-900',
  ADMIN:
    'bg-indigo-100 text-indigo-800 border-indigo-200',
  STUDENT:
    'bg-primary-soft text-primary-text border-primary/20',
};

const LABELS = {
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  COMPLETED: 'Completed',
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  HANDED_OVER: 'Handed Over',
  DONATE: 'Donate',
  SELL: 'For Sale',
  ADMIN: 'Admin',
  STUDENT: 'Student',
};

export default function StatusBadge({ value, className = '' }) {
  if (!value) return null;
  const style =
  BADGE_STYLES[value] ||
    'bg-surface text-ink border-line';
  const label = LABELS[value] || value;

  return (
    <span
  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${style} ${className}`}
    >
      {label}
    </span>
  );
}
