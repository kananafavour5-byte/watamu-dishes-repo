import { useRef, useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  fetchMenuItems,
  createMenuItem,
  updateMenuItem,
  toggleAvailability,
  deleteMenuItem,
  type MenuItemInput,
} from "../api/menuItems";
import type { MenuItem } from "../types";

const categories: MenuItem["category"][] = [
  "Starters",
  "Mains",
  "Grills",
  "Vegetarian",
  "Drinks",
  "Desserts",
];

const emptyForm: MenuItemInput = {
  name: "",
  description: "",
  priceKes: 0,
  category: "Mains",
  dietaryTags: [],
  imageUrl: "",
  isAvailable: true,
};

export function AdminPage() {
  const { user, isStaff, logout } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<MenuItemInput>(emptyForm);
  // Kept as raw text: parsing on every keystroke would eat the commas being typed.
  const [tagsText, setTagsText] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: items, isLoading } = useQuery({
    queryKey: ["admin-menu-items"],
    queryFn: () => fetchMenuItems({ includeUnavailable: true }),
    enabled: isStaff,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["admin-menu-items"] });

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setTagsText("");
    setFormError(null);
  }

  const createMutation = useMutation({
    mutationFn: createMenuItem,
    onSuccess: () => {
      invalidate();
      resetForm();
    },
    onError: (err: any) => setFormError(err?.response?.data?.error || "Couldn't save the dish."),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<MenuItemInput> }) =>
      updateMenuItem(id, input),
    onSuccess: () => {
      invalidate();
      resetForm();
    },
    onError: (err: any) => setFormError(err?.response?.data?.error || "Couldn't update the dish."),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      toggleAvailability(id, isAvailable),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMenuItem,
    onSuccess: invalidate,
  });

  if (!user) return <Navigate to="/login" replace />;
  if (!isStaff) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <p className="font-display text-2xl italic text-cream">Staff access required</p>
        <p className="mt-3 text-sage">Your account doesn't have permission to manage the menu.</p>
      </div>
    );
  }

  function startEdit(item: MenuItem) {
    setFormError(null);
    setTagsText(item.dietaryTags.join(", "));
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      priceKes: item.priceKes,
      category: item.category,
      dietaryTags: item.dietaryTags,
      imageUrl: item.imageUrl,
      isAvailable: item.isAvailable,
    });
    // The form sits above a long list, so bring it into view.
    formRef.current?.scrollIntoView({ block: "start" });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const input = {
      ...form,
      dietaryTags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };
    if (editingId) {
      updateMutation.mutate({ id: editingId, input });
    } else {
      createMutation.mutate(input);
    }
  }

  const saving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">Admin</p>
          <h1 className="mt-3 font-display text-4xl italic text-cream">Menu management</h1>
          <p className="mt-2 text-sm text-sage">
            Signed in as {user.name} · {user.role}
          </p>
        </div>
        <button
          onClick={logout}
          className="rounded-full border border-cream/20 px-5 py-2 font-mono text-xs uppercase tracking-widest text-sage transition-colors hover:border-ember hover:text-ember"
        >
          Sign out
        </button>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[380px_1fr]">
        {/* Form */}
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="h-fit scroll-mt-24 rounded-2xl border border-cream/10 bg-canopy-solid p-6"
        >
          <h2 className="font-display text-lg italic text-cream">
            {editingId ? "Edit dish" : "Add a dish"}
          </h2>

          <div className="mt-5 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">Name</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-lg border border-cream/20 bg-transparent px-3 py-2 text-sm text-cream focus:border-ember focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">
                Description
              </span>
              <textarea
                required
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="rounded-lg border border-cream/20 bg-transparent px-3 py-2 text-sm text-cream focus:border-ember focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">
                Price (KSh)
              </span>
              <input
                required
                type="number"
                min={1}
                value={form.priceKes || ""}
                onChange={(e) => setForm({ ...form, priceKes: Number(e.target.value) })}
                className="rounded-lg border border-cream/20 bg-transparent px-3 py-2 text-sm text-cream focus:border-ember focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as MenuItem["category"] })}
                className="rounded-lg border border-cream/20 bg-bark-deep px-3 py-2 text-sm text-cream focus:border-ember focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">
                Dietary tags (comma-separated)
              </span>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="vegan, gluten-free, spicy"
                className="rounded-lg border border-cream/20 bg-transparent px-3 py-2 text-sm text-cream placeholder:text-sage/40 focus:border-ember focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-widest text-sage">
                Image URL
              </span>
              <input
                required
                type="url"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://images.unsplash.com/…"
                className="rounded-lg border border-cream/20 bg-transparent px-3 py-2 text-sm text-cream placeholder:text-sage/40 focus:border-ember focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                className="accent-ember"
              />
              <span className="text-sm text-sage">Available on the live menu</span>
            </label>

            {formError && <p className="text-sm text-ember">{formError}</p>}

            <div className="mt-2 flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-full bg-ember px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-bark-deep transition-colors hover:bg-ember-light disabled:opacity-60"
              >
                {saving ? "Saving…" : editingId ? "Save changes" : "Add dish"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-full border border-cream/20 px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-sage hover:border-ember hover:text-ember"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>

        {/* List */}
        <div>
          {isLoading && <p className="text-sage">Loading menu…</p>}
          <div className="flex flex-col gap-3">
            {items?.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-4 rounded-xl border border-cream/10 bg-canopy-solid p-4"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-16 w-16 rounded-lg object-cover"
                />
                <div className="min-w-[180px] flex-1">
                  <p className="font-display text-base italic text-cream">{item.name}</p>
                  <p className="font-mono text-xs text-sage">
                    KSh {item.priceKes.toLocaleString()} · {item.category}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-widest ${
                    item.isAvailable ? "bg-sage/20 text-sage" : "bg-ember/20 text-ember"
                  }`}
                >
                  {item.isAvailable ? "Available" : "86'd"}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleMutation.mutate({ id: item.id, isAvailable: !item.isAvailable })}
                    className="rounded-full border border-cream/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-sage hover:border-ember hover:text-ember"
                  >
                    {item.isAvailable ? "86 it" : "Restore"}
                  </button>
                  <button
                    onClick={() => startEdit(item)}
                    className="rounded-full border border-cream/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-sage hover:border-ember hover:text-ember"
                  >
                    Edit
                  </button>
                  {user.role !== "STAFF" && (
                    <button
                      onClick={() => {
                        if (confirm(`Remove "${item.name}" permanently?`)) {
                          deleteMutation.mutate(item.id);
                        }
                      }}
                      className="rounded-full border border-cream/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-sage hover:border-ember hover:text-ember"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
