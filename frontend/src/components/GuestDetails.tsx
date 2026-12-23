import type { AuthContextValue } from "../context/AuthContext";

export interface GuestDetailsValue {
  mode: "new" | "existing";
  name: string;
  email: string;
  password: string;
}

export const emptyGuestDetails: GuestDetailsValue = { mode: "new", name: "", email: "", password: "" };

/** Signs the guest in, or creates their account, before an order or booking is placed. */
export async function authenticateGuest(
  details: GuestDetailsValue,
  phone: string,
  { login, register }: Pick<AuthContextValue, "login" | "register">
) {
  if (details.mode === "existing") await login(details.email, details.password);
  else await register(details.name, details.email, details.password, phone);
}

const labelClass = "font-mono text-[10px] uppercase tracking-widest text-sage";
const inputClass =
  "rounded-lg border border-cream/20 bg-transparent px-4 py-2.5 text-cream focus:border-ember focus:outline-none";

export function GuestDetails({
  value,
  onChange,
}: {
  value: GuestDetailsValue;
  onChange: (next: GuestDetailsValue) => void;
}) {
  const isNew = value.mode === "new";

  return (
    <>
      <p className="text-sm text-sage">
        {isNew ? "Ordered or booked with us before?" : "First time here?"}{" "}
        <button
          type="button"
          onClick={() => onChange({ ...value, mode: isNew ? "existing" : "new", password: "" })}
          className="text-ember underline underline-offset-4 hover:text-ember-light"
        >
          {isNew ? "Sign in" : "Create an account"}
        </button>
      </p>
      {isNew && (
        <label className="flex flex-col gap-2">
          <span className={labelClass}>Full name</span>
          <input
            required
            minLength={2}
            autoComplete="name"
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            className={inputClass}
          />
        </label>
      )}
      <label className="flex flex-col gap-2">
        <span className={labelClass}>Email</span>
        <input
          required
          type="email"
          autoComplete="email"
          value={value.email}
          onChange={(e) => onChange({ ...value, email: e.target.value })}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className={labelClass}>{isNew ? "Choose a password" : "Password"}</span>
        <input
          required
          type="password"
          minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"}
          value={value.password}
          onChange={(e) => onChange({ ...value, password: e.target.value })}
          className={inputClass}
        />
        {isNew && (
          <span className="text-xs text-sage/60">
            At least 8 characters. Use it to sign back in for your orders and loyalty points.
          </span>
        )}
      </label>
    </>
  );
}
