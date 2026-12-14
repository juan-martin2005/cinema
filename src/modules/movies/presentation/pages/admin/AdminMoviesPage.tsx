import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MagnifyingGlassPlus, PencilSimple, Plus, UploadSimple } from '@phosphor-icons/react';
import { type MouseEvent as ReactMouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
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
import {
  ImageZoomModal,
  type ImageZoomOriginRect,
} from '@/shared/presentation/components/ImageZoomModal';
import { Input } from '@/shared/presentation/components/Input';
import { ModalDialog } from '@/shared/presentation/components/ModalDialog';
import { MultiSelectChips } from '@/shared/presentation/components/MultiSelectChips';
import { Pagination } from '@/shared/presentation/components/Pagination';
import { PosterImage } from '@/shared/presentation/components/PosterImage';
import { Select } from '@/shared/presentation/components/Select';
import { Textarea } from '@/shared/presentation/components/Textarea';
import { useDebouncedValue } from '@/shared/presentation/hooks/useDebouncedValue';
import { useToastStore } from '@/shared/presentation/stores/toastStore';

const MAX_POSTER_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

const CLASSIFICATION_OPTIONS = [
  { value: 'ATP', label: 'ATP (Apta para todo publico)' },
  { value: '+14', label: '+14 (Mayores de 14 anos)' },
  { value: '+18', label: '+18 (Mayores de 18 anos)' },
] as const;

const BASE_GENRE_OPTIONS = [
  'Accion',
  'Animacion',
  'Aventura',
  'Ciencia Ficcion',
  'Clasico',
  'Comedia',
  'Crimen',
  'Documental',
  'Drama',
  'Epico',
  'Familiar',
  'Fantasia',
  'Historia',
  'Misterio',
  'Musical',
  'Romance',
  'Superheroes',
  'Suspenso',
  'Terror',
] as const;

const movieSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'El titulo es obligatorio.')
    .max(255, 'El titulo no puede superar los 255 caracteres.'),
  description: z
    .string()
    .trim()
    .min(10, 'La sinopsis debe tener al menos 10 caracteres.')
    .max(255, 'La sinopsis no puede superar los 255 caracteres.'),
  classification: z
    .string()
    .trim()
    .min(1, 'Selecciona una clasificacion.')
    .max(255, 'La clasificacion no puede superar los 255 caracteres.'),
  duration: z
    .number({ message: 'Ingresa una duracion valida en minutos.' })
    .int('La duracion debe ser un numero entero.')
    .min(1, 'La duracion debe ser mayor a 0 minutos.')
    .max(600, 'La duracion no puede superar los 600 minutos.'),
  genres: z
    .array(z.string().trim().min(1))
    .min(1, 'Selecciona al menos un genero.')
    .refine(
      (items) => items.join(' / ').length <= 255,
      'La combinacion de generos no puede superar los 255 caracteres.',
    ),
  isNewRelease: z.boolean(),
  isPreSale: z.boolean(),
  openingDate: z.string().optional(),
});

type MovieFormValues = z.infer<typeof movieSchema>;
type ReleaseTagFilter = 'all' | 'new' | 'presale' | 'regular';

function toInputDateTime(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 16);
}

