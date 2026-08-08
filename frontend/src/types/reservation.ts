export type ReservationStatus =
  | "REQUESTED"
  | "CONFIRMED"
  | "SEATED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export interface AvailableTable {
  id: string;
  label: string;
  capacity: number;
  locationZone: string;
}

export interface TableHold {
  holdId: string;
  expiresAt: number;
  tableId: string;
  slot: string;
}

export interface Reservation {
  id: string;
  userId: string;
  partySize: number;
  datetime: string;
  tableId: string | null;
  status: ReservationStatus;
  specialRequests: string | null;
  createdAt: string;
}

export interface LoyaltyLedgerEntry {
  id: string;
  pointsDelta: number;
  reason: string;
  createdAt: string;
}

export interface LoyaltySummary {
  points: number;
  tier: string;
  history: LoyaltyLedgerEntry[];
}
