import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { fetchOrder, simulatePayment, orderSocketUrl } from "../api/orders";
import type { OrderStatus } from "../types/order";

const pipeline: OrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED"];

const statusCopy: Record<OrderStatus, string> = {
  PENDING: "Waiting for payment confirmation",
  CONFIRMED: "Payment received — sent to the kitchen",
  PREPARING: "The kitchen is preparing your order",
  READY: "Your order is ready",
  COMPLETED: "Order complete — enjoy!",
  CANCELLED: "This order was cancelled",
};

export function OrderStatusPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [simulating, setSimulating] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);

  const { data: order, isError } = useQuery({
    queryKey: ["order", id],
    queryFn: () => fetchOrder(id!),
    enabled: !!id && !!user,
    // Fallback in case a live socket update is missed.
    refetchInterval: (query) =>
      ["COMPLETED", "CANCELLED"].includes(query.state.data?.status ?? "") ? false : 10000,
  });

  useEffect(() => {
    if (!id) return;
    const socket = new WebSocket(orderSocketUrl());
    socketRef.current = socket;

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (
        (data.type === "order:status_changed" || data.type === "order:paid") &&
        data.orderId === id
      ) {
        queryClient.invalidateQueries({ queryKey: ["order", id] });
      }
    };

    return () => socket.close();
  }, [id, queryClient]);

  async function handleSimulatePayment() {
    if (!id) return;
    setSimulating(true);
    try {
      await simulatePayment(id);
      queryClient.invalidateQueries({ queryKey: ["order", id] });
    } finally {
      setSimulating(false);
    }
  }

  if (!user) return <Navigate to="/login" replace state={{ from: `/orders/${id}` }} />;

  if (isError && !order) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <p className="font-display text-2xl italic text-cream">We couldn't load this order</p>
        <p className="mt-3 text-sage">
          It may belong to another account. Check{" "}
          <Link to="/account" className="text-ember underline underline-offset-4">
            your orders
          </Link>
          .
        </p>
      </div>
    );
  }

  if (!order) {
    return <p className="px-6 py-24 text-center text-sage">Loading order…</p>;
  }

  const currentIndex = pipeline.indexOf(order.status);

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Order status</p>
      <h1 className="mt-4 font-display text-4xl italic text-cream">#{order.id.slice(0, 8)}</h1>
      <p className="mt-2 text-sage">{statusCopy[order.status]}</p>

      {order.status !== "CANCELLED" && (
        <div className="mt-10 flex items-center">
          {pipeline.map((step, i) => (
            <div key={step} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-2">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border font-mono text-xs ${
                    i <= currentIndex
                      ? "border-ember bg-ember text-bark-deep"
                      : "border-cream/20 text-sage"
                  }`}
                >
                  {i + 1}
                </div>
                <span className="whitespace-nowrap font-mono text-[9px] uppercase tracking-wide text-sage">
                  {step}
                </span>
              </div>
              {i < pipeline.length - 1 && (
                <div
                  className={`mx-2 h-px flex-1 ${i < currentIndex ? "bg-ember" : "bg-cream/10"}`}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-12 rounded-2xl border border-cream/10 bg-canopy-solid p-6">
        {order.items.map((line) => (
          <div key={line.menuItemId} className="flex justify-between border-b border-cream/10 py-3 text-sm">
            <span className="text-cream">
              {line.qty}× {line.name}
            </span>
            <span className="font-mono text-sage">KSh {(line.priceKes * line.qty).toLocaleString()}</span>
          </div>
        ))}
        <div className="flex justify-between pt-4">
          <span className="font-mono text-xs uppercase tracking-widest text-sage">Total</span>
          <span className="font-display text-xl italic text-cream">
            KSh {order.totalKes.toLocaleString()}
          </span>
        </div>
        {order.mpesaReceipt && (
          <p className="mt-3 font-mono text-xs text-sage/60">M-Pesa receipt: {order.mpesaReceipt}</p>
        )}
      </div>

      {order.status === "PENDING" && order.paymentStatus === "PENDING" && (
        <div className="mt-8 rounded-2xl border border-ember/40 bg-ember/10 p-6 text-center">
          <p className="text-sm text-cream">
            Check your phone for the M-Pesa STK Push prompt and enter your PIN to pay.
          </p>
          <button
            onClick={handleSimulatePayment}
            disabled={simulating}
            className="mt-4 rounded-full bg-ember px-6 py-2.5 font-mono text-xs uppercase tracking-widest text-bark-deep hover:bg-ember-light disabled:opacity-60"
          >
            {simulating ? "Confirming…" : "Simulate M-Pesa payment (dev mode)"}
          </button>
          <p className="mt-2 text-xs text-sage/60">
            This button only appears because the API is running in MPESA_MOCK mode.
          </p>
        </div>
      )}
    </div>
  );
}
