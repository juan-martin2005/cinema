import { type PointerEvent as ReactPointerEvent, useEffect, useRef } from 'react';

interface RoomSeatLayoutEditorProps {
  rows: number;
  cols: number;
  aisleCells: Set<string>;
  activeSeatsCount: number;
  error?: string | null;
  onToggleCell: (posX: number, posY: number) => void;
  onSetCellAisle: (posX: number, posY: number, isAisle: boolean) => void;
  onApplyCenterAisle: () => void;
  onApplySideAisles: () => void;
  onClearAisles: () => void;
}

type DragMode = 'remove' | 'restore' | null;

export function RoomSeatLayoutEditor({
  rows,
  cols,
  aisleCells,
  activeSeatsCount,
  error = null,
  onToggleCell,
  onSetCellAisle,
  onApplyCenterAisle,
  onApplySideAisles,
  onClearAisles,
}: RoomSeatLayoutEditorProps) {
  const dragModeRef = useRef<DragMode>(null);
  const handledByPointerRef = useRef(false);

  useEffect(() => {
    function stopDrag() {
      dragModeRef.current = null;
    }

    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    window.addEventListener('blur', stopDrag);
    return () => {
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
      window.removeEventListener('blur', stopDrag);
    };
  }, []);

  function handleCellPointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    posX: number,
    posY: number,
  ) {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    const isCurrentlyAisle = aisleCells.has(`${posX}-${posY}`);
    const nextMode: Exclude<DragMode, null> = isCurrentlyAisle ? 'restore' : 'remove';
    dragModeRef.current = nextMode;
    handledByPointerRef.current = true;
    onSetCellAisle(posX, posY, nextMode === 'remove');
  }

  function handleCellPointerEnter(posX: number, posY: number) {
    const mode = dragModeRef.current;
    if (!mode) {
      return;
    }
    onSetCellAisle(posX, posY, mode === 'remove');
  }

  function handleContainerPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const mode = dragModeRef.current;
    if (!mode || event.pointerType === 'mouse') {
      return;
    }
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const cellButton = target?.closest<HTMLElement>('[data-grid-cell="true"]');
    if (!cellButton) {
      return;
    }
    const posX = Number(cellButton.dataset.posX);
    const posY = Number(cellButton.dataset.posY);
    if (Number.isFinite(posX) && Number.isFinite(posY)) {
      onSetCellAisle(posX, posY, mode === 'remove');
    }
  }

  function handleCellClick(posX: number, posY: number) {
    if (handledByPointerRef.current) {
      handledByPointerRef.current = false;
      return;
    }
    onToggleCell(posX, posY);
  }

  return (
    <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <span>
          Haz clic o manten presionado y arrastra sobre la cuadricula para quitar o restaurar
          butacas.
        </span>
        <span className="tabular-nums font-semibold text-[var(--text-primary)]">
          Total butacas: {activeSeatsCount}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={cols < 3}
            onClick={onApplyCenterAisle}
            className="cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Pasillo central
          </button>
          <button
            type="button"
            disabled={cols < 5}
            onClick={onApplySideAisles}
            className="cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Pasillos laterales
          </button>
          <button
            type="button"
            onClick={onClearAisles}
            className="cursor-pointer rounded-md border border-[var(--border-subtle)] bg-transparent px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            Limpiar pasillos
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)]"
            />
            <span>Butaca activa</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded border border-dashed border-[var(--border-strong)] bg-transparent"
            />
            <span>Espacio sin asiento</span>
          </span>
        </div>
      </div>

      <div className="flex overflow-x-auto pt-1 pb-2">
        <div
          onPointerMove={handleContainerPointerMove}
          onDragStart={(e) => e.preventDefault()}
          className="m-auto inline-flex select-none flex-col gap-4 px-2"
        >
          <div className="px-[26px] text-center" data-testid="editor-screen-bar">
            <div
              className="h-2 w-full rounded-full bg-[var(--border-strong)]"
              aria-hidden="true"
            />
            <p className="mt-1.5 text-xs font-semibold tracking-widest text-[var(--text-secondary)] uppercase">
              Pantalla
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            {Array.from({ length: rows }, (_, rIdx) => {
              const rowLetter = String.fromCharCode(65 + rIdx);
              const posY = rIdx + 1;
              return (
                <div key={rowLetter} className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="w-5 shrink-0 text-center text-xs font-bold text-[var(--text-secondary)]"
                  >
                    {rowLetter}
                  </span>
                  {Array.from({ length: cols }, (__, cIdx) => {
                    const posX = cIdx + 1;
                    const isAisle = aisleCells.has(`${posX}-${posY}`);
                    return (
                      <button
                        key={`${posX}-${posY}`}
                        type="button"
                        data-grid-cell="true"
                        data-pos-x={posX}
                        data-pos-y={posY}
                        onPointerDown={(e) => handleCellPointerDown(e, posX, posY)}
                        onPointerEnter={() => handleCellPointerEnter(posX, posY)}
                        onClick={() => handleCellClick(posX, posY)}
                        aria-pressed={!isAisle}
                        aria-label={`Fila ${rowLetter}, columna ${posX}, ${isAisle ? 'pasillo vacio' : 'butaca activa'}`}
                        className={`h-8 w-8 shrink-0 cursor-pointer rounded border text-[11px] font-semibold tabular-nums transition-colors ${
                          isAisle
                            ? 'border-dashed border-[var(--border-strong)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {isAisle ? ' ' : posX}
                      </button>
                    );
                  })}
                  <span
                    aria-hidden="true"
                    className="w-5 shrink-0 text-center text-xs font-bold text-[var(--text-secondary)]"
                  >
                    {rowLetter}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-[var(--status-error-fg)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
