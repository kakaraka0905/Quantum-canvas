import { Component, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';

export function Button({
  children, onClick, variant = 'default', size = 'md', disabled, title, className = '', type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'primary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  disabled?: boolean;
  title?: string;
  className?: string;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      className={`btn ${variant === 'default' ? '' : `btn-${variant}`} ${size === 'sm' ? 'btn-sm' : ''} ${className}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {children}
    </button>
  );
}

export function IconButton({
  children, onClick, active, disabled, title, label, className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  title?: string;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`icon-btn ${active ? 'active' : ''} ${className}`}
      onClick={onClick}
      disabled={disabled}
      title={title ?? label}
      aria-label={label}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({
  value, options, onChange, label,
}: {
  value: T;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          className={value === option.value ? 'active' : ''}
          onClick={() => onChange(option.value)}
          title={option.label}
        >
          {option.icon}{option.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({
  value, min, max, step = 1, onChange, label,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <input
      type="range"
      aria-label={label}
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
}

export function Dialog({
  open, title, onClose, children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <strong>{title}</strong>
          <IconButton label="关闭" onClick={onClose}><X size={16} /></IconButton>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ToastStack() {
  const toasts = useUIStore((state) => state.toasts);
  const dismiss = useUIStore((state) => state.dismiss);
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <button key={toast.id} type="button" className={`toast ${toast.kind}`} onClick={() => dismiss(toast.id)}>
          <span>{toast.text}</span>
          <X size={13} />
        </button>
      ))}
    </div>
  );
}

export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  return <span title={text}>{children}</span>;
}

interface ErrorBoundaryProps { children: ReactNode; label?: string }
interface ErrorBoundaryState { error: Error | null }

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="card" role="alert">
          <div className="card-title">{this.props.label ?? '可视化'}暂时无法显示</div>
          <p className="muted">{this.state.error.message}</p>
          <Button size="sm" onClick={() => this.setState({ error: null })}>重试</Button>
        </div>
      );
    }
    return this.props.children;
  }
}
