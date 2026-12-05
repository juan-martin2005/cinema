import type { CinemaRoom, CreateRoomInput, Seat } from '../domain/entities/RoomAndSeat';
import type { RoomRepositoryPort, SeatRepositoryPort } from '../domain/ports/RoomRepositoryPort';

export class ManageRoomUseCase {
  constructor(private readonly roomRepository: RoomRepositoryPort) {}

  public getAll(): Promise<CinemaRoom[]> {
    return this.roomRepository.getAll();
  }

  public getById(id: string): Promise<CinemaRoom> {
    return this.roomRepository.getById(id);
  }

  public create(input: CreateRoomInput): Promise<string> {
    return this.roomRepository.create(input);
  }

  public updateName(id: string, name: string): Promise<string> {
    return this.roomRepository.updateName(id, name.trim());
  }

  public delete(id: string): Promise<string> {
    return this.roomRepository.delete(id);
  }
}

export class GetRoomSeatsUseCase {
  constructor(private readonly seatRepository: SeatRepositoryPort) {}

  public execute(roomId: string): Promise<Seat[]> {
    return this.seatRepository.getByRoomId(roomId);
  }
}
