import type { MenuItem } from "../types";
import { PriceStamp } from "./PriceStamp";
import { useCart } from "../context/CartContext";

export function MenuCard({ item, rotate }: { item: MenuItem; rotate: number }) {
  const { addItem } = useCart();

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-cream/10 bg-canopy-solid">
      <div className="relative">
        {/* Only the photo is clipped, so the price stamp can hang over its edge. */}
        <div className="h-56 overflow-hidden">
          <img
            src={item.imageUrl}
            alt={item.name}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
              item.isAvailable ? "" : "grayscale"
            }`}
          />
        </div>
        <div className="absolute -bottom-6 right-4">
          <PriceStamp priceKes={item.priceKes} rotate={rotate} />
        </div>
        {!item.isAvailable && (
          <div className="absolute left-4 top-4 rounded-full bg-bark-deep/90 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-cream">
            Sold out today
          </div>
        )}
      </div>
      <div className="px-5 pb-6 pt-9">
        <h3 className="font-display text-lg text-cream">{item.name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-sage">{item.description}</p>
        {item.dietaryTags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {item.dietaryTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-sage/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide text-sage"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        <button
          onClick={() => addItem(item)}
          disabled={!item.isAvailable}
          className="mt-5 w-full rounded-full border border-ember/60 py-2 font-mono text-xs uppercase tracking-widest text-ember transition-colors hover:bg-ember hover:text-bark-deep disabled:cursor-not-allowed disabled:border-sage/20 disabled:text-sage/40 disabled:hover:bg-transparent"
        >
          {item.isAvailable ? "Add to cart" : "Unavailable"}
        </button>
      </div>
    </article>
  );
}
