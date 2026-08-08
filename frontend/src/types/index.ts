export type Role = "GUEST" | "STAFF" | "MANAGER" | "OWNER";

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  priceKes: number;
  category: "Starters" | "Mains" | "Grills" | "Vegetarian" | "Drinks" | "Desserts";
  dietaryTags: string[];
  imageUrl: string;
  isAvailable: boolean;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}
