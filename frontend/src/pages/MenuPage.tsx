import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchMenuItems } from "../api/menuItems";
import { MenuCard } from "../components/MenuCard";

const categories = ["All", "Starters", "Mains", "Grills", "Vegetarian", "Drinks", "Desserts"] as const;

export function MenuPage() {
  // The category lives in the URL so the home page can link straight to one.
  const [searchParams, setSearchParams] = useSearchParams();
  const category = categories.find((c) => c === searchParams.get("category")) ?? "All";
  const [dietary, setDietary] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const { data: items, isLoading, isError } = useQuery({
    queryKey: ["menu-items"],
    queryFn: () => fetchMenuItems(),
  });

  const dietaryOptions = useMemo(() => {
    if (!items) return [];
    const set = new Set<string>();
    items.forEach((item) => item.dietaryTags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    if (!items) return [];
    return items.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (dietary && !item.dietaryTags.includes(dietary)) return false;
      if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [items, category, dietary, search]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember">The menu</p>
      <h1 className="mt-4 font-display text-4xl italic text-cream md:text-5xl">
        Coastal recipes, KSh priced.
      </h1>

      {/* Filters */}
      <div className="mt-10 flex flex-col gap-4 border-b border-cream/10 pb-8 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setSearchParams(c === "All" ? {} : { category: c }, { replace: true })}
              className={`rounded-full border px-4 py-1.5 font-mono text-xs uppercase tracking-widest transition-colors ${
                category === c
                  ? "border-ember bg-ember text-bark-deep"
                  : "border-cream/20 text-sage hover:border-ember hover:text-ember"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search dishes…"
          className="w-full rounded-full border border-cream/20 bg-transparent px-4 py-2 text-sm text-cream placeholder:text-sage/50 focus:border-ember focus:outline-none md:w-64"
        />
      </div>

      {dietaryOptions.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-sage/70">Dietary:</span>
          <button
            onClick={() => setDietary(null)}
            className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
              dietary === null ? "bg-cream text-bark-deep" : "text-sage hover:text-ember"
            }`}
          >
            Any
          </button>
          {dietaryOptions.map((tag) => (
            <button
              key={tag}
              onClick={() => setDietary(tag)}
              className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                dietary === tag ? "bg-cream text-bark-deep" : "text-sage hover:text-ember"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* Results */}
      <div className="mt-14">
        {isLoading && <p className="text-sage">Loading the menu…</p>}
        {isError && (
          <p className="text-sage">
            Couldn't reach the kitchen right now — the API may not be running. Try again shortly.
          </p>
        )}
        {!isLoading && !isError && filtered.length === 0 && (
          <p className="text-sage">No dishes match those filters yet.</p>
        )}
        <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, i) => (
            <MenuCard key={item.id} item={item} rotate={i % 2 === 0 ? -6 : 5} />
          ))}
        </div>
      </div>
    </div>
  );
}
