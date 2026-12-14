import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { SeatMapGrid } from './SeatMapGrid';

const sampleSeats = [
  { id: 's1', row: 'A', number: 1, posX: 1, posY: 1, label: 'A1' },
  { id: 's2', row: 'A', number: 2, posX: 2, posY: 1, label: 'A2' },
  { id: 's3', row: 'B', number: 1, posX: 1, posY: 2, label: 'B1' },
];

describe('SeatMapGrid', () => {
  it('renders available, selected and occupied seats with accessible labels and passes axe', async () => {
    const onToggle = vi.fn();
    const { container } = render(
      <SeatMapGrid
        seats={sampleSeats}
        occupiedSeatLabels={['A2']}
        selectedSeatIds={['s1']}
        maxSeats={10}
        onToggleSeat={onToggle}
      />,
    );

    const selectedSeat = screen.getByRole('button', { name: /Fila A, asiento 1, seleccionado/i });
    const occupiedSeat = screen.getByRole('button', { name: /Fila A, asiento 2, ocupado/i });
    const freeSeat = screen.getByRole('button', { name: /Fila B, asiento 1, disponible/i });

    expect(selectedSeat).toHaveAttribute('aria-pressed', 'true');
    expect(occupiedSeat).toBeDisabled();
    expect(freeSeat).toHaveAttribute('aria-pressed', 'false');

    const user = userEvent.setup();
    await user.click(freeSeat);
    expect(onToggle).toHaveBeenCalledWith('s3');

    const seatGroup = screen.getByRole('group', { name: 'Mapa de butacas de la sala' });
    const screenBar = screen.getByTestId('room-screen-bar');
    expect(seatGroup).toContainElement(screenBar);

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });
});
