import { Link } from 'react-router';
import { Card } from '@/shared/presentation/components/Card';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-10">
      <Card className="space-y-4 p-8 text-center">
        <p className="tabular-nums text-xs font-semibold tracking-widest text-[var(--accent-text)] uppercase">
          Error 404
        </p>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Pagina no encontrada
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          La ruta solicitada no existe o cambio de ubicacion.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Volver a cartelera
          </Link>
        </div>
      </Card>
    </div>
  );
}
