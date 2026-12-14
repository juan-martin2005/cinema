import { Check, Lock } from '@phosphor-icons/react';
import { useMemo, useRef } from 'react';
import type { Seat } from '@/modules/rooms/domain/entities/RoomAndSeat';

interface SeatMapGridProps {
  seats: Seat[];
  occupiedSeatLabels: string[];
  selectedSeatIds: string[];
  maxSeats: number;
  onToggleSeat: (seatId: string) => void;
  readOnly?: boolean;
}

export function SeatMapGrid({
  seats,
  occupiedSeatLabels,
  selectedSeatIds,
  maxSeats,
  onToggleSeat,
  readOnly = false,
}: SeatMapGridProps) {
  const occupiedSet = useMemo(() => new Set(occupiedSeatLabels), [occupiedSeatLabels]);
  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);
  const gridRef = useRef<HTMLDivElement>(null);

  const { rows, maxX, minX } = useMemo(() => {
    if (seats.length === 0) {
      return { rows: [] as Array<{ y: number; rowLabel: string; seatsByX: Map<number, Seat> }>, maxX: 0, minX: 1 };
    }
    let loX = Number.MAX_SAFE_INTEGER;
    let hiX = 0;
    const byY = new Map<number, Map<number, Seat>>();

    for (const seat of seats) {
      loX = Math.min(loX, seat.posX);
      hiX = Math.max(hiX, seat.posX);
      const rowMap = byY.get(seat.posY) ?? new Map<number, Seat>();
      rowMap.set(seat.posX, seat);
      byY.set(seat.posY, rowMap);
    }

    const sortedYs = Array.from(byY.keys()).sort((a, b) => a - b);
    const computedRows = sortedYs.map((y) => {
      const seatsByX = byY.get(y)!;
      const firstSeat = Array.from(seatsByX.values())[0];
      return {
        y,
        rowLabel: firstSeat?.row ?? String(y),
        seatsByX,
      };
    });

    return { rows: computedRows, maxX: hiX, minX: loX };
  }, [seats]);

  const xPositions = useMemo(() => {
    const arr: number[] = [];
    for (let x = minX; x <= maxX; x += 1) {
      arr.push(x);
    }
    return arr;
  }, [minX, maxX]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, currentX: number, currentY: number) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      return;
    }
    e.preventDefault();
    const containerEl = gridRef.current;
    if (!containerEl) return;

    const buttons = Array.from(
      containerEl.querySelectorAll<HTMLButtonElement>('button[data-seat-x][data-seat-y]'),
    );

    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;

    let best: HTMLButtonElement | null = null;
    let bestScore = Number.MAX_SAFE_INTEGER;

    for (const btn of buttons) {
      const bx = Number(btn.dataset.seatX);
      const by = Number(btn.dataset.seatY);
      if (dx !== 0 && by === currentY && (bx - currentX) * dx > 0) {
        const dist = Math.abs(bx - currentX);
        if (dist < bestScore) {
          bestScore = dist;
          best = btn;
        }
      } else if (dy !== 0 && (by - currentY) * dy > 0) {
        const dist = Math.abs(by - currentY) * 100 + Math.abs(bx - currentX);
        if (dist < bestScore) {
          bestScore = dist;
          best = btn;
        }
      }
    }

    best?.focus();
  }

  return (
    <div className="space-y-6">
      {!readOnly ? (
        <div className="flex flex-wrap items-center justify-center gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs font-medium text-[var(--text-primary)]">
          <div className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 items-center justify-center rounded border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] text-[10px]"
            >
              1
            </span>
            <span>Disponible</span>
          </div>
          <div className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 items-center justify-center rounded bg-[var(--seat-selected-bg)] text-[var(--seat-selected-fg)]"
            >
              <Check size={12} weight="bold" />
            </span>
            <span>Seleccionado</span>
          </div>
          <div className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            >
              <Lock size={12} weight="bold" />
            </span>
            <span>Ocupado</span>
          </div>
        </div>
      ) : null}

      <div
        ref={gridRef}
        role="group"
        aria-label="Mapa de butacas de la sala"
        className="flex overflow-x-auto pb-2"
      >
        <div className="m-auto inline-flex flex-col gap-5 px-2">
          <div className="px-8 text-center" data-testid="room-screen-bar">
            <div className="h-2 w-full rounded-full bg-[var(--border-strong)]" aria-hidden="true" />
            <p className="mt-2 text-xs font-semibold tracking-widest text-[var(--text-secondary)] uppercase">
              Pantalla
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {rows.map((row) => (
              <div key={row.y} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-6 shrink-0 text-center text-xs font-bold text-[var(--text-secondary)]"
                >
                  {row.rowLabel}
                </span>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {xPositions.map((x) => {
                    const seat = row.seatsByX.get(x);
                    if (!seat) {
                      return (
                        <span
                          key={`aisle-${row.y}-${x}`}
                          className={
                            readOnly
                              ? 'h-9 w-9 shrink-0 sm:h-10 sm:w-10'
                              : 'h-10 w-10 shrink-0 sm:h-11 sm:w-11'
                          }
                          aria-hidden="true"
                        />
                      );
                    }

                  const isOccupied = occupiedSet.has(seat.label);
                  const isSelected = selectedSet.has(seat.id);
                  const limitReached = !isSelected && selectedSeatIds.length >= maxSeats;

                  let stateClasses =
                    'border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]';

                  if (isOccupied) {
                    stateClasses =
                      'border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] opacity-75';
                  } else if (isSelected) {
                    stateClasses =
                      'border-2 border-[var(--seat-selected-bg)] bg-[var(--seat-selected-bg)] text-[var(--seat-selected-fg)] font-bold';
                  }

                  const stateLabel = isOccupied
                    ? 'ocupado'
                    : isSelected
                      ? 'seleccionado'
                      : 'disponible';

                  if (readOnly) {
                    return (
                      <span
                        key={seat.id}
                        aria-label={`Fila ${seat.row}, asiento ${seat.number}`}
                        title={seat.label}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] tabular-nums sm:h-10 sm:w-10"
                      >
                        {seat.number}
                      </span>
                    );
                  }

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      data-seat-x={seat.posX}
                      data-seat-y={seat.posY}
                      disabled={isOccupied}
                      aria-pressed={!isOccupied ? isSelected : undefined}
                      aria-label={`Fila ${seat.row}, asiento ${seat.number}, ${stateLabel}`}
                      title={
                        limitReached
                          ? `Limite maximo de ${maxSeats} asientos alcanzado`
                          : `${seat.label} (${stateLabel})`
                      }
                      onKeyDown={(e) => handleKeyDown(e, seat.posX, seat.posY)}
                      onClick={() => onToggleSeat(seat.id)}
                      className={`inline-flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg text-xs transition-colors sm:h-11 sm:w-11 ${stateClasses}`}
                    >
                      {isOccupied ? (
                        <Lock size={14} weight="bold" aria-hidden="true" />
                      ) : isSelected ? (
                        <>
                          <Check size={13} weight="bold" aria-hidden="true" />
                          <span className="tabular-nums text-[10px] leading-none">{seat.label}</span>
                        </>
                      ) : (
                        <span className="tabular-nums font-semibold">{seat.number}</span>
                      )}
                    </button>
                  );
                })}
              </div>
              <span
                aria-hidden="true"
                className="w-6 shrink-0 text-center text-xs font-bold text-[var(--text-secondary)]"
              >
                {row.rowLabel}
              </span>
            </div>
          ))}
          </div>
        </div>
      </div>

      {readOnly ? (
        <p className="tabular-nums text-center text-xs text-[var(--text-secondary)]">
          Total: {seats.length} butacas distribuidas en {rows.length} filas.
        </p>
      ) : (
        <p aria-live="polite" className="text-center text-xs text-[var(--text-secondary)]">
          Seleccionados: {selectedSeatIds.length} de {maxSeats} asientos permitidos.
        </p>
      )}
    </div>
  );
}
