import { X } from 'lucide-react';

export function Card({ children, className = '', accent = null, style = {} }) {
  const accentStyle = accent ? { borderLeft: `3px solid ${accent}` } : {};
  return (
    <div
      className={`passbook-card rounded-xl ${className}`}
      style={{ ...accentStyle, ...style }}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  style = {},
  ...props
}) {
  const sizes = {
    sm: 'min-h-[36px] px-3 py-1.5 text-xs',
    md: 'min-h-[40px] px-4 py-2 text-sm',
    lg: 'min-h-[44px] px-5 py-2.5 text-sm',
  };

  const stylesByVariant = {
    primary: {
      backgroundColor: 'var(--cobalt)',
      color: 'var(--cobalt-ink)',
    },
    secondary: {
      backgroundColor: 'var(--surface-subtle)',
      color: 'var(--ink-primary)',
      border: '1px solid var(--line)',
    },
    outline: {
      backgroundColor: 'transparent',
      color: 'var(--ink-primary)',
      border: '1px solid var(--line-strong)',
    },
    danger: {
      backgroundColor: 'var(--brick)',
      color: '#FFFFFF',
    },
    ghost: {
      backgroundColor: 'transparent',
      color: 'var(--ink-muted)',
    },
  };

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition hover:opacity-90 active:scale-[0.99] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${sizes[size]} ${className}`}
      style={{ ...stylesByVariant[variant], ...style }}
      {...props}
    >
      {children}
    </button>
  );
}

const BADGE_MAP = {
  cobalt: { bg: 'var(--cobalt-soft)', fg: 'var(--cobalt)' },
  ochre: { bg: 'var(--ochre-soft)', fg: 'var(--ochre)' },
  sage: { bg: 'var(--sage-soft)', fg: 'var(--sage)' },
  brick: { bg: 'var(--brick-soft)', fg: 'var(--brick)' },
  neutral: { bg: 'var(--surface-subtle)', fg: 'var(--ink-muted)' },
  // Aliases kept so existing pages work cleanly before each page's redesign pass
  emerald: { bg: 'var(--sage-soft)', fg: 'var(--sage)' },
  amber: { bg: 'var(--ochre-soft)', fg: 'var(--ochre)' },
  sky: { bg: 'var(--cobalt-soft)', fg: 'var(--cobalt)' },
  rose: { bg: 'var(--brick-soft)', fg: 'var(--brick)' },
  stone: { bg: 'var(--surface-subtle)', fg: 'var(--ink-muted)' },
};

export function Badge({ children, color = 'neutral', className = '' }) {
  const palette = BADGE_MAP[color] || BADGE_MAP.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}
      style={{ backgroundColor: palette.bg, color: palette.fg }}
    >
      {children}
    </span>
  );
}

export function Input({ label, hint, error, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && (
        <span className="block text-xs font-semibold text-[var(--ink-primary)]">
          {label}
        </span>
      )}
      <input
        className={`min-h-[42px] w-full rounded-lg border px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition ${className}`}
        style={{
          backgroundColor: 'var(--surface-canvas)',
          borderColor: error ? 'var(--brick)' : 'var(--line)',
        }}
        {...props}
      />
      {error ? (
        <span className="block text-xs" style={{ color: 'var(--brick)' }}>{error}</span>
      ) : hint ? (
        <span className="block text-xs text-[var(--ink-muted)]">{hint}</span>
      ) : null}
    </label>
  );
}

export function Textarea({ label, hint, error, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && (
        <span className="block text-xs font-semibold text-[var(--ink-primary)]">
          {label}
        </span>
      )}
      <textarea
        className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition ${className}`}
        style={{
          backgroundColor: 'var(--surface-canvas)',
          borderColor: error ? 'var(--brick)' : 'var(--line)',
        }}
        {...props}
      />
      {error ? (
        <span className="block text-xs" style={{ color: 'var(--brick)' }}>{error}</span>
      ) : hint ? (
        <span className="block text-xs text-[var(--ink-muted)]">{hint}</span>
      ) : null}
    </label>
  );
}

export function Select({ label, children, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && (
        <span className="block text-xs font-semibold text-[var(--ink-primary)]">
          {label}
        </span>
      )}
      <select
        className={`min-h-[42px] w-full rounded-lg border px-3 py-2 text-sm text-[var(--ink-primary)] ${className}`}
        style={{
          backgroundColor: 'var(--surface-canvas)',
          borderColor: 'var(--line)',
        }}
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        className="passbook-card w-full max-w-lg rounded-2xl p-6 max-h-[90vh] overflow-y-auto"
      >
        <div
          className="flex items-center justify-between pb-3 mb-4"
          style={{ borderBottom: '1px solid var(--line)' }}
        >
          <h3 className="text-lg font-bold text-[var(--ink-primary)]">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Drawer({ open, title, subtitle, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
      <div className="fixed inset-0" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        className="animate-drawer relative z-10 flex h-full w-full max-w-md flex-col border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          borderColor: 'var(--line)',
        }}
      >
        <div
          className="flex items-start justify-between gap-3 px-6 py-4"
          style={{ borderBottom: '1px solid var(--line)' }}
        >
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-[var(--ink-primary)] truncate">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </aside>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{description}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={loading}>
          {loading ? 'Working...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function Alert({ type = 'error', children, action = null }) {
  if (!children) return null;
  const map = {
    success: { bg: 'var(--sage-soft)', fg: 'var(--sage)' },
    warning: { bg: 'var(--ochre-soft)', fg: 'var(--ochre)' },
    error: { bg: 'var(--brick-soft)', fg: 'var(--brick)' },
    info: { bg: 'var(--cobalt-soft)', fg: 'var(--cobalt)' },
  };
  const p = map[type] || map.error;
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm"
      style={{ backgroundColor: p.bg, color: p.fg, borderLeft: `3px solid ${p.fg}` }}
    >
      <div className="flex-1 text-[var(--ink-primary)]">{children}</div>
      {action}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-lg ${className}`}
      style={{ backgroundColor: 'var(--surface-subtle)' }}
    />
  );
}

export function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <div
      className="rounded-xl border border-dashed px-6 py-10 text-center"
      style={{ borderColor: 'var(--line-strong)', backgroundColor: 'var(--surface-elevated)' }}
    >
      {Icon && (
        <div
          className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl"
          style={{ backgroundColor: 'var(--surface-subtle)', color: 'var(--ink-muted)' }}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-base font-bold text-[var(--ink-primary)]">{title}</h3>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-sm text-[var(--ink-muted)]">{description}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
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
    case 'OPEN':
      return 'sage';
    case 'REQUESTED':
    case 'PENDING':
    case 'PROPOSED':
    case 'CREATED':
    case 'FULL':
      return 'ochre';
    case 'DISPUTED':
    case 'CANCELLED':
    case 'DECLINED':
    case 'REJECTED':
    case 'FAILED':
      return 'brick';
    default:
      return 'neutral';
  }
}
