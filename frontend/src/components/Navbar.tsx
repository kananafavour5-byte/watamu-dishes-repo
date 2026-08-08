import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { CartDrawer } from "./CartDrawer";

const navItems = [
  { to: "/", label: "Home" },
  { to: "/menu", label: "Menu" },
  { to: "/reservations", label: "Reserve" },
  { to: "/location", label: "Location" },
];

export function Navbar() {
  const { user, isStaff, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [cartOpen, setCartOpen] = useState(false);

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
            onClick={() => setCartOpen(true)}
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
        </div>
      </div>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </header>
  );
}
