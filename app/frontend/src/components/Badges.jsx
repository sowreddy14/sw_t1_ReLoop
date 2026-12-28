export function ListingTypeBadge({ type }) {
  const isDonate = type === 'DONATE';
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
        isDonate
          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200'
          : 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200'
      }`}
    >
      {type}
    </span>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    AVAILABLE: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    RESERVED: 'bg-amber-50 text-amber-800 ring-amber-200',
    COMPLETED: 'bg-forest-900 text-white ring-forest-900',
    PENDING: 'bg-sky-50 text-sky-800 ring-sky-200',
    ACCEPTED: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    REJECTED: 'bg-rose-50 text-rose-800 ring-rose-200',
    IN_PROGRESS: 'bg-amber-50 text-amber-800 ring-amber-200',
    ADMIN: 'bg-forest-900 text-emerald-200 ring-forest-900',
    STUDENT: 'bg-slate-100 text-slate-700 ring-slate-200',
  };

  const label = (status || '').replace('_', ' ');
  const tone = styles[status] || 'bg-slate-100 text-slate-700 ring-slate-200';

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ring-1 ring-inset ${tone}`}
    >
      {label}
    </span>
  );
}
