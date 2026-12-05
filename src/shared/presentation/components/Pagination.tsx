import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { Button } from './Button';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav aria-label="Paginacion" className="mt-8 flex items-center justify-center gap-3">
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 0}
        onClick={() => onPageChange(page - 1)}
      >
        <CaretLeft size={16} aria-hidden="true" />
        <span>Anterior</span>
      </Button>
      <span className="tabular-nums text-sm font-medium text-[var(--text-secondary)]">
        Pagina {page + 1} de {totalPages}
      </span>
      <Button
        variant="secondary"
        size="sm"
        disabled={page + 1 >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        <span>Siguiente</span>
        <CaretRight size={16} aria-hidden="true" />
      </Button>
    </nav>
  );
}
