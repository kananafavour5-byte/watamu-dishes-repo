import { useQuery } from "@tanstack/react-query";
import { Navigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchOrders } from "../api/orders";
import { fetchLoyalty } from "../api/reservations";

const tierColors: Record<string, string> = {
  bronze: "text-orange-300",
  silver: "text-sage",
  gold: "text-ember",
  platinum: "text-cream",
};

export function AccountPage() {
  const { user } = useAuth();

  const { data: orders } = useQuery({
    queryKey: ["my-orders"],
    queryFn: fetchOrders,
    enabled: !!user,
  });

  const { data: loyalty } = useQuery({
    queryKey: ["my-loyalty"],
    queryFn: fetchLoyalty,
    enabled: !!user,
  });

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Your account</p>
      <h1 className="mt-4 font-display text-4xl italic text-cream">{user.name}</h1>
      <p className="mt-1 text-sage">{user.email}</p>

      <div className="mt-10 rounded-2xl border border-cream/10 bg-canopy-solid p-6">
        <p className="font-mono text-xs uppercase tracking-widest text-sage">Loyalty status</p>
        <div className="mt-3 flex items-baseline gap-3">
          <span className="font-display text-4xl italic text-cream">{loyalty?.points ?? 0}</span>
          <span className="font-mono text-sm text-sage">points</span>
          <span
            className={`ml-auto rounded-full border border-current px-3 py-1 font-mono text-[10px] uppercase tracking-widest ${
              tierColors[loyalty?.tier || "bronze"]
            }`}
          >
            {loyalty?.tier || "bronze"} tier
          </span>
        </div>
        {loyalty && loyalty.history.length > 0 && (
          <div className="mt-5 space-y-2 border-t border-cream/10 pt-4">
            {loyalty.history.slice(0, 5).map((entry) => (
              <div key={entry.id} className="flex justify-between text-xs">
                <span className="text-sage">{entry.reason}</span>
                <span className="font-mono text-ember">+{entry.pointsDelta}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-10">
        <h2 className="font-display text-2xl italic text-cream">Order history</h2>
        {!orders || orders.length === 0 ? (
          <p className="mt-4 text-sage">No orders yet — the menu is waiting for you.</p>
        ) : (
          <div className="mt-5 space-y-3">
            {orders.map((order) => (
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="flex items-center justify-between rounded-xl border border-cream/10 bg-canopy-solid p-4 transition-colors hover:border-ember"
              >
                <div>
                  <p className="font-mono text-sm text-cream">#{order.id.slice(0, 8)}</p>
                  <p className="mt-1 font-mono text-xs text-sage">
                    {new Date(order.createdAt).toLocaleDateString("en-KE", {
                      dateStyle: "medium",
                    })}{" "}
                    · {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display italic text-cream">KSh {order.totalKes.toLocaleString()}</p>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-sage">
                    {order.status}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
