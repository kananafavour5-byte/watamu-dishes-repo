import { Link } from "react-router-dom";

const categories = [
  {
    name: "Grills",
    blurb: "Nyama choma and coastal-spiced skewers, char-grilled to order.",
    img: "https://images.unsplash.com/photo-1544025162-d76694265947?w=900&q=80",
  },
  {
    name: "Mains",
    blurb: "Coconut curries and pilau, built on recipes carried up from the coast.",
    img: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&q=80",
  },
  {
    name: "Vegetarian",
    blurb: "Mukimo, sukuma wiki, and seasonal vegetables from Nanyuki farms.",
    img: "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=900&q=80",
  },
];

export function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative flex min-h-[88vh] items-end overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1800&q=80"
          alt="The dining room, with an open grill kitchen behind the tables"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bark-deep via-bark-deep/60 to-bark-deep/20" />
        <div className="relative mx-auto w-full max-w-6xl px-6 pb-20 pt-40">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">
            Nanyuki, Kenya — Coastal Kitchen
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-5xl italic leading-[1.05] text-cream md:text-7xl">
            Coastal fire,
            <br />
            grown at 6,500 feet.
          </h1>
          <p className="mt-6 max-w-md text-sage">
            Watamu Dishes brings the coast's coconut, chili, and char-grill traditions to the foot of
            Mount Kenya — sourced from Nanyuki farms, cooked over open flame.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/menu"
              className="rounded-full bg-ember px-7 py-3 font-mono text-xs uppercase tracking-widest text-bark-deep transition-colors hover:bg-ember-light"
            >
              View the menu
            </Link>
            <Link
              to="/location"
              className="rounded-full border border-cream/30 px-7 py-3 font-mono text-xs uppercase tracking-widest text-cream transition-colors hover:border-ember hover:text-ember"
            >
              Find us
            </Link>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="mx-auto max-w-4xl px-6 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Our story</p>
        <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl italic leading-snug text-cream md:text-4xl">
          Born on the coast, grilling in the highlands.
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-sage">
          Our founders grew up between Watamu's fish markets and Nanyuki's grasslands. Watamu Dishes is
          the restaurant that bridges both — coconut, tamarind, and chili from the coast; beef, greens,
          and trout raised right here in Laikipia.
        </p>
      </section>

      {/* Category teasers */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-6 md:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.name}
              to={`/menu?category=${cat.name}`}
              className="group relative h-80 overflow-hidden rounded-2xl border border-cream/10"
            >
              <img
                src={cat.img}
                alt={cat.name}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-bark-deep via-bark-deep/40 to-transparent" />
              <div className="absolute bottom-0 p-6">
                <h3 className="font-display text-2xl italic text-cream">{cat.name}</h3>
                <p className="mt-2 text-sm text-sage">{cat.blurb}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-cream/10 bg-bark-deep py-24">
        <div className="mx-auto max-w-5xl px-6">
          <p className="text-center font-mono text-xs uppercase tracking-[0.3em] text-ember">
            What guests say
          </p>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              {
                quote: "The nyama choma platter is worth the drive from Nairobi on its own.",
                name: "Achieng M.",
              },
              {
                quote: "Coconut fish curry tastes exactly like Watamu. Didn't expect that in Nanyuki.",
                name: "James K.",
              },
              {
                quote: "Best dawa cocktail in Laikipia county, hands down.",
                name: "Faith W.",
              },
            ].map((t) => (
              <div key={t.name} className="rounded-2xl border border-cream/10 bg-canopy-solid p-6">
                <p className="font-display text-lg italic leading-relaxed text-cream">“{t.quote}”</p>
                <p className="mt-4 font-mono text-xs uppercase tracking-widest text-sage">{t.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
