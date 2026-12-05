export interface Format {
  id: number;
  name: string;
  price: number;
}

export interface Cinema {
  id: string;
  name: string;
  img: string | null;
  address: string;
  secondAddress: string | null;
  city: string;
  latitude: number | null;
  longitude: number | null;
  formats: Format[];
  roomQuantity: number;
  description: string | null;
}

export interface SaveCinemaInput {
  name: string;
  img?: string | null;
  address: string;
  secondAddress?: string | null;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  formatIds: number[];
  roomQuantity: number;
  description?: string | null;
}

export interface SaveFormatInput {
  name: string;
  price: number;
}
