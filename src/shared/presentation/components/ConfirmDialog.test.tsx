import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
  it('renders security details, triggers confirm and cancel handlers, and passes axe', async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        tone="security"
        title="Cerrar sesion"
        description="Vas a cerrar tu sesion activa."
        details={['Se cerrara el acceso en este navegador.']}
        confirmLabel="Si, cerrar sesion"
        cancelLabel="Mantener sesion"
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Confirmacion de seguridad')).toBeInTheDocument();
    expect(screen.getByText('Se cerrara el acceso en este navegador.')).toBeInTheDocument();

    const results = await axe.run(document.body);
    expect(results.violations).toEqual([]);

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Si, cerrar sesion' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Mantener sesion' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
