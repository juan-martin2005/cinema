import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { MultiSelectChips } from './MultiSelectChips';

function MultiSelectHarness() {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <MultiSelectChips
      label="Genero"
      required
      options={['Accion', 'Comedia', 'Drama', 'Terror']}
      value={selected}
      onChange={setSelected}
      placeholder="Seleccionar generos"
      searchPlaceholder="Buscar genero..."
    />
  );
}

describe('MultiSelectChips', () => {
  it('selects multiple options as removable chips, filters via search, and passes axe', async () => {
    const { container } = render(<MultiSelectHarness />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /Genero/i }));
    await user.click(screen.getByRole('button', { name: 'Accion' }));

    const searchInput = screen.getByRole('textbox', { name: /Buscar en genero/i });
    await user.type(searchInput, 'com');
    await user.click(screen.getByRole('button', { name: 'Comedia' }));

    expect(screen.getByRole('button', { name: 'Quitar Accion' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Quitar Comedia' })).toBeInTheDocument();
    expect(screen.getByText('2 seleccionados')).toBeInTheDocument();

    const triggerButton = screen.getByRole('button', { name: /Genero/i });
    const removeChipButton = screen.getByRole('button', { name: 'Quitar Accion' });
    expect(
      Boolean(
        triggerButton.compareDocumentPosition(removeChipButton) & Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Quitar Accion' }));
    expect(screen.queryByRole('button', { name: 'Quitar Accion' })).not.toBeInTheDocument();
    expect(screen.getByText('1 seleccionado')).toBeInTheDocument();
  });
});
