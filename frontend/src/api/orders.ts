import { api } from "./client";
import type { Order, CreateOrderResponse, OrderLineItem } from "../types/order";

export async function createOrder(input: {
  items: Pick<OrderLineItem, "menuItemId" | "qty" | "modifiers">[];
  fulfillmentType: Order["fulfillmentType"];
  phone: string;
}) {
  const { data } = await api.post<CreateOrderResponse>("/orders", input);
  return data;
}

export async function fetchOrders() {
  const { data } = await api.get<Order[]>("/orders");
  return data;
}

export async function fetchOrder(id: string) {
  const { data } = await api.get<Order>(`/orders/${id}`);
  return data;
}

export async function advanceOrder(id: string) {
  const { data } = await api.patch<Order>(`/orders/${id}/advance`);
  return data;
}

export async function cancelOrder(id: string) {
  const { data } = await api.patch<Order>(`/orders/${id}/cancel`);
  return data;
}

export async function simulatePayment(id: string) {
  const { data } = await api.post<Order>(`/orders/${id}/simulate-payment`);
  return data;
}

export function orderSocketUrl(): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  // Dev server proxies /api to the backend on :4000; the WebSocket needs to
  // talk to the backend directly since Vite's HTTP proxy doesn't upgrade sockets here.
  return `${proto}//${window.location.hostname}:4000/ws/orders`;
}
