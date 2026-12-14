import { CaretDown, Check, X } from '@phosphor-icons/react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

interface MultiSelectChipsProps {
  label: string;
  options: readonly string[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  required?: boolean;
  error?: string;
  id?: string;
}

export function MultiSelectChips({
  label,
  options,
  value,
  onChange,
  placeholder = 'Seleccionar opciones',
  searchPlaceholder = 'Buscar...',
  required = false,
  error,
  id,
}: MultiSelectChipsProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const panelId = `${triggerId}-panel`;
  const errorId = error ? `${triggerId}-error` : undefined;

  const selectedSet = useMemo(() => new Set(value), [value]);

  const mergedOptions = useMemo(() => {
    const set = new Set<string>(options);
    for (const item of value) {
      if (item.trim()) set.add(item);
    }
    return Array.from(set);
  }, [options, value]);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return mergedOptions;
    return mergedOptions.filter((opt) => opt.toLowerCase().includes(q));
  }, [mergedOptions, search]);

  const closePanel = useCallback(() => {
    setOpen(false);
    setSearch('');
  }, []);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closePanel();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closePanel();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, closePanel]);

  function toggleOpen() {
    if (open) {
      closePanel();
    } else {
      setOpen(true);
    }
  }

  function toggleOption(option: string) {
    if (selectedSet.has(option)) {
      onChange(value.filter((item) => item !== option));
    } else {
      onChange([...value, option]);
    }
  }

  function removeItem(option: string) {
    onChange(value.filter((item) => item !== option));
  }

  return (
    <div ref={containerRef} className="flex flex-col gap-1.5">
      <label htmlFor={triggerId} className="text-sm font-medium text-[var(--text-primary)]">
        {label}
        {required ? (
          <span className="ml-1 text-[var(--accent-text)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      <div className="relative">
        <button
          id={triggerId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-describedby={errorId}
          onClick={toggleOpen}
          className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border bg-[var(--bg-surface)] px-3.5 py-2 text-left text-sm text-[var(--text-primary)] transition-colors ${
            error ? 'border-[var(--status-error-fg)]' : 'border-[var(--border-strong)]'
          }`}
        >
          <span className={value.length === 0 ? 'text-[var(--text-secondary)]/80' : 'font-medium'}>
            {value.length === 0
              ? placeholder
              : `${value.length} ${value.length === 1 ? 'seleccionado' : 'seleccionados'}`}
          </span>
          <CaretDown
            size={16}
            aria-hidden="true"
            className={`shrink-0 text-[var(--text-secondary)] transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {open ? (
          <div
            id={panelId}
            className="absolute right-0 left-0 z-30 mt-1.5 space-y-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 shadow-lg"
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={`Buscar en ${label.toLowerCase()}`}
              className="min-h-9 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/80"
            />

            {filteredOptions.length === 0 ? (
              <p className="px-2 py-2 text-xs text-[var(--text-secondary)]">
                No se encontraron coincidencias.
              </p>
            ) : (
              <ul className="max-h-48 space-y-1 overflow-y-auto">
                {filteredOptions.map((opt) => {
                  const isSelected = selectedSet.has(opt);
                  return (
                    <li key={opt}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => toggleOption(opt)}
                        className={`flex min-h-9 w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                          isSelected
                            ? 'bg-[var(--bg-subtle)] font-semibold text-[var(--accent-text)]'
                            : 'text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]'
                        }`}
                      >
                        <span>{opt}</span>
                        {isSelected ? (
                          <Check size={15} weight="bold" aria-hidden="true" />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      {value.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-0.5" aria-label={`Seleccionados en ${label}`}>
          {value.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--bg-subtle)] py-1 pr-1.5 pl-2.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => removeItem(item)}
                aria-label={`Quitar ${item}`}
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--border-subtle)] hover:text-[var(--text-primary)]"
              >
                <X size={12} weight="bold" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[var(--status-error-fg)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
