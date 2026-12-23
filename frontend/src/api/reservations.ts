import { api } from "./client";
import type { AvailableTable, TableHold, Reservation, LoyaltySummary } from "../types/reservation";

export async function checkAvailability(datetime: string, partySize: number) {
  const { data } = await api.get<AvailableTable[]>("/reservations/availability", {
    params: { datetime, partySize },
  });
  return data;
}

export async function holdTable(tableId: string, datetime: string) {
  const { data } = await api.post<TableHold>("/reservations/hold", { tableId, datetime });
  return data;
}

export async function releaseTableHold(hold: TableHold) {
  await api.post("/reservations/hold/release", {
    tableId: hold.tableId,
    datetime: hold.slot,
    holdId: hold.holdId,
  });
}

export async function createReservation(input: {
  tableId: string;
  datetime: string;
  holdId: string;
  partySize: number;
  specialRequests?: string;
  phone: string;
}) {
  const { data } = await api.post<Reservation>("/reservations", input);
  return data;
}

export async function fetchReservations() {
  const { data } = await api.get<Reservation[]>("/reservations");
  return data;
}

export async function updateReservationStatus(id: string, status: Reservation["status"]) {
  const { data } = await api.patch<Reservation>(`/reservations/${id}/status`, { status });
  return data;
}

export async function fetchLoyalty() {
  const { data } = await api.get<LoyaltySummary>("/loyalty/me");
  return data;
}
