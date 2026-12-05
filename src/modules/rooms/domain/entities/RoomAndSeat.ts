export interface CinemaRoom {
  id: string;
  name: string;
  cinemaId: string;
  formats: string[];
  languages: string[];
}

export interface Seat {
  id: string;
  row: string;
  number: number;
  posX: number;
  posY: number;
  label: string;
}

export interface CreateSeatInput {
  rowLetter: string;
  number: number;
  posX: number;
  posY: number;
}

export interface CreateRoomInput {
  cinemaId: string;
  name: string;
  seats: CreateSeatInput[];
}
