import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from "react";
import type { MenuItem } from "../types";

export interface CartLine {
  menuItemId: string;
  name: string;
  priceKes: number;
  imageUrl: string;
  qty: number;
  modifiers: string[];
}

interface CartContextValue {
  lines: CartLine[];
  totalKes: number;
  itemCount: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: MenuItem, modifiers?: string[]) => void;
  updateQty: (menuItemId: string, qty: number) => void;
  removeItem: (menuItemId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function readStored(): CartLine[] {
  try {
    const raw = localStorage.getItem("watamu_cart");
    return raw ? (JSON.parse(raw) as CartLine[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(readStored());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const persist = useCallback((next: CartLine[]) => {
    localStorage.setItem("watamu_cart", JSON.stringify(next));
    setLines(next);
  }, []);

  const addItem = useCallback(
    (item: MenuItem, modifiers: string[] = []) => {
      setLines((prev) => {
        const existing = prev.find((l) => l.menuItemId === item.id);
        const next = existing
          ? prev.map((l) => (l.menuItemId === item.id ? { ...l, qty: l.qty + 1 } : l))
          : [
              ...prev,
              {
                menuItemId: item.id,
                name: item.name,
                priceKes: item.priceKes,
                imageUrl: item.imageUrl,
                qty: 1,
                modifiers,
              },
            ];
        localStorage.setItem("watamu_cart", JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const updateQty = useCallback((menuItemId: string, qty: number) => {
    setLines((prev) => {
      const next =
        qty <= 0
          ? prev.filter((l) => l.menuItemId !== menuItemId)
          : prev.map((l) => (l.menuItemId === menuItemId ? { ...l, qty } : l));
      localStorage.setItem("watamu_cart", JSON.stringify(next));
      return next;
    });
  }, []);

  const removeItem = useCallback((menuItemId: string) => {
    setLines((prev) => {
      const next = prev.filter((l) => l.menuItemId !== menuItemId);
      localStorage.setItem("watamu_cart", JSON.stringify(next));
      return next;
    });
  }, []);

  const clear = useCallback(() => persist([]), [persist]);

  const totalKes = useMemo(() => lines.reduce((sum, l) => sum + l.priceKes * l.qty, 0), [lines]);
  const itemCount = useMemo(() => lines.reduce((sum, l) => sum + l.qty, 0), [lines]);

  return (
    <CartContext.Provider value={{ lines, totalKes, itemCount, isDrawerOpen, openDrawer, closeDrawer, addItem, updateQty, removeItem, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