function parseGenreList(raw: string): string[] {
  const tokens = raw
    .split(/\s*[/,]\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  return Array.from(new Set(tokens));
}

function validatePosterFile(file: File | null, isRequired: boolean): string | null {
  if (!file) {
    return isRequired ? 'Selecciona una imagen para el poster.' : null;
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Formato no permitido. Usa una imagen JPG, PNG, WebP o AVIF.';
  }
  if (file.size > MAX_POSTER_BYTES) {
    return 'La imagen supera el limite permitido de 5 MB.';
  }
  return null;
}

export function AdminMoviesPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.pushToast);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [page, setPage] = useState(0);
  const [titleFilter, setTitleFilter] = useState('');
  const [genreFilter, setGenreFilter] = useState('');
  const [tagFilter, setTagFilter] = useState<ReleaseTagFilter>('all');
  const debouncedTitle = useDebouncedValue(titleFilter, 300);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterError, setPosterError] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomOriginRect, setZoomOriginRect] = useState<ImageZoomOriginRect | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const genresCatalogQuery = useQuery({
    queryKey: ['movies', 'genres-catalog'],
    queryFn: () => container.movies.search.execute({ page: 0, size: 100 }),
    staleTime: 5 * 60_000,
  });

  const availableFilterGenres = useMemo(() => {
    const set = new Set<string>();
    for (const movie of genresCatalogQuery.data?.items ?? []) {
      if (movie.genre.trim()) set.add(movie.genre.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [genresCatalogQuery.data?.items]);

  const genreChipOptions = useMemo(() => {
    const byLower = new Map<string, string>();
    for (const base of BASE_GENRE_OPTIONS) {
      byLower.set(base.toLowerCase(), base);
    }
    for (const movie of genresCatalogQuery.data?.items ?? []) {
      for (const token of parseGenreList(movie.genre)) {
        const key = token.toLowerCase();
        if (!byLower.has(key)) {
          byLower.set(key, token);
        }
      }
    }
    return Array.from(byLower.values()).sort((a, b) => a.localeCompare(b, 'es'));
  }, [genresCatalogQuery.data?.items]);

  const classificationOptions = useMemo(() => {
    const list: Array<{ value: string; label: string }> = [...CLASSIFICATION_OPTIONS];
    if (
      editingMovie?.classification &&
      !list.some((opt) => opt.value === editingMovie.classification)
    ) {
      list.push({
        value: editingMovie.classification,
        label: editingMovie.classification,
      });
    }
    return list;
  }, [editingMovie]);

  const moviesQuery = useQuery({
    queryKey: ['admin-movies', page, debouncedTitle, genreFilter],
    queryFn: () =>
      container.movies.search.execute({
        page,
        size: 12,
        title: debouncedTitle,
        genre: genreFilter || undefined,
      }),
  });

  const visibleMovies = useMemo(() => {
    const items = moviesQuery.data?.items ?? [];
    if (tagFilter === 'new') return items.filter((m) => m.isNewRelease);
    if (tagFilter === 'presale') return items.filter((m) => m.isPreSale);
    if (tagFilter === 'regular') return items.filter((m) => !m.isNewRelease && !m.isPreSale);
    return items;
  }, [moviesQuery.data?.items, tagFilter]);

  const posterObjectUrl = useMemo(
    () => (posterFile ? URL.createObjectURL(posterFile) : null),
    [posterFile],
  );

  useEffect(() => {
    return () => {
      if (posterObjectUrl) {
        URL.revokeObjectURL(posterObjectUrl);
      }
    };
  }, [posterObjectUrl]);

  const previewUrl = posterObjectUrl ?? editingMovie?.posterUrl ?? null;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<MovieFormValues>({
    resolver: zodResolver(movieSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      title: '',
      description: '',
      classification: 'ATP',
      duration: 120,
      genres: [],
      isNewRelease: false,
      isPreSale: false,
      openingDate: '',
    },
  });

  const descriptionValue = useWatch({ control, name: 'description', defaultValue: '' });
  const genresValue = useWatch({ control, name: 'genres', defaultValue: [] });

  function resetFileInput() {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function openPosterZoom(event: ReactMouseEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setZoomOriginRect({
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    });
    setZoomOpen(true);
  }

  function openCreate() {
    setEditingMovie(null);
    setPosterFile(null);
    setPosterError(null);
    setZoomOpen(false);
    setZoomOriginRect(null);
    setFormError(null);
    resetFileInput();
    reset({
      title: '',
      description: '',
      classification: 'ATP',
      duration: 120,
      genres: [],
      isNewRelease: false,
      isPreSale: false,
      openingDate: '',
    });
    setModalOpen(true);
  }

  function openEdit(movie: Movie) {
    setEditingMovie(movie);
    setPosterFile(null);
    setPosterError(null);
    setZoomOpen(false);
    setZoomOriginRect(null);
    setFormError(null);
    resetFileInput();
    reset({
      title: movie.title,
      description: movie.description,
      classification: movie.classification,
      duration: movie.durationMinutes,
      genres: parseGenreList(movie.genre),
      isNewRelease: movie.isNewRelease,
      isPreSale: movie.isPreSale,
      openingDate: toInputDateTime(movie.openingDate),
    });
    setModalOpen(true);
  }

  function handlePosterChange(file: File | null) {
    const fileErr = validatePosterFile(file, !editingMovie);
    if (fileErr) {
      setPosterFile(null);
      setPosterError(fileErr);
      resetFileInput();
      return;
    }
    setPosterFile(file);
    setPosterError(null);
  }

  async function onSubmit(values: MovieFormValues) {
    setFormError(null);
    const fileValidationError = validatePosterFile(posterFile, !editingMovie);
    if (fileValidationError) {
      setPosterError(fileValidationError);
      return;
    }
    setPosterError(null);

    const openingDate =
      values.openingDate && values.openingDate.trim()
        ? `${values.openingDate.trim()}:00`
        : null;

    const payload = {
      title: values.title,
      description: values.description,
      classification: values.classification,
      duration: values.duration,
      genre: values.genres.join(' / '),
      isNewRelease: values.isNewRelease,
      isPreSale: values.isPreSale,
      openingDate,
      posterFile,
    };

    try {
      const msg = editingMovie
        ? await container.movies.save.update(editingMovie.id, payload)
        : await container.movies.save.create(payload);

      await queryClient.invalidateQueries({ queryKey: ['admin-movies'] });
      await queryClient.invalidateQueries({ queryKey: ['movies'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-summary-movies'] });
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
            Crea y actualiza las peliculas del catalogo.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} aria-hidden="true" />
          <span>Nueva pelicula</span>
        </Button>
      </div>

      <Card className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
        <Input
          label="Buscar por titulo"
          placeholder="Ejemplo: Oppenheimer..."
          value={titleFilter}
          onChange={(e) => {
            setTitleFilter(e.target.value);
            setPage(0);
          }}
        />
        <Select
          label="Filtrar por genero"
          value={genreFilter}
          onChange={(e) => {
            setGenreFilter(e.target.value);
            setPage(0);
          }}
        >
          <option value="">Todos los generos</option>
          {availableFilterGenres.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </Select>
        <Select
          label="Etiqueta en pagina actual"
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value as ReleaseTagFilter)}
        >
          <option value="all">Todas</option>
          <option value="new">Estreno</option>
          <option value="presale">Preventa</option>
          <option value="regular">Regular</option>
        </Select>
      </Card>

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

      {moviesQuery.isSuccess && visibleMovies.length === 0 ? (
        <EmptyState
          title="No hay peliculas con esos criterios"
          description="Ajusta la busqueda o crea una nueva pelicula."
          action={
            titleFilter || genreFilter || tagFilter !== 'all' ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setTitleFilter('');
                  setGenreFilter('');
                  setTagFilter('all');
                  setPage(0);
                }}
              >
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {moviesQuery.isSuccess && visibleMovies.length > 0 ? (
        <>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Pelicula</th>
                    <th className="px-4 py-3">Genero</th>
                    <th className="px-4 py-3">Clasificacion</th>
                    <th className="px-4 py-3">Duracion</th>
                    <th className="px-4 py-3">Etiquetas</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {visibleMovies.map((movie) => (
                    <tr key={movie.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-14 w-10 shrink-0 overflow-hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                            <PosterImage
                              src={movie.posterUrl}
                              alt={`Poster de ${movie.title}`}
                              title={movie.title}
                              width={40}
                              height={56}
                            />
                          </div>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {movie.title}
                          </span>
                        </div>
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
            hint={`${descriptionValue.trim().length}/255 caracteres`}
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Clasificacion"
              required
              error={errors.classification?.message}
              {...register('classification')}
            >
              {classificationOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>

            <Input
              label="Duracion (min)"
              type="number"
              min={1}
              max={600}
              required
              error={errors.duration?.message}
              {...register('duration', { valueAsNumber: true })}
            />
          </div>

          <MultiSelectChips
            label="Genero"
            required
            options={genreChipOptions}
            value={genresValue}
            onChange={(next) => setValue('genres', next, { shouldValidate: true, shouldTouch: true })}
            placeholder="Seleccionar generos"
            searchPlaceholder="Buscar genero..."
            error={errors.genres?.message}
          />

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

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex flex-1 flex-col gap-2">
              <label
                htmlFor="movie-poster-input"
                className="text-sm font-medium text-[var(--text-primary)]"
              >
                Poster
                {!editingMovie ? (
                  <span className="ml-1 text-[var(--accent-text)]" aria-hidden="true">
                    *
                  </span>
                ) : null}
              </label>

              <input
                ref={fileInputRef}
                id="movie-poster-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                aria-invalid={posterError ? 'true' : undefined}
                aria-describedby={posterError ? 'movie-poster-error' : undefined}
                onChange={(e) => handlePosterChange(e.target.files?.[0] ?? null)}
                className="sr-only"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadSimple size={16} aria-hidden="true" />
                  <span>Seleccionar archivo</span>
                </Button>

                {posterFile && previewUrl ? (
                  <button
                    type="button"
                    onClick={openPosterZoom}
                    aria-label={`Ampliar archivo ${posterFile.name}`}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <MagnifyingGlassPlus size={15} aria-hidden="true" />
                    <span className="max-w-[220px] truncate">{posterFile.name}</span>
                  </button>
                ) : null}
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                Formatos soportados: JPG, PNG, WebP o AVIF (Max. 5MB)
              </p>

              {posterError ? (
                <p
                  id="movie-poster-error"
                  role="alert"
                  className="text-xs font-medium text-[var(--status-error-fg)]"
                >
                  {posterError}
                </p>
              ) : null}
            </div>

            {previewUrl ? (
              <button
                type="button"
                onClick={openPosterZoom}
                aria-label="Ampliar vista previa del poster"
                className="group relative h-28 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] transition-colors hover:border-[var(--accent-primary)]"
              >
                <img
                  src={previewUrl}
                  alt="Vista previa del poster"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-1 bottom-1 inline-flex h-6 w-6 items-center justify-center rounded-md bg-black/70 text-white"
                >
                  <MagnifyingGlassPlus size={14} />
                </span>
              </button>
            ) : null}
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

      <ImageZoomModal
        open={zoomOpen && Boolean(previewUrl)}
        onOpenChange={setZoomOpen}
        src={previewUrl}
        originRect={zoomOriginRect}
        alt={
          editingMovie
            ? `Poster de ${editingMovie.title}`
            : 'Vista previa ampliada del poster seleccionado'
        }
        caption={posterFile?.name ?? editingMovie?.title ?? 'Vista previa del poster'}
      />
    </div>
  );
}
