import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center">
      <p className="font-display text-2xl italic text-cream">We couldn't find that page</p>
      <p className="mt-3 text-sage">The link may be old or mistyped.</p>
      <Link
        to="/menu"
        className="mt-8 inline-block rounded-full bg-ember px-6 py-3 font-mono text-xs uppercase tracking-widest text-bark-deep hover:bg-ember-light"
      >
        View the menu
      </Link>
    </div>
  );
}
