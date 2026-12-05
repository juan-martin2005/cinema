import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PencilSimple, Plus } from '@phosphor-icons/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { container } from '@/app/di/container';
import type { Movie } from '@/modules/movies/domain/entities/Movie';
import { AppError } from '@/shared/domain/errors/AppError';
import { Badge } from '@/shared/presentation/components/Badge';
import { Button } from '@/shared/presentation/components/Button';
import { Card } from '@/shared/presentation/components/Card';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/shared/presentation/components/DataStateView';
import { Input } from '@/shared/presentation/components/Input';
import { ModalDialog } from '@/shared/presentation/components/ModalDialog';
import { Pagination } from '@/shared/presentation/components/Pagination';
import { Textarea } from '@/shared/presentation/components/Textarea';
import { useToastStore } from '@/shared/presentation/stores/toastStore';

const movieSchema = z.object({
  title: z.string().trim().min(1, 'El titulo es obligatorio.'),
  description: z.string().trim().min(1, 'La descripcion es obligatoria.'),
  classification: z.string().trim().min(1, 'La clasificacion es obligatoria.'),
  duration: z
    .number({ message: 'Ingresa una duracion valida en minutos.' })
    .int('La duracion debe ser un numero entero.')
    .positive('La duracion debe ser mayor a 0 minutos.'),
  genre: z.string().trim().min(1, 'El genero es obligatorio.'),
  isNewRelease: z.boolean(),
  isPreSale: z.boolean(),
  openingDate: z.string().optional(),
});

type MovieFormValues = z.infer<typeof movieSchema>;

function toInputDateTime(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 16);
}

export function AdminMoviesPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);

  const [page, setPage] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const moviesQuery = useQuery({
    queryKey: ['admin-movies', page],
    queryFn: () => container.movies.search.execute({ page, size: 12 }),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MovieFormValues>({
    resolver: zodResolver(movieSchema),
    defaultValues: {
      title: '',
      description: '',
      classification: 'ATP',
      duration: 120,
      genre: '',
      isNewRelease: false,
      isPreSale: false,
      openingDate: '',
    },
  });

  function openCreate() {
    setEditingMovie(null);
    setPosterFile(null);
    setFormError(null);
    reset({
      title: '',
      description: '',
      classification: 'ATP',
      duration: 120,
      genre: '',
      isNewRelease: false,
      isPreSale: false,
      openingDate: '',
    });
    setModalOpen(true);
  }

  function openEdit(movie: Movie) {
    setEditingMovie(movie);
    setPosterFile(null);
    setFormError(null);
    reset({
      title: movie.title,
      description: movie.description,
      classification: movie.classification,
      duration: movie.durationMinutes,
      genre: movie.genre,
      isNewRelease: movie.isNewRelease,
      isPreSale: movie.isPreSale,
      openingDate: toInputDateTime(movie.openingDate),
    });
    setModalOpen(true);
  }

  async function onSubmit(values: MovieFormValues) {
    setFormError(null);
    const openingDate =
      values.openingDate && values.openingDate.trim()
        ? `${values.openingDate.trim()}:00`
        : null;

    try {
      const msg = editingMovie
        ? await container.movies.save.update(editingMovie.id, {
            ...values,
            openingDate,
            posterFile,
          })
        : await container.movies.save.create({
            ...values,
            openingDate,
            posterFile,
          });

      await queryClient.invalidateQueries({ queryKey: ['admin-movies'] });
      await queryClient.invalidateQueries({ queryKey: ['movies'] });
      pushToast({ variant: 'success', title: 'Pelicula guardada', description: msg });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof AppError ? err.message : 'No pudimos guardar la pelicula.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Peliculas</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Crea y actualiza peliculas con su poster (maximo 5 MB).
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} aria-hidden="true" />
          <span>Nueva pelicula</span>
        </Button>
      </div>

      {moviesQuery.isPending ? <LoadingState label="Cargando peliculas..." /> : null}
      {moviesQuery.isError ? (
        <ErrorState
          message={
            moviesQuery.error instanceof AppError
              ? moviesQuery.error.message
              : 'Error cargando peliculas.'
          }
          onRetry={() => void moviesQuery.refetch()}
        />
      ) : null}

      {moviesQuery.isSuccess && moviesQuery.data.items.length === 0 ? (
        <EmptyState
          title="No hay peliculas registradas"
          description="Crea la primera pelicula para comenzar a programar funciones."
        />
      ) : null}

      {moviesQuery.isSuccess && moviesQuery.data.items.length > 0 ? (
        <>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Titulo</th>
                    <th className="px-4 py-3">Genero</th>
                    <th className="px-4 py-3">Clasificacion</th>
                    <th className="px-4 py-3">Duracion</th>
                    <th className="px-4 py-3">Etiquetas</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {moviesQuery.data.items.map((movie) => (
                    <tr key={movie.id}>
                      <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">
                        {movie.title}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{movie.genre}</td>
                      <td className="px-4 py-3">{movie.classification}</td>
                      <td className="tabular-nums px-4 py-3">{movie.durationMinutes} min</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {movie.isNewRelease ? <Badge tone="accent">Estreno</Badge> : null}
                          {movie.isPreSale ? <Badge tone="warning">Preventa</Badge> : null}
                          {!movie.isNewRelease && !movie.isPreSale ? (
                            <Badge tone="neutral">Regular</Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="secondary" size="sm" onClick={() => openEdit(movie)}>
                          <PencilSimple size={15} aria-hidden="true" />
                          <span>Editar</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Pagination
            page={moviesQuery.data.page}
            totalPages={moviesQuery.data.totalPages}
            onPageChange={setPage}
          />
        </>
      ) : null}

      <ModalDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingMovie ? `Editar: ${editingMovie.title}` : 'Crear pelicula'}
        maxWidthClass="max-w-2xl"
      >
        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[var(--status-error-fg)]/40 bg-[var(--status-error-bg)] p-3 text-sm font-medium text-[var(--status-error-fg)]"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input label="Titulo" required error={errors.title?.message} {...register('title')} />
          <Textarea
            label="Sinopsis"
            required
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Clasificacion"
              required
              placeholder="ATP, +14, +18"
              error={errors.classification?.message}
              {...register('classification')}
            />
            <Input
              label="Duracion (min)"
              type="number"
              required
              error={errors.duration?.message}
              {...register('duration', { valueAsNumber: true })}
            />
            <Input label="Genero" required error={errors.genre?.message} {...register('genre')} />
          </div>

          <Input
            label="Fecha de estreno (opcional)"
            type="datetime-local"
            error={errors.openingDate?.message}
            {...register('openingDate')}
          />

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="h-4 w-4" {...register('isNewRelease')} />
              <span>Marcar como estreno</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="h-4 w-4" {...register('isPreSale')} />
              <span>Disponible en preventa</span>
            </label>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="movie-poster-input" className="text-sm font-medium text-[var(--text-primary)]">
              Poster {editingMovie ? '(opcional al actualizar)' : '(obligatorio, max. 5 MB)'}
            </label>
            <input
              id="movie-poster-input"
              type="file"
              accept="image/*"
              onChange={(e) => setPosterFile(e.target.files?.[0] ?? null)}
              className="block w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSubmitting} loadingLabel="Guardando...">
              {editingMovie ? 'Guardar cambios' : 'Crear pelicula'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
