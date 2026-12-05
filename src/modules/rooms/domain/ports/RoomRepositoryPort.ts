import type { CinemaRoom, CreateRoomInput, Seat } from '../entities/RoomAndSeat';

export interface RoomRepositoryPort {
  getAll(): Promise<CinemaRoom[]>;
  getById(id: string): Promise<CinemaRoom>;
  create(input: CreateRoomInput): Promise<string>;
  updateName(id: string, name: string): Promise<string>;
  delete(id: string): Promise<string>;
}

export interface SeatRepositoryPort {
  getByRoomId(roomId: string): Promise<Seat[]>;
}
