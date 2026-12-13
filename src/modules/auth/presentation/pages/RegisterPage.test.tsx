import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { container } from '@/app/di/container';
import { RegisterPage } from './RegisterPage';

describe('RegisterPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates strong password rules, confirmPassword match, omits confirmPassword from payload, and passes axe', async () => {
    const registerSpy = vi
      .spyOn(container.auth.register, 'execute')
      .mockResolvedValue('Codigo enviado al correo.');

    const { container: dom } = render(
      <MemoryRouter initialEntries={['/auth/register']}>
        <Routes>
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route path="/auth/verify-email" element={<div>Pantalla Verificar Correo</div>} />
        </Routes>
      </MemoryRouter>,
    );

    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^Nombre/i), 'Carlos');
    await user.type(screen.getByLabelText(/^Apellido/i), 'Perez');
    await user.type(screen.getByLabelText(/^Correo electronico/i), 'carlos@example.test');
    await user.type(screen.getByLabelText(/^Contrasena/i), 'clave1234');
    await user.type(screen.getByLabelText(/^Confirmar contrasena/i), 'clave1234');
    await user.click(screen.getByRole('button', { name: /Crear cuenta y enviar codigo/i }));

    expect(await screen.findByText(/Debe incluir al menos una letra mayuscula/i)).toBeInTheDocument();
    expect(registerSpy).not.toHaveBeenCalled();

    const passwordInput = screen.getByLabelText(/^Contrasena/i);
    const confirmInput = screen.getByLabelText(/^Confirmar contrasena/i);

    await user.clear(passwordInput);
    await user.type(passwordInput, 'ClaveSegura1!');
    await user.clear(confirmInput);
    await user.type(confirmInput, 'OtraClave1!');
    await user.click(screen.getByRole('button', { name: /Crear cuenta y enviar codigo/i }));

    expect(await screen.findByText(/Las contrasenas no coinciden/i)).toBeInTheDocument();
    expect(registerSpy).not.toHaveBeenCalled();

    const axeResults = await axe.run(dom);
    expect(axeResults.violations).toEqual([]);

    await user.clear(confirmInput);
    await user.type(confirmInput, 'ClaveSegura1!');
    await user.click(screen.getByRole('button', { name: /Crear cuenta y enviar codigo/i }));

    await waitFor(() => {
      expect(screen.getByText('Pantalla Verificar Correo')).toBeInTheDocument();
    });

    expect(registerSpy).toHaveBeenCalledTimes(1);
    expect(registerSpy).toHaveBeenCalledWith({
      name: 'Carlos',
      lastName: 'Perez',
      email: 'carlos@example.test',
      password: 'ClaveSegura1!',
    });
  });
});
