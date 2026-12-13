import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { PasswordInput } from './PasswordInput';

describe('PasswordInput', () => {
  it('toggles password visibility, shows strength requirements, and passes axe', async () => {
    const { container, rerender } = render(
      <PasswordInput label="Contrasena" required showRequirements currentValue="Abc1!" />,
    );

    const input = screen.getByLabelText(/^Contrasena/i);
    const toggleBtn = screen.getByRole('button', { name: /Mostrar contrasena/i });

    expect(input).toHaveAttribute('type', 'password');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Media')).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(toggleBtn);

    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /Ocultar contrasena/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    rerender(
      <PasswordInput label="Contrasena" required showRequirements currentValue="ClaveSegura1!" />,
    );
    expect(screen.getByText('Fuerte')).toBeInTheDocument();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
