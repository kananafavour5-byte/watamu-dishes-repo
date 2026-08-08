export function Footer() {
  return (
    <footer className="border-t border-cream/10 bg-bark-deep">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-3">
        <div>
          <p className="font-display text-lg italic text-cream">Watamu Dishes</p>
          <p className="mt-3 max-w-xs text-sm text-sage">
            Coastal Kenyan flavor, grilled and served in the shadow of Mount Kenya.
          </p>
        </div>
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ember">Visit</p>
          <p className="mt-3 text-sm text-sage">
            Nanyuki–Nairobi Highway
            <br />
            Nanyuki, Kenya
            <br />
            +254 798 577 025
            <br />
            hello@watamudishes.co.ke
          </p>
        </div>
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ember">Hours</p>
          <p className="mt-3 text-sm text-sage">
            Monday - Thursday: 8:00 AM - 10:00 PM
            <br />
            Friday - Saturday: 9:00 AM - 11:00 PM
            <br />
            Sunday: 9:00 AM - 9:00 PM
            
          </p>
        </div>
      </div>
      <div className="border-t border-cream/10 px-6 py-6 text-center font-mono text-xs text-sage/60">
        © {new Date().getFullYear()} Watamu Dishes, Nanyuki. All rights reserved.
      </div>
    </footer>
  );
}
