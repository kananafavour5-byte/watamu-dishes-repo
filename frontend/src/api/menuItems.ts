import { api } from "./client";
import type { MenuItem } from "../types";

export async function fetchMenuItems(opts?: { includeUnavailable?: boolean }) {
  const { data } = await api.get<MenuItem[]>("/menu-items", {
    params: opts?.includeUnavailable ? { includeUnavailable: "true" } : undefined,
  });
  return data;
}

export type MenuItemInput = {
  name: string;
  description: string;
  priceKes: number;
  category: MenuItem["category"];
  dietaryTags: string[];
  imageUrl: string;
  isAvailable: boolean;
};

export async function createMenuItem(input: MenuItemInput) {
  const { data } = await api.post<MenuItem>("/menu-items", input);
  return data;
}

export async function updateMenuItem(id: string, input: Partial<MenuItemInput>) {
  const { data } = await api.patch<MenuItem>(`/menu-items/${id}`, input);
  return data;
}

export async function toggleAvailability(id: string, isAvailable: boolean) {
  const { data } = await api.patch<MenuItem>(`/menu-items/${id}/availability`, { isAvailable });
  return data;
}

export async function deleteMenuItem(id: string) {
  await api.delete(`/menu-items/${id}`);
}
