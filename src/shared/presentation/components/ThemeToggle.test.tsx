import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { beforeEach, describe, expect, it } from 'vitest';
import { useThemeStore } from '../stores/themeStore';
import { ThemeToggle } from './ThemeToggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    useThemeStore.getState().setTheme('light');
  });

  it('toggles between light and dark theme cleanly and passes axe', async () => {
    const { container } = render(<ThemeToggle />);
    const btn = screen.getByRole('button', { name: /Cambiar a tema oscuro/i });

    expect(btn).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    const user = userEvent.setup();
    await user.click(btn);

    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
