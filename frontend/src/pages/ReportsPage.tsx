import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchAnalyticsSummary } from "../api/analytics";

export function ReportsPage() {
  const { user } = useAuth();
  const canView = !!user && ["MANAGER", "OWNER"].includes(user.role);

  const { data, isLoading } = useQuery({
    queryKey: ["analytics-summary"],
    queryFn: () => fetchAnalyticsSummary(30),
    enabled: canView,
  });

  if (!user) return <Navigate to="/login" replace />;
  if (!canView) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <p className="font-display text-2xl italic text-cream">Manager access required</p>
        <p className="mt-3 text-sage">Reporting is limited to managers and owners.</p>
      </div>
    );
  }

  const maxRevenue = Math.max(1, ...(data?.revenueByDay.map((d) => d.revenueKes) || [1]));

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Reports</p>
      <h1 className="mt-3 font-display text-4xl italic text-cream">Last 30 days</h1>

      {isLoading && <p className="mt-10 text-sage">Crunching the numbers…</p>}

      {data && (
        <>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-cream/10 bg-canopy-solid p-6">
              <p className="font-mono text-xs uppercase tracking-widest text-sage">Revenue</p>
              <p className="mt-2 font-display text-3xl italic text-cream">
                KSh {data.totalRevenueKes.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-cream/10 bg-canopy-solid p-6">
              <p className="font-mono text-xs uppercase tracking-widest text-sage">Completed orders</p>
              <p className="mt-2 font-display text-3xl italic text-cream">{data.orderCount}</p>
            </div>
            <div className="rounded-2xl border border-cream/10 bg-canopy-solid p-6">
              <p className="font-mono text-xs uppercase tracking-widest text-sage">Average ticket</p>
              <p className="mt-2 font-display text-3xl italic text-cream">
                KSh {data.averageTicketKes.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div className="rounded-2xl border border-cream/10 bg-canopy-solid p-6">
              <p className="font-mono text-xs uppercase tracking-widest text-sage">Revenue by day</p>
              {data.revenueByDay.length === 0 ? (
                <p className="mt-6 text-sm text-sage">No completed orders in this window yet.</p>
              ) : (
                <div className="mt-6 flex h-40 items-end gap-1.5">
                  {data.revenueByDay.map((d) => (
                    <div key={d.day} className="group relative flex h-full max-w-16 flex-1 items-end">
                      <div
                        className="w-full rounded-t bg-ember/70 transition-colors group-hover:bg-ember"
                        style={{ height: `${Math.max(4, (d.revenueKes / maxRevenue) * 100)}%` }}
                      />
                      <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-bark-deep px-2 py-1 font-mono text-[9px] text-cream opacity-0 transition-opacity group-hover:opacity-100">
                        {d.day}: KSh {d.revenueKes.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-cream/10 bg-canopy-solid p-6">
              <p className="font-mono text-xs uppercase tracking-widest text-sage">Top dishes</p>
              {data.topDishes.length === 0 ? (
                <p className="mt-6 text-sm text-sage">No sales data yet.</p>
              ) : (
                <div className="mt-5 space-y-3">
                  {data.topDishes.map((dish, i) => (
                    <div key={dish.name} className="flex items-center justify-between text-sm">
                      <span className="text-cream">
                        <span className="font-mono text-ember">{i + 1}.</span> {dish.name}
                      </span>
                      <span className="font-mono text-xs text-sage">{dish.qty} sold</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-cream/10 bg-canopy-solid p-6">
            <p className="font-mono text-xs uppercase tracking-widest text-sage">Reservations</p>
            <div className="mt-4 grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="font-display text-2xl italic text-cream">{data.reservations.total}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-sage">Total</p>
              </div>
              <div>
                <p className="font-display text-2xl italic text-cream">{data.reservations.noShows}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-sage">No-shows</p>
              </div>
              <div>
                <p className="font-display text-2xl italic text-cream">
                  {data.reservations.noShowRate}%
                </p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-sage">No-show rate</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
