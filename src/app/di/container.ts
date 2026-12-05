import { env } from '@/shared/infrastructure/config/env';
import { AxiosHttpClient } from '@/shared/infrastructure/http/AxiosHttpClient';
import { BrowserTokenStorage } from '@/shared/infrastructure/storage/BrowserTokenStorage';
import { useToastStore } from '@/shared/presentation/stores/toastStore';
import {
  ExchangeOAuthCodeUseCase,
  LinkOAuthCodeUseCase,
  LoginUseCase,
  LogoutUseCase,
  RegisterUseCase,
  ResendCodeUseCase,
  VerifyEmailUseCase,
} from '@/modules/auth/application/AuthUseCases';
import { HttpAuthRepository } from '@/modules/auth/infrastructure/HttpAuthRepository';
import { useAuthStore } from '@/modules/auth/presentation/stores/authStore';
import {
  AdminBookingUseCases,
  CancelBookingUseCase,
  CreateBookingUseCase,
  GetBookingDetailUseCase,
  GetMyBookingsUseCase,
  GetOccupiedSeatsUseCase,
} from '@/modules/bookings/application/BookingUseCases';
import { HttpBookingRepository } from '@/modules/bookings/infrastructure/HttpBookingRepository';
import {
  GetCinemaByIdUseCase,
  GetCinemasUseCase,
  ManageFormatUseCase,
  SaveCinemaUseCase,
  SearchCinemasUseCase,
} from '@/modules/cinemas/application/CinemaUseCases';
import {
  HttpCinemaRepository,
  HttpFormatRepository,
} from '@/modules/cinemas/infrastructure/HttpCinemaRepository';
import {
  GetMovieDetailUseCase,
  SaveMovieUseCase,
  SearchMoviesUseCase,
} from '@/modules/movies/application/MovieUseCases';
import { HttpMovieRepository } from '@/modules/movies/infrastructure/HttpMovieRepository';
import { StartBookingCheckoutUseCase } from '@/modules/payments/application/StartBookingCheckoutUseCase';
import { HttpPaymentGateway } from '@/modules/payments/infrastructure/HttpPaymentGateway';
import { GetRoomSeatsUseCase, ManageRoomUseCase } from '@/modules/rooms/application/RoomUseCases';
import {
  HttpRoomRepository,
  HttpSeatRepository,
} from '@/modules/rooms/infrastructure/HttpRoomRepository';
import { GetShowTimeUseCase, ManageShowTimeUseCase } from '@/modules/showtimes/application/ShowTimeUseCases';
import { HttpShowTimeRepository } from '@/modules/showtimes/infrastructure/HttpShowTimeRepository';
import {
  ChangePasswordUseCase,
  CreateAdminUserUseCase,
  GetUsersUseCase,
  ToggleUserStatusUseCase,
} from '@/modules/users/application/UserUseCases';
import { HttpUserRepository } from '@/modules/users/infrastructure/HttpUserRepository';

const tokenStorage = new BrowserTokenStorage();

// Hydrate initial session synchronously before React mounts
useAuthStore.getState().hydrateFromToken(tokenStorage.getAccessToken());

const httpClient = new AxiosHttpClient({
  baseUrl: env.apiBaseUrl,
  tokenStorage,
  onTokensRefreshed: (tokens) => {
    useAuthStore.getState().setSessionTokens(tokens);
  },
  onSessionExpired: () => {
    useAuthStore.getState().clearSession();
    useToastStore.getState().pushToast({
      variant: 'warning',
      title: 'Sesion cerrada',
      description: 'Tu sesion ha expirado. Inicia sesion nuevamente para continuar.',
    });
  },
});

const authRepository = new HttpAuthRepository(httpClient);
const userRepository = new HttpUserRepository(httpClient);
const movieRepository = new HttpMovieRepository(httpClient);
const cinemaRepository = new HttpCinemaRepository(httpClient);
const formatRepository = new HttpFormatRepository(httpClient);
const roomRepository = new HttpRoomRepository(httpClient);
const seatRepository = new HttpSeatRepository(httpClient);
const showTimeRepository = new HttpShowTimeRepository(httpClient);
const bookingRepository = new HttpBookingRepository(httpClient);
const paymentGateway = new HttpPaymentGateway(httpClient);

export const container = {
  tokenStorage,
  auth: {
    login: new LoginUseCase(authRepository, tokenStorage),
    register: new RegisterUseCase(authRepository),
    verifyEmail: new VerifyEmailUseCase(authRepository),
    resendCode: new ResendCodeUseCase(authRepository),
    logout: new LogoutUseCase(authRepository, tokenStorage),
    exchangeOAuth: new ExchangeOAuthCodeUseCase(authRepository, tokenStorage),
    linkOAuth: new LinkOAuthCodeUseCase(authRepository, tokenStorage),
  },
  users: {
    changePassword: new ChangePasswordUseCase(userRepository, tokenStorage),
    getAll: new GetUsersUseCase(userRepository),
    createAdmin: new CreateAdminUserUseCase(userRepository),
    toggleStatus: new ToggleUserStatusUseCase(userRepository),
  },
  movies: {
    search: new SearchMoviesUseCase(movieRepository),
    getDetail: new GetMovieDetailUseCase(movieRepository),
    save: new SaveMovieUseCase(movieRepository),
  },
  cinemas: {
    getAll: new GetCinemasUseCase(cinemaRepository),
    search: new SearchCinemasUseCase(cinemaRepository),
    getById: new GetCinemaByIdUseCase(cinemaRepository),
    save: new SaveCinemaUseCase(cinemaRepository),
  },
  formats: {
    manage: new ManageFormatUseCase(formatRepository),
  },
  rooms: {
    manage: new ManageRoomUseCase(roomRepository),
    getSeats: new GetRoomSeatsUseCase(seatRepository),
  },
  showtimes: {
    get: new GetShowTimeUseCase(showTimeRepository),
    manage: new ManageShowTimeUseCase(showTimeRepository),
  },
  bookings: {
    create: new CreateBookingUseCase(bookingRepository),
    getMine: new GetMyBookingsUseCase(bookingRepository),
    getDetail: new GetBookingDetailUseCase(bookingRepository),
    getOccupiedSeats: new GetOccupiedSeatsUseCase(bookingRepository),
    cancel: new CancelBookingUseCase(bookingRepository),
    admin: new AdminBookingUseCases(bookingRepository),
  },
  payments: {
    startCheckout: new StartBookingCheckoutUseCase(paymentGateway),
  },
} as const;
