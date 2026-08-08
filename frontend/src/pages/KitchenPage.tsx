import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { fetchOrders, advanceOrder, cancelOrder, orderSocketUrl } from "../api/orders";
import type { Order, OrderStatus } from "../types/order";

const activeStatuses: OrderStatus[] = ["CONFIRMED", "PREPARING", "READY"];

const nextLabel: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "Start preparing",
  PREPARING: "Mark ready",
  READY: "Complete",
};

function ageMinutes(createdAt: string): number {
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
}

function urgencyClasses(minutes: number): string {
  if (minutes >= 20) return "border-red-500/60 bg-red-950/40";
  if (minutes >= 10) return "border-ember/60 bg-ember/10";
  return "border-cream/10 bg-canopy-solid";
}

export function KitchenPage() {
  const { user, isStaff } = useAuth();
  const queryClient = useQueryClient();
  const [, forceTick] = useState(0);

  const { data: orders } = useQuery({
    queryKey: ["kitchen-orders"],
    queryFn: fetchOrders,
    enabled: isStaff,
    refetchInterval: 15000, // fallback poll in case a socket event is missed
  });

  useEffect(() => {
    if (!isStaff) return;
    const socket = new WebSocket(orderSocketUrl());
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (["order:created", "order:status_changed", "order:paid"].includes(data.type)) {
        queryClient.invalidateQueries({ queryKey: ["kitchen-orders"] });
      }
    };
    return () => socket.close();
  }, [isStaff, queryClient]);

  // Re-render every 30s so urgency coloring keeps advancing even with no new events.
  useEffect(() => {
    const interval = setInterval(() => forceTick((n) => n + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  if (!user) return <Navigate to="/login" replace />;
  if (!isStaff) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <p className="font-display text-2xl italic text-cream">Staff access required</p>
      </div>
    );
  }

  const active = (orders || [])
    .filter((o) => activeStatuses.includes(o.status))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  async function handleAdvance(order: Order) {
    await advanceOrder(order.id);
    queryClient.invalidateQueries({ queryKey: ["kitchen-orders"] });
  }

  async function handleCancel(order: Order) {
    if (!confirm(`Cancel order #${order.id.slice(0, 8)}?`)) return;
    await cancelOrder(order.id);
    queryClient.invalidateQueries({ queryKey: ["kitchen-orders"] });
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Kitchen display</p>
          <h1 className="mt-3 font-display text-4xl italic text-cream">Live orders</h1>
        </div>
        <span className="font-mono text-xs text-sage">{active.length} active</span>
      </div>

      {active.length === 0 && <p className="mt-16 text-center text-sage">No active orders right now.</p>}

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {active.map((order) => {
          const minutes = ageMinutes(order.createdAt);
          return (
            <div
              key={order.id}
              className={`rounded-2xl border p-5 transition-colors ${urgencyClasses(minutes)}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm text-cream">#{order.id.slice(0, 8)}</span>
                <span className="rounded-full bg-bark-deep/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-sage">
                  {order.fulfillmentType}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-sage/70">
                {minutes} min ago · {order.status}
              </p>

              <ul className="mt-4 space-y-1.5">
                {order.items.map((line) => (
                  <li key={line.menuItemId} className="text-sm text-cream">
                    <span className="font-mono text-ember">{line.qty}×</span> {line.name}
                    {line.modifiers.length > 0 && (
                      <span className="text-sage"> ({line.modifiers.join(", ")})</span>
                    )}
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex gap-2">
                {nextLabel[order.status] && (
                  <button
                    onClick={() => handleAdvance(order)}
                    className="flex-1 rounded-full bg-ember py-2 font-mono text-[10px] uppercase tracking-widest text-bark-deep hover:bg-ember-light"
                  >
                    {nextLabel[order.status]}
                  </button>
                )}
                <button
                  onClick={() => handleCancel(order)}
                  className="rounded-full border border-cream/20 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-sage hover:border-red-500 hover:text-red-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
