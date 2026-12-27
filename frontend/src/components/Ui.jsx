import { Children, isValidElement, useEffect, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';

export function Card({ children, className = '', accent = null, style = {} }) {
  const accentStyle = accent ? { borderColor: `color-mix(in srgb, ${accent} 30%, var(--line))` } : {};
  return (
    <div
      className={`passbook-card rounded-2xl ${className}`}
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
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition hover:opacity-90 active:scale-[0.99] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${sizes[size]} ${className}`}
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
        className={`min-h-[42px] w-full rounded-xl border px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition ${className}`}
        style={{
          backgroundColor: 'var(--surface-subtle)',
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
        className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition ${className}`}
        style={{
          backgroundColor: 'var(--surface-subtle)',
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

export function Select({ label, children, value, onChange, disabled = false, className = '', name }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const options = Children.toArray(children)
    .filter((child) => isValidElement(child) && child.type === 'option')
    .map((child) => ({
      value: child.props.value ?? String(child.props.children ?? ''),
      label: child.props.children,
      disabled: Boolean(child.props.disabled),
    }));

  const current = options.find((o) => String(o.value) === String(value ?? '')) || options[0];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (val) => {
    setOpen(false);
    if (onChange) {
      onChange({ target: { value: val, name } });
    }
  };

  return (
    <div ref={rootRef} className={`relative ${label ? 'space-y-1.5' : ''} ${className}`}>
      {label && (
        <span className="block text-xs font-semibold text-[var(--ink-primary)]">
          {label}
        </span>
      )}
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((o) => !o)}
        className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-sm text-[var(--ink-primary)] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          backgroundColor: 'var(--surface-subtle)',
          borderColor: open ? 'var(--cobalt)' : 'var(--line)',
        }}
      >
        <span className="truncate">{current ? current.label : ''}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border p-1.5"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--line)',
            boxShadow: 'var(--shadow-menu)',
          }}
        >
          {options.map((opt) => {
            const active = String(opt.value) === String(value ?? '');
            return (
              <li key={String(opt.value)}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  disabled={opt.disabled}
                  onClick={() => !opt.disabled && choose(opt.value)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition cursor-pointer disabled:opacity-40 hover:bg-[var(--surface-subtle)]"
                  style={
                    active
                      ? { backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)', fontWeight: 600 }
                      : { color: 'var(--ink-primary)' }
                  }
                >
                  <span className="truncate">{opt.label}</span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function parseLocalDateTime(val) {
  if (val && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) {
    const [datePart, timePart] = val.split('T');
    const [y, m, d] = datePart.split('-').map(Number);
    const [hh, mm] = timePart.split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm);
  }
  const fallback = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  fallback.setMinutes(Math.round(fallback.getMinutes() / 15) * 15 % 60, 0, 0);
  return fallback;
}

function formatLocalDateTime(dt) {
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}T${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
}

export function DateTimePicker({ label, value, onChange, name, className = '' }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const current = parseLocalDateTime(value);
  const [viewYear, setViewYear] = useState(current.getFullYear());
  const [viewMonth, setViewMonth] = useState(current.getMonth());

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const emit = (dt) => {
    if (onChange) onChange({ target: { value: formatLocalDateTime(dt), name } });
  };

  const hours24 = current.getHours();
  const isPm = hours24 >= 12;
  const hour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const minute = pad2(current.getMinutes());

  const setTime = (nextH12, nextMin, nextIsPm) => {
    let h = Number(nextH12) % 12;
    if (nextIsPm) h += 12;
    const next = new Date(current);
    next.setHours(h, Number(nextMin), 0, 0);
    emit(next);
  };

  const selectDay = (day) => {
    const next = new Date(current);
    next.setFullYear(viewYear, viewMonth, day);
    emit(next);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const today = new Date();
  const displayText = `${pad2(current.getDate())}-${pad2(current.getMonth() + 1)}-${current.getFullYear()}, ${pad2(hour12)}:${minute} ${isPm ? 'PM' : 'AM'}`;

  return (
    <div ref={rootRef} className={`relative ${label ? 'space-y-1.5' : ''} ${className}`}>
      {label && (
        <span className="block text-xs font-semibold text-[var(--ink-primary)]">
          {label}
        </span>
      )}
      <button
        type="button"
        onClick={() => {
          setViewYear(current.getFullYear());
          setViewMonth(current.getMonth());
          setOpen((o) => !o);
        }}
        className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-sm text-[var(--ink-primary)] tabular-nums transition cursor-pointer"
        style={{
          backgroundColor: 'var(--surface-subtle)',
          borderColor: open ? 'var(--cobalt)' : 'var(--line)',
        }}
      >
        <span className="truncate">{displayText}</span>
        <Calendar className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
      </button>

      {open && (
        <div
          className="absolute left-0 z-50 mt-1.5 w-[290px] rounded-2xl border p-3.5 space-y-3"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--line)',
            boxShadow: 'var(--shadow-menu)',
          }}
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="rounded-full p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-[var(--ink-primary)]">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="rounded-full p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--ink-muted)]">
            {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
            {cells.map((day, idx) => {
              if (!day) return <span key={`e-${idx}`} />;
              const isSelected =
                day === current.getDate() &&
                viewMonth === current.getMonth() &&
                viewYear === current.getFullYear();
              const isToday =
                day === today.getDate() &&
                viewMonth === today.getMonth() &&
                viewYear === today.getFullYear();
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => selectDay(day)}
                  className="mx-auto flex h-8 w-8 items-center justify-center rounded-full font-medium transition cursor-pointer hover:bg-[var(--surface-subtle)]"
                  style={
                    isSelected
                      ? { backgroundColor: 'var(--cobalt)', color: 'var(--cobalt-ink)', fontWeight: 700 }
                      : isToday
                      ? { backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)', fontWeight: 600 }
                      : { color: 'var(--ink-primary)' }
                  }
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2" style={{ borderTop: '1px solid var(--line)' }}>
            <Select
              value={String(hour12)}
              onChange={(e) => setTime(e.target.value, minute, isPm)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                <option key={h} value={String(h)}>{pad2(h)}</option>
              ))}
            </Select>
            <Select
              value={String(Math.round(Number(minute) / 5) * 5 % 60).padStart(2, '0')}
              onChange={(e) => setTime(hour12, e.target.value, isPm)}
            >
              {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
            <Select
              value={isPm ? 'PM' : 'AM'}
              onChange={(e) => setTime(hour12, minute, e.target.value === 'PM')}
            >
              <option value="AM">AM</option>
              <option value="PM">PM</option>
            </Select>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                now.setHours(now.getHours() + 1, 0, 0, 0);
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                emit(now);
              }}
              className="text-xs font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--cobalt)' }}
            >
              Today
            </button>
            <Button type="button" size="sm" onClick={() => setOpen(false)}>Done</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Modal({ open, title, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1012]/55 p-4 backdrop-blur-[3px]">
      <div
        role="dialog"
        aria-modal="true"
        className="passbook-card w-full max-w-lg rounded-3xl p-6 max-h-[90vh] overflow-y-auto"
      >
        <div
          className="flex items-center justify-between pb-3 mb-4"
          style={{ borderBottom: '1px solid var(--line)' }}
        >
          <h3 className="text-lg font-bold text-[var(--ink-primary)]">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-full p-2 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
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
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0A1012]/55 backdrop-blur-[3px]">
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
            className="rounded-full p-2 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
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
    success: { bg: 'var(--sage-soft)', border: 'color-mix(in srgb, var(--sage) 24%, var(--line))' },
    warning: { bg: 'var(--surface-elevated)', border: 'var(--line-strong)' },
    error: { bg: 'var(--brick-soft)', border: 'color-mix(in srgb, var(--brick) 24%, var(--line))' },
    info: { bg: 'var(--cobalt-soft)', border: 'color-mix(in srgb, var(--cobalt) 24%, var(--line))' },
  };
  const p = map[type] || map.error;
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm"
      style={{ backgroundColor: p.bg, border: `1px solid ${p.border}`, boxShadow: 'var(--shadow-card)' }}
    >
      <div className="flex-1 text-[var(--ink-primary)]">{children}</div>
      {action}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl ${className}`}
      style={{ backgroundColor: 'var(--surface-subtle)' }}
    />
  );
}

export function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <div
      className="rounded-2xl border border-dashed px-6 py-10 text-center"
      style={{ borderColor: 'var(--line-strong)', backgroundColor: 'var(--surface-elevated)' }}
    >
      {Icon && (
        <div
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full"
          style={{ backgroundColor: 'var(--cobalt-soft)', color: 'var(--cobalt)' }}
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
