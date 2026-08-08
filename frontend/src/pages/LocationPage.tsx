export function LocationPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Find us</p>
      <h1 className="mt-4 font-display text-4xl italic text-cream md:text-5xl">Nanyuki, Kenya</h1>

      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="font-display text-xl italic text-cream">Address</h2>
          <p className="mt-3 text-sage">
            Nanyuki–Nairobi Highway
            <br />
            Nanyuki, Laikipia County, Kenya
          </p>

          <h2 className="mt-8 font-display text-xl italic text-cream">Hours</h2>
          <p className="mt-3 text-sage">
            Monday - Thursday: 8:00 AM - 10:00 PM
            <br />
            Friday - Saturday: 9:00 AM - 11:00 PM
            <br />
            Sunday: 9:00 AM - 9:00 PM
          </p>

          <h2 className="mt-8 font-display text-xl italic text-cream">Contact</h2>
          <p className="mt-3 text-sage">
            +254 798 577 025
            <br />
            hello@watamudishes.co.ke
          </p>

          <a
            href="https://wa.me/254798577025"
            target="_blank"
            rel="noreferrer"
            className="mt-8 inline-block rounded-full bg-ember px-6 py-3 font-mono text-xs uppercase tracking-widest text-bark-deep transition-colors hover:bg-ember-light"
          >
            Message us on WhatsApp
          </a>
        </div>

        <div className="flex h-80 items-center justify-center rounded-2xl border border-cream/10 bg-canopy-solid md:h-full">
          <p className="px-6 text-center font-mono text-xs uppercase tracking-widest text-sage/60">
            Map coming soon!
          </p>
        </div>
      </div>
    </div>
  );
}
