import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchReservations, updateReservationStatus } from "../api/reservations";
import type { Reservation, ReservationStatus } from "../types/reservation";

const nextActions: Partial<Record<ReservationStatus, { label: string; to: ReservationStatus }[]>> = {
  REQUESTED: [
    { label: "Confirm", to: "CONFIRMED" },
    { label: "Decline", to: "CANCELLED" },
  ],
  CONFIRMED: [
    { label: "Seat now", to: "SEATED" },
    { label: "No-show", to: "NO_SHOW" },
    { label: "Cancel", to: "CANCELLED" },
  ],
  SEATED: [{ label: "Complete", to: "COMPLETED" }],
};

const statusColors: Record<ReservationStatus, string> = {
  REQUESTED: "border-cream/20 text-sage",
  CONFIRMED: "border-ember/60 text-ember",
  SEATED: "border-sage/60 text-sage",
  COMPLETED: "border-sage/20 text-sage/50",
  CANCELLED: "border-red-500/40 text-red-400",
  NO_SHOW: "border-red-500/40 text-red-400",
};

export function StaffReservationsPage() {
  const { user, isStaff } = useAuth();
  const queryClient = useQueryClient();

  const { data: reservations, isLoading } = useQuery({
    queryKey: ["staff-reservations"],
    queryFn: fetchReservations,
    enabled: isStaff,
    refetchInterval: 20000,
  });

  if (!user) return <Navigate to="/login" replace />;
  if (!isStaff) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <p className="font-display text-2xl italic text-cream">Staff access required</p>
      </div>
    );
  }

  async function handleTransition(reservation: Reservation, to: ReservationStatus) {
    await updateReservationStatus(reservation.id, to);
    queryClient.invalidateQueries({ queryKey: ["staff-reservations"] });
  }

  const upcoming = (reservations || [])
    .filter((r) => !["COMPLETED", "CANCELLED", "NO_SHOW"].includes(r.status))
    .sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
  const past = (reservations || []).filter((r) =>
    ["COMPLETED", "CANCELLED", "NO_SHOW"].includes(r.status)
  );

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Reservations</p>
      <h1 className="mt-3 font-display text-4xl italic text-cream">Front of house</h1>

      {isLoading && <p className="mt-10 text-sage">Loading reservations…</p>}

      <div className="mt-10 space-y-3">
        {upcoming.length === 0 && !isLoading && (
          <p className="text-sage">No upcoming reservations.</p>
        )}
        {upcoming.map((r) => (
          <div
            key={r.id}
            className="flex flex-wrap items-center gap-4 rounded-xl border border-cream/10 bg-canopy-solid p-4"
          >
            <div className="min-w-[200px]">
              <p className="font-display italic text-cream">
                {new Date(r.datetime).toLocaleString("en-KE", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Africa/Nairobi",
                })}
              </p>
              <p className="font-mono text-xs text-sage">Party of {r.partySize}</p>
            </div>
            {r.specialRequests && (
              <p className="flex-1 text-sm text-sage">"{r.specialRequests}"</p>
            )}
            <span
              className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest ${statusColors[r.status]}`}
            >
              {r.status}
            </span>
            <div className="flex gap-2">
              {(nextActions[r.status] || []).map((action) => (
                <button
                  key={action.to}
                  onClick={() => handleTransition(r, action.to)}
                  className="rounded-full border border-cream/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-sage hover:border-ember hover:text-ember"
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {past.length > 0 && (
        <div className="mt-12">
          <h2 className="font-mono text-xs uppercase tracking-widest text-sage">History</h2>
          <div className="mt-4 space-y-2">
            {past.slice(0, 10).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-lg border border-cream/5 px-4 py-2 text-sm text-sage/70"
              >
                <span>
                  {new Date(r.datetime).toLocaleDateString("en-KE", {
                    dateStyle: "medium",
                    timeZone: "Africa/Nairobi",
                  })} · Party of{" "}
                  {r.partySize}
                </span>
                <span className={`font-mono text-[10px] uppercase ${statusColors[r.status]}`}>
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
