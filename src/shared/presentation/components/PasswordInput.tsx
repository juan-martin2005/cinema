import { CheckCircle, Circle, Eye, EyeSlash } from '@phosphor-icons/react';
import { forwardRef, type InputHTMLAttributes, useId, useState } from 'react';
import { evaluatePasswordStrength } from '../validation/formValidators';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  error?: string;
  hint?: string;
  showRequirements?: boolean;
  currentValue?: string;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  {
    label,
    error,
    hint,
    id,
    className = '',
    showRequirements = false,
    currentValue = '',
    ...props
  },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const reqId = showRequirements ? `${inputId}-requirements` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, reqId, errorId].filter(Boolean).join(' ') || undefined;

  const strength = showRequirements ? evaluatePasswordStrength(currentValue) : null;

  let barWidthClass = 'w-1/5 bg-[var(--status-error-fg)]';
  let labelToneClass = 'text-[var(--status-error-fg)]';
  if (strength) {
    if (strength.score === 0) {
      barWidthClass = 'w-0 bg-transparent';
      labelToneClass = 'text-[var(--text-secondary)]';
    } else if (strength.score <= 2) {
      barWidthClass = 'w-2/5 bg-[var(--status-error-fg)]';
      labelToneClass = 'text-[var(--status-error-fg)]';
    } else if (strength.score <= 4) {
      barWidthClass = 'w-3/5 bg-[var(--status-warning-fg)]';
      labelToneClass = 'text-[var(--status-warning-fg)]';
    } else {
      barWidthClass = 'w-full bg-[var(--status-success-fg)]';
      labelToneClass = 'text-[var(--status-success-fg)]';
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-[var(--text-primary)]">
        {label}
        {props.required ? (
          <span className="ml-1 text-[var(--accent-text)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={visible ? 'text' : 'password'}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`min-h-11 w-full rounded-lg border bg-[var(--bg-surface)] py-2.5 pr-12 pl-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/80 ${
            error
              ? 'border-[var(--status-error-fg)]'
              : 'border-[var(--border-strong)] focus:border-[var(--accent-primary)]'
          } ${className}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          {visible ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>

      {hint ? (
        <p id={hintId} className="text-xs text-[var(--text-secondary)]">
          {hint}
        </p>
      ) : null}

      {strength ? (
        <div
          id={reqId}
          className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[var(--text-secondary)]">Seguridad de la clave</span>
            <span className={`font-semibold ${labelToneClass}`}>
              {currentValue.length > 0 ? strength.label : 'Sin ingresar'}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
            <div className={`h-full transition-all duration-200 ${barWidthClass}`} />
          </div>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {strength.checks.map((item) => (
              <li
                key={item.id}
                className={`flex items-center gap-1.5 ${
                  item.passed ? 'text-[var(--status-success-fg)] font-medium' : 'text-[var(--text-secondary)]'
                }`}
              >
                {item.passed ? (
                  <CheckCircle size={14} weight="fill" aria-hidden="true" />
                ) : (
                  <Circle size={14} aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[var(--status-error-fg)]">
          {error}
        </p>
      ) : null}
    </div>
  );
});
