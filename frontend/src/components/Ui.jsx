import { X } from 'lucide-react';

export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-stone-200 bg-white dark:border-white/10 dark:bg-[#14161c] shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

const BUTTON_VARIANTS = {
  primary:
    'bg-emerald-600 text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-stone-950 dark:hover:bg-emerald-400',
  secondary:
    'bg-stone-100 text-stone-800 hover:bg-stone-200 dark:bg-white/10 dark:text-stone-100 dark:hover:bg-white/15',
  danger:
    'bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-500/90 dark:hover:bg-rose-400',
  ghost:
    'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-white/10',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}) {
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const BADGE_COLORS = {
  emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/20',
  sky: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/20',
  rose: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/20',
  stone: 'bg-stone-200/70 text-stone-700 dark:bg-white/10 dark:text-stone-300 border-stone-300/60 dark:border-white/10',
};

export function Badge({ children, color = 'stone', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${BADGE_COLORS[color]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Input({ label, error, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-semibold text-stone-600 dark:text-stone-300">{label}</span>}
      <input
        className={`w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-[#0c0d10] dark:text-stone-100 ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-rose-500">{error}</span>}
    </label>
  );
}

export function Textarea({ label, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-semibold text-stone-600 dark:text-stone-300">{label}</span>}
      <textarea
        className={`w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-[#0c0d10] dark:text-stone-100 ${className}`}
        {...props}
      />
    </label>
  );
}

export function Select({ label, children, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-semibold text-stone-600 dark:text-stone-300">{label}</span>}
      <select
        className={`w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-[#0c0d10] dark:text-stone-100 ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function Modal({ open, title, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#14161c] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3 dark:border-white/10">
          <h3 className="text-lg font-bold text-stone-900 dark:text-white">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function Alert({ type = 'error', children }) {
  if (!children) return null;
  const styles =
    type === 'success'
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
      : type === 'warning'
      ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
      : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300';
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}

export function statusColor(status) {
  switch (status) {
    case 'COMPLETED':
    case 'ACTIVE':
    case 'ACCEPTED':
    case 'PAID':
    case 'RESOLVED':
      return 'emerald';
    case 'REQUESTED':
    case 'PENDING':
    case 'PROPOSED':
    case 'CREATED':
      return 'amber';
    case 'DISPUTED':
    case 'CANCELLED':
    case 'DECLINED':
    case 'REJECTED':
    case 'FAILED':
      return 'rose';
    default:
      return 'stone';
  }
}
