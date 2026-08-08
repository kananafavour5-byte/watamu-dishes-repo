export type FulfillmentType = "DELIVERY" | "PICKUP" | "DINE_IN";
export type OrderStatus = "PENDING" | "CONFIRMED" | "PREPARING" | "READY" | "COMPLETED" | "CANCELLED";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface OrderLineItem {
  menuItemId: string;
  name: string;
  priceKes: number;
  qty: number;
  modifiers: string[];
}

export interface Order {
  id: string;
  userId: string;
  items: OrderLineItem[];
  totalKes: number;
  paymentStatus: PaymentStatus;
  fulfillmentType: FulfillmentType;
  mpesaReceipt: string | null;
  status: OrderStatus;
  createdAt: string;
}

export interface CreateOrderResponse {
  order: Order;
  payment: { checkoutRequestId: string; mock: boolean };
}
