import type { Format } from '@/modules/cinemas/domain/entities/Cinema';
import type { CinemaRoom } from '@/modules/rooms/domain/entities/RoomAndSeat';

export interface ShowTime {
  id: string;
  room: CinemaRoom;
  startTime: string;
  endTime: string;
  format: Format | null;
}

export interface SaveShowTimeInput {
  movieId: string;
  cinemaRoomId: string;
  formatId: number;
  startTime: string;
}
