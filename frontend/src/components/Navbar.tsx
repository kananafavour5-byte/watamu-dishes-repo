import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const navItems = [
  { to: "/", label: "Home" },
  { to: "/menu", label: "Menu" },
  { to: "/reservations", label: "Reserve" },
  { to: "/location", label: "Location" },
];

export function Navbar() {
  const { user, isStaff, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isManager = !!user && ["MANAGER", "OWNER"].includes(user.role);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `font-mono text-xs uppercase tracking-widest transition-colors ${
      isActive ? "text-ember" : "text-sage hover:text-cream"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-cream/10 bg-bark-deep/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <NavLink to="/" className="font-display text-xl italic tracking-tight text-cream">
          Watamu <span className="text-ember">Dishes</span>
        </NavLink>

        <nav className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
          {user && !isStaff && (
            <NavLink to="/account" className={linkClass}>
              Account
            </NavLink>
          )}
          {isStaff && (
            <>
              <NavLink to="/kitchen" className={linkClass}>
                Kitchen
              </NavLink>
              <NavLink to="/staff/reservations" className={linkClass}>
                Front of house
              </NavLink>
              <NavLink to="/admin" className={linkClass}>
                Menu admin
              </NavLink>
              {isManager && (
                <NavLink to="/reports" className={linkClass}>
                  Reports
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="flex items-center gap-4">
          {user ? (
            <button
              onClick={() => {
                logout();
                navigate("/");
              }}
              className="hidden font-mono text-xs uppercase tracking-widest text-sage transition-colors hover:text-ember md:inline"
            >
              Sign out
            </button>
          ) : (
            <NavLink
              to="/login"
              className="hidden font-mono text-xs uppercase tracking-widest text-sage transition-colors hover:text-ember md:inline"
            >
              Staff login
            </NavLink>
          )}
          <button
            onClick={openDrawer}
            aria-label={`Open cart, ${itemCount} items`}
            className="relative rounded-full bg-ember px-5 py-2 font-mono text-xs uppercase tracking-widest text-bark-deep transition-colors hover:bg-ember-light"
          >
            Cart
            {itemCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-bark-deep font-mono text-[10px] text-cream">
                {itemCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
             aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
             aria-expanded={mobileOpen}
             className="rounded-full border border-cream/20 px-4 py-2 font-mono text-xs uppercase tracking-widest text-sage transition-colors hover:border-ember hover:text-ember lg:hidden"
             >
           {mobileOpen ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {mobileOpen && (
  <nav className="border-t border-cream/10 px-6 py-5 lg:hidden">
    <div className="flex flex-col gap-5">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={() => setMobileOpen(false)}
          className={linkClass}
        >
          {item.label}
        </NavLink>
      ))}

      {user && !isStaff && (
        <NavLink
          to="/account"
          onClick={() => setMobileOpen(false)}
          className={linkClass}
        >
          Account
        </NavLink>
      )}

      {isStaff && (
        <>
          <NavLink
            to="/kitchen"
            onClick={() => setMobileOpen(false)}
            className={linkClass}
          >
            Kitchen
          </NavLink>

          <NavLink
            to="/staff/reservations"
            onClick={() => setMobileOpen(false)}
            className={linkClass}
          >
            Front of house
          </NavLink>

          <NavLink
            to="/admin"
            onClick={() => setMobileOpen(false)}
            className={linkClass}
          >
            Menu admin
          </NavLink>

          {isManager && (
            <NavLink
              to="/reports"
              onClick={() => setMobileOpen(false)}
              className={linkClass}
            >
              Reports
            </NavLink>
          )}
        </>
      )}

      {!user && (
        <NavLink
          to="/login"
          onClick={() => setMobileOpen(false)}
          className={linkClass}
        >
          Staff login
        </NavLink>
      )}

      {user && (
        <button
          onClick={() => {
            logout();
            setMobileOpen(false);
            navigate("/");
          }}
          className="text-left font-mono text-xs uppercase tracking-widest text-sage transition-colors hover:text-ember"
        >
          Sign out
        </button>
      )}
    </div>
  </nav>
)}
      
    </header>
  );
}
