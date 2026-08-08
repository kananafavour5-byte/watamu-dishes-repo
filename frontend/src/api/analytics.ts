import { api } from "./client";

export interface AnalyticsSummary {
  windowDays: number;
  totalRevenueKes: number;
  orderCount: number;
  averageTicketKes: number;
  revenueByDay: { day: string; revenueKes: number }[];
  topDishes: { name: string; qty: number; revenueKes: number }[];
  reservations: { total: number; completed: number; noShows: number; noShowRate: number };
}

export async function fetchAnalyticsSummary(days = 30) {
  const { data } = await api.get<AnalyticsSummary>("/analytics/summary", { params: { days } });
  return data;
}
