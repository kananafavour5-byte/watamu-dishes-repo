export function PriceStamp({ priceKes, rotate = -6 }: { priceKes: number; rotate?: number }) {
  return (
    <div
      className="price-stamp flex h-16 w-16 shrink-0 flex-col items-center justify-center bg-ember text-bark-deep shadow-lg"
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <span className="font-mono text-[9px] leading-none tracking-wide">KSh</span>
      <span className="font-mono text-sm font-bold leading-tight">{priceKes.toLocaleString()}</span>
    </div>
  );
}
