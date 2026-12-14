import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { ImageZoomModal } from './ImageZoomModal';

describe('ImageZoomModal', () => {
  it('renders from originRect, cycles zoom levels and reset cleanly, and passes axe', async () => {
    const onOpenChange = vi.fn();

    render(
      <ImageZoomModal
        open
        onOpenChange={onOpenChange}
        src="https://example.com/poster.jpg"
        alt="Poster ampliado"
        caption="poster.jpg"
        originRect={{ left: 100, top: 200, width: 120, height: 40 }}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByAltText('Poster ampliado')).toBeInTheDocument();

    const results = await axe.run(document.body);
    expect(results.violations).toEqual([]);

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Acercar imagen' }));
    expect(screen.getByText('125%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Acercar imagen' }));
    expect(screen.getByText('150%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Restablecer' }));
    expect(screen.getByText('100%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar vista ampliada' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
