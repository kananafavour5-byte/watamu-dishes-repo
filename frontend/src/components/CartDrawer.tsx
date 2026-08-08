import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lines, totalKes, updateQty, removeItem } = useCart();
  const navigate = useNavigate();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <button
        aria-label="Close cart"
        onClick={onClose}
        className="absolute inset-0 bg-bark-deep/70 backdrop-blur-sm"
      />
      <div className="relative flex h-full w-full max-w-md flex-col border-l border-cream/10 bg-bark p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl italic text-cream">Your order</h2>
          <button
            onClick={onClose}
            className="font-mono text-xs uppercase tracking-widest text-sage hover:text-ember"
          >
            Close
          </button>
        </div>

        {lines.length === 0 ? (
          <p className="mt-10 text-sm text-sage">Your cart is empty. Add something from the menu.</p>
        ) : (
          <div className="mt-8 flex-1 space-y-4 overflow-y-auto">
            {lines.map((line) => (
              <div key={line.menuItemId} className="flex gap-3 border-b border-cream/10 pb-4">
                <img src={line.imageUrl} alt={line.name} className="h-16 w-16 rounded-lg object-cover" />
                <div className="flex-1">
                  <p className="font-display text-sm italic text-cream">{line.name}</p>
                  <p className="font-mono text-xs text-sage">
                    KSh {line.priceKes.toLocaleString()} each
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      onClick={() => updateQty(line.menuItemId, line.qty - 1)}
                      aria-label={`Decrease quantity of ${line.name}`}
                      className="h-6 w-6 rounded-full border border-cream/20 font-mono text-xs text-cream hover:border-ember hover:text-ember"
                    >
                      −
                    </button>
                    <span className="font-mono text-sm text-cream">{line.qty}</span>
                    <button
                      onClick={() => updateQty(line.menuItemId, line.qty + 1)}
                      aria-label={`Increase quantity of ${line.name}`}
                      className="h-6 w-6 rounded-full border border-cream/20 font-mono text-xs text-cream hover:border-ember hover:text-ember"
                    >
                      +
                    </button>
                    <button
                      onClick={() => removeItem(line.menuItemId)}
                      className="ml-auto font-mono text-[10px] uppercase tracking-widest text-sage/60 hover:text-ember"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <p className="font-mono text-sm text-cream">
                  KSh {(line.priceKes * line.qty).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 border-t border-cream/10 pt-6">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-widest text-sage">Total</span>
            <span className="font-display text-2xl italic text-cream">
              KSh {totalKes.toLocaleString()}
            </span>
          </div>
          <button
            disabled={lines.length === 0}
            onClick={() => {
              onClose();
              navigate("/checkout");
            }}
            className="mt-5 w-full rounded-full bg-ember py-3 font-mono text-xs uppercase tracking-widest text-bark-deep transition-colors hover:bg-ember-light disabled:cursor-not-allowed disabled:opacity-40"
          >
            Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
