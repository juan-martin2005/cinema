import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { RoomSeatLayoutEditor } from './RoomSeatLayoutEditor';

function EditorHarness({ rows = 9, cols = 11 }: { rows?: number; cols?: number }) {
  const [aisleCells, setAisleCells] = useState<Set<string>>(() => new Set());

  function handleToggleCell(posX: number, posY: number) {
    const key = `${posX}-${posY}`;
    setAisleCells((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function handleSetCellAisle(posX: number, posY: number, isAisle: boolean) {
    const key = `${posX}-${posY}`;
    setAisleCells((prev) => {
      if (prev.has(key) === isAisle) return prev;
      const next = new Set(prev);
      if (isAisle) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  return (
    <RoomSeatLayoutEditor
      rows={rows}
      cols={cols}
      aisleCells={aisleCells}
      activeSeatsCount={rows * cols - aisleCells.size}
      onToggleCell={handleToggleCell}
      onSetCellAisle={handleSetCellAisle}
      onApplyCenterAisle={() => {}}
      onApplySideAisles={() => {}}
      onClearAisles={() => setAisleCells(new Set())}
    />
  );
}

describe('RoomSeatLayoutEditor', () => {
  it('renders minimum 9x11 grid, removes and restores seats by pointer drag, handles keyboard/clicks, and passes axe', async () => {
    const { container } = render(<EditorHarness />);

    expect(screen.getByText('Total butacas: 99')).toBeInTheDocument();
    expect(screen.getByTestId('editor-screen-bar')).toBeInTheDocument();

    const seatA1 = screen.getByRole('button', { name: 'Fila A, columna 1, butaca activa' });
    const seatA2 = screen.getByRole('button', { name: 'Fila A, columna 2, butaca activa' });
    const seatA3 = screen.getByRole('button', { name: 'Fila A, columna 3, butaca activa' });

    fireEvent.pointerDown(seatA1, { button: 0, pointerType: 'mouse' });
    fireEvent.pointerEnter(seatA2, { pointerType: 'mouse' });
    fireEvent.pointerEnter(seatA3, { pointerType: 'mouse' });
    fireEvent.pointerUp(window);

    expect(screen.getByText('Total butacas: 96')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fila A, columna 1, pasillo vacio' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Fila A, columna 2, pasillo vacio' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Fila A, columna 3, pasillo vacio' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    const aisleA1 = screen.getByRole('button', { name: 'Fila A, columna 1, pasillo vacio' });
    const aisleA2 = screen.getByRole('button', { name: 'Fila A, columna 2, pasillo vacio' });
    fireEvent.pointerDown(aisleA1, { button: 0, pointerType: 'mouse' });
    fireEvent.pointerEnter(aisleA2, { pointerType: 'mouse' });
    fireEvent.pointerUp(window);

    expect(screen.getByText('Total butacas: 98')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fila A, columna 1, butaca activa' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const seatB1 = screen.getByRole('button', { name: 'Fila B, columna 1, butaca activa' });
    fireEvent.pointerDown(seatB1, { button: 0, pointerType: 'mouse' });
    fireEvent.pointerUp(window);
    fireEvent.click(screen.getByRole('button', { name: 'Fila B, columna 1, pasillo vacio' }));
    expect(screen.getByRole('button', { name: 'Fila B, columna 1, pasillo vacio' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    const user = userEvent.setup();
    const seatC1 = screen.getByRole('button', { name: 'Fila C, columna 1, butaca activa' });
    seatC1.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Fila C, columna 1, pasillo vacio' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
