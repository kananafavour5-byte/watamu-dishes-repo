import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { checkAvailability, holdTable, createReservation } from "../api/reservations";
import type { AvailableTable, TableHold } from "../types/reservation";

function nextDays(count: number): { label: string; value: string }[] {
  const out = [];
  for (let i = 1; i <= count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    out.push({
      label: d.toLocaleDateString("en-KE", { weekday: "short", month: "short", day: "numeric" }),
      value: d.toISOString().slice(0, 10),
    });
  }
  return out;
}

const timeSlots = ["11:00", "12:30", "14:00", "18:00", "19:00", "19:30", "20:00", "20:30"];

type Step = "pick" | "confirm" | "done";

export function ReservationsPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [date, setDate] = useState(nextDays(14)[0].value);
  const [time, setTime] = useState(timeSlots[3]);
  const [partySize, setPartySize] = useState(2);
  const [tables, setTables] = useState<AvailableTable[] | null>(null);
  const [loadingAvailability, setLoadingAvailability] = useState(false);

  const [hold, setHold] = useState<(TableHold & { table: AvailableTable }) | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [step, setStep] = useState<Step>("pick");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const datetime = useMemo(() => new Date(`${date}T${time}:00`).toISOString(), [date, time]);

  async function loadAvailability() {
    setLoadingAvailability(true);
    setError(null);
    setTables(null);
    try {
      const result = await checkAvailability(datetime, partySize);
      setTables(result);
    } catch {
      setError("Couldn't check availability right now. Try again shortly.");
    } finally {
      setLoadingAvailability(false);
    }
  }

  useEffect(() => {
    if (!hold) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.round((hold.expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        setHold(null);
        setStep("pick");
        setError("Your hold on that table expired. Please pick a table again.");
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [hold]);

  async function handleSelectTable(table: AvailableTable) {
    setError(null);
    try {
      const holdResult = await holdTable(table.id, datetime);
      setHold({ ...holdResult, table });
      setSecondsLeft(Math.round((holdResult.expiresAt - Date.now()) / 1000));
      setStep("confirm");
    } catch (err: any) {
      setError(err?.response?.data?.error || "That table was just taken — pick another.");
      loadAvailability();
    }
  }

  async function handleConfirm(e: FormEvent) {
    e.preventDefault();
    if (!hold) return;
    setError(null);
    setSubmitting(true);
    try {
      if (!user) {
        await register(name, email, crypto.randomUUID(), phone);
      }
      await createReservation({
        tableId: hold.tableId,
        datetime: hold.slot,
        holdId: hold.holdId,
        partySize,
        specialRequests: specialRequests || undefined,
        phone,
      });
      setStep("done");
    } catch (err: any) {
      setError(err?.response?.data?.error || "Couldn't confirm the reservation. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (step === "done") {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Confirmed</p>
        <h1 className="mt-4 font-display text-4xl italic text-cream">See you soon.</h1>
        <p className="mt-4 text-sage">
          Table {hold?.table.label} is booked for {partySize}{" "}
          {new Date(datetime).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}. A
          confirmation has been sent to your phone and email.
        </p>
        <button
          onClick={() => navigate("/")}
          className="mt-8 rounded-full bg-ember px-6 py-3 font-mono text-xs uppercase tracking-widest text-bark-deep hover:bg-ember-light"
        >
          Back to home
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Reserve a table</p>
      <h1 className="mt-4 font-display text-4xl italic text-cream">Book your visit</h1>

      {step === "pick" && (
        <>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">Date</span>
              <select
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTables(null);
                }}
                className="rounded-lg border border-cream/20 bg-bark px-3 py-2.5 text-sm text-cream focus:border-ember focus:outline-none"
              >
                {nextDays(14).map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">Time</span>
              <select
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  setTables(null);
                }}
                className="rounded-lg border border-cream/20 bg-bark px-3 py-2.5 text-sm text-cream focus:border-ember focus:outline-none"
              >
                {timeSlots.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">
                Party size
              </span>
              <select
                value={partySize}
                onChange={(e) => {
                  setPartySize(Number(e.target.value));
                  setTables(null);
                }}
                className="rounded-lg border border-cream/20 bg-bark px-3 py-2.5 text-sm text-cream focus:border-ember focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "guest" : "guests"}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            onClick={loadAvailability}
            disabled={loadingAvailability}
            className="mt-6 rounded-full bg-ember px-6 py-2.5 font-mono text-xs uppercase tracking-widest text-bark-deep hover:bg-ember-light disabled:opacity-60"
          >
            {loadingAvailability ? "Checking…" : "Check availability"}
          </button>

          {error && <p className="mt-4 text-sm text-ember">{error}</p>}

          {tables && (
            <div className="mt-8">
              {tables.length === 0 ? (
                <p className="text-sage">No tables available for that time — try another slot.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {tables.map((table) => (
                    <button
                      key={table.id}
                      onClick={() => handleSelectTable(table)}
                      className="rounded-xl border border-cream/10 bg-canopy-solid p-4 text-left transition-colors hover:border-ember"
                    >
                      <p className="font-display text-lg italic text-cream">Table {table.label}</p>
                      <p className="mt-1 font-mono text-xs text-sage">
                        Seats {table.capacity} · {table.locationZone}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {step === "confirm" && hold && (
        <div className="mt-10">
          <div className="rounded-xl border border-ember/40 bg-ember/10 p-4">
            <p className="font-mono text-xs uppercase tracking-widest text-ember">
              Holding Table {hold.table.label} — {secondsLeft}s left
            </p>
            <p className="mt-1 text-sm text-sage">
              Finish booking before the hold expires, or someone else may take this table.
            </p>
          </div>

          <form onSubmit={handleConfirm} className="mt-6 flex flex-col gap-4">
            {!user && (
              <>
                <label className="flex flex-col gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-sage">
                    Full name
                  </span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="rounded-lg border border-cream/20 bg-transparent px-4 py-2.5 text-cream focus:border-ember focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-sage">
                    Email
                  </span>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-lg border border-cream/20 bg-transparent px-4 py-2.5 text-cream focus:border-ember focus:outline-none"
                  />
                </label>
              </>
            )}
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">
                Phone (for SMS confirmation)
              </span>
              <input
                required
                type="tel"
                placeholder="07XX XXX XXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-lg border border-cream/20 bg-transparent px-4 py-2.5 text-cream placeholder:text-sage/40 focus:border-ember focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">
                Special requests (optional)
              </span>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Birthday, allergies, window seat…"
                className="rounded-lg border border-cream/20 bg-transparent px-4 py-2.5 text-cream placeholder:text-sage/40 focus:border-ember focus:outline-none"
              />
            </label>

            {error && <p className="text-sm text-ember">{error}</p>}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-full bg-ember px-6 py-3 font-mono text-xs uppercase tracking-widest text-bark-deep hover:bg-ember-light disabled:opacity-60"
              >
                {submitting ? "Confirming…" : "Confirm reservation"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setHold(null);
                  setStep("pick");
                }}
                className="rounded-full border border-cream/20 px-6 py-3 font-mono text-xs uppercase tracking-widest text-sage hover:border-ember hover:text-ember"
              >
                Back
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
