import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { createOrder } from "../api/orders";
import type { FulfillmentType } from "../types/order";

const fulfillmentOptions: { value: FulfillmentType; label: string }[] = [
  { value: "PICKUP", label: "Pickup" },
  { value: "DELIVERY", label: "Delivery" },
  { value: "DINE_IN", label: "Dine-in" },
];

export function CheckoutPage() {
  const { lines, totalKes, clear } = useCart();
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("PICKUP");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <p className="font-display text-2xl italic text-cream">Your cart is empty</p>
        <p className="mt-3 text-sage">Add a few dishes from the menu before checking out.</p>
      </div>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      // Guests are registered on the fly so every order is tied to an account
      // (order history, loyalty points) without a separate signup step.
      if (!user) {
        const tempPassword = crypto.randomUUID();
        await register(name, email, tempPassword, phone);
      }

      const { order } = await createOrder({
        items: lines.map((l) => ({ menuItemId: l.menuItemId, qty: l.qty, modifiers: l.modifiers })),
        fulfillmentType,
        phone,
      });

      clear();
      navigate(`/orders/${order.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.error || "Couldn't place the order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Checkout</p>
      <h1 className="mt-4 font-display text-4xl italic text-cream">Review & pay</h1>

      <div className="mt-10 rounded-2xl border border-cream/10 bg-canopy-solid p-6">
        {lines.map((line) => (
          <div key={line.menuItemId} className="flex justify-between border-b border-cream/10 py-3 text-sm">
            <span className="text-cream">
              {line.qty}× {line.name}
            </span>
            <span className="font-mono text-sage">KSh {(line.priceKes * line.qty).toLocaleString()}</span>
          </div>
        ))}
        <div className="flex justify-between pt-4">
          <span className="font-mono text-xs uppercase tracking-widest text-sage">Total</span>
          <span className="font-display text-xl italic text-cream">KSh {totalKes.toLocaleString()}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
        {!user && (
          <>
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">Full name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg border border-cream/20 bg-transparent px-4 py-2.5 text-cream focus:border-ember focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">Email</span>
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
            M-Pesa phone number
          </span>
          <input
            required
            type="tel"
            placeholder="07XX XXX XXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="rounded-lg border border-cream/20 bg-transparent px-4 py-2.5 text-cream placeholder:text-sage/40 focus:border-ember focus:outline-none"
          />
          <span className="text-xs text-sage/60">
            We'll send an STK push to this number to complete payment.
          </span>
        </label>

        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-sage">Fulfillment</span>
          <div className="mt-2 flex gap-2">
            {fulfillmentOptions.map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => setFulfillmentType(opt.value)}
                className={`flex-1 rounded-full border px-4 py-2 font-mono text-xs uppercase tracking-widest transition-colors ${
                  fulfillmentType === opt.value
                    ? "border-ember bg-ember text-bark-deep"
                    : "border-cream/20 text-sage hover:border-ember hover:text-ember"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-sm text-ember">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 rounded-full bg-ember px-6 py-3 font-mono text-xs uppercase tracking-widest text-bark-deep transition-colors hover:bg-ember-light disabled:opacity-60"
        >
          {submitting ? "Placing order…" : `Pay KSh ${totalKes.toLocaleString()} with M-Pesa`}
        </button>
      </form>
    </div>
  );
}
