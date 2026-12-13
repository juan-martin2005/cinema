import { useEffect } from 'react';

const EXACT_TITLES: Record<string, string> = {
  '/': 'Cartelera | Cinema',
  '/cinemas': 'Complejos y formatos | Cinema',
  '/bookings': 'Mis reservas | Cinema',
  '/account/security': 'Seguridad de cuenta | Cinema',
  '/auth/login': 'Iniciar sesion | Cinema',
  '/auth/register': 'Crear cuenta | Cinema',
  '/auth/verify-email': 'Verificar correo | Cinema',
  '/auth/callback': 'Acceso externo | Cinema',
  '/payment/success': 'Confirmacion de pago | Cinema',
  '/payment/cancel': 'Pago cancelado | Cinema',
  '/admin': 'Panel administrativo | Cinema',
  '/admin/movies': 'Peliculas | Admin Cinema',
  '/admin/cinemas': 'Cines | Admin Cinema',
  '/admin/formats': 'Formatos | Admin Cinema',
  '/admin/rooms': 'Salas y butacas | Admin Cinema',
  '/admin/showtimes': 'Funciones | Admin Cinema',
  '/admin/bookings': 'Reservas | Admin Cinema',
  '/admin/users': 'Usuarios | Admin Cinema',
};

function resolveTitle(pathname: string): string {
  const exact = EXACT_TITLES[pathname];
  if (exact) return exact;
  if (pathname.startsWith('/movies/')) return 'Detalle de pelicula | Cinema';
  if (pathname.startsWith('/showtimes/') && pathname.endsWith('/seats')) {
    return 'Seleccion de butacas | Cinema';
  }
  if (pathname.startsWith('/bookings/')) return 'Detalle de reserva | Cinema';
  if (pathname.startsWith('/admin')) return 'Administracion | Cinema';
  return 'Cinema | Cartelera y Reservas';
}

export function useRouteDocumentTitle(pathname: string): void {
  useEffect(() => {
    document.title = resolveTitle(pathname);
  }, [pathname]);
}
