import { Moon, Sun } from '@phosphor-icons/react';
import { useThemeStore } from '../stores/themeStore';

export function ThemeToggle() {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--bg-subtle)]"
    >
      {isDark ? (
        <>
          <Sun size={18} weight="bold" className="transition-transform duration-200" aria-hidden="true" />
          <span className="hidden sm:inline">Claro</span>
        </>
      ) : (
        <>
          <Moon size={18} weight="bold" className="transition-transform duration-200" aria-hidden="true" />
          <span className="hidden sm:inline">Oscuro</span>
        </>
      )}
    </button>
  );
}
