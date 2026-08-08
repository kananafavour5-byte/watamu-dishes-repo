import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/admin");
    } catch (err: any) {
      setError(err?.response?.data?.error || "Couldn't sign in. Check your details and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Staff access</p>
      <h1 className="mt-4 font-display text-3xl italic text-cream">Sign in</h1>
      <p className="mt-2 text-sm text-sage">
        For staff, managers, and owners managing the menu and floor.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-sage">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-cream/20 bg-transparent px-4 py-2.5 text-cream focus:border-ember focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-sage">Password</span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-cream/20 bg-transparent px-4 py-2.5 text-cream focus:border-ember focus:outline-none"
          />
        </label>

        {error && <p className="text-sm text-ember">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 rounded-full bg-ember px-6 py-3 font-mono text-xs uppercase tracking-widest text-bark-deep transition-colors hover:bg-ember-light disabled:opacity-60"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>

        <p className="mt-4 text-xs text-sage/60">
          Demo owner account: owner@watamudishes.co.ke / ChangeMe123!
        </p>
      </form>
    </div>
  );
}
