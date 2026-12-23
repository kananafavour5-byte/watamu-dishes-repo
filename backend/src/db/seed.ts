import "dotenv/config";
import { db, sqlite } from "./client";
import { menuItems, users, tables } from "./schema";
import { hashPassword } from "../utils/auth";

async function seed() {
  console.log("Seeding Watamu Dishes database...");

  const items: (typeof menuItems.$inferInsert)[] = [
    {
      name: "Coastal Coconut Fish Curry",
      description:
        "Fresh tilapia simmered in a coconut-tomato curry with coriander and coastal spices, served with rice.",
      priceKes: 1450,
      category: "Mains",
      dietaryTags: "gluten-free",
      imageUrl: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Nyama Choma Platter",
      description: "Char-grilled goat and beef served with kachumbari and ugali, Nanyuki-style.",
      priceKes: 1800,
      category: "Grills",
      dietaryTags: "gluten-free,spicy",
      imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Pilau ya Nyama",
      description: "Spiced basmati rice slow-cooked with beef, cardamom, cloves, and cinnamon.",
      priceKes: 950,
      category: "Mains",
      dietaryTags: "gluten-free",
      imageUrl: "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Mukimo with Sukuma Wiki",
      description: "Mashed potatoes, maize, and greens folded together, served with sautéed collard greens.",
      priceKes: 650,
      category: "Vegetarian",
      dietaryTags: "vegan,gluten-free",
      imageUrl: "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Samosa Trio",
      description: "Beef, lentil, and vegetable samosas served with a tamarind dipping sauce.",
      priceKes: 450,
      category: "Starters",
      dietaryTags: "",
      imageUrl: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Mount Kenya Trout",
      description: "Pan-seared trout sourced from local Nanyuki farms, finished with lemon-herb butter.",
      priceKes: 1650,
      category: "Mains",
      dietaryTags: "gluten-free",
      imageUrl: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Grilled Vegetable Skewers",
      description: "Seasonal vegetables marinated in coastal spices, char-grilled and served with ugali.",
      priceKes: 700,
      category: "Vegetarian",
      dietaryTags: "vegan,gluten-free",
      imageUrl: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Tropical Fruit Juice",
      description: "Fresh passion fruit, mango, and pineapple blend, no added sugar.",
      priceKes: 350,
      category: "Drinks",
      dietaryTags: "vegan,gluten-free",
      imageUrl: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Dawa Cocktail",
      description: "Kenya's classic honey, lime, and vodka mix served over crushed ice.",
      priceKes: 600,
      category: "Drinks",
      dietaryTags: "",
      imageUrl: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Mandazi with Spiced Chai",
      description: "Warm coconut mandazi served with cardamom-ginger chai.",
      priceKes: 400,
      category: "Desserts",
      dietaryTags: "vegan",
      imageUrl: "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=1200&q=80",
      isAvailable: true,
    },
    {
      name: "Malindi-Style Grilled Prawns",
      description: "Jumbo prawns grilled with garlic, chili, and lime, coastal Kenya style.",
      priceKes: 2100,
      category: "Grills",
      dietaryTags: "gluten-free,spicy",
      imageUrl: "https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=1200&q=80",
      isAvailable: false,
    },
    {
      name: "Chocolate Mahamri Bites",
      description: "Bite-sized mahamri dusted with cocoa, served with a coconut cream dip.",
      priceKes: 500,
      category: "Desserts",
      dietaryTags: "vegan",
      imageUrl: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1200&q=80",
      isAvailable: true,
    },
  ];

  // Safe to re-run: orders keep their own copy of each dish, so the menu can be
  // replaced outright. Tables are referenced by reservations, so existing ones
  // are kept instead of deleted.
  db.transaction((tx) => {
    tx.delete(menuItems).run();
    tx.insert(menuItems).values(items).run();
  });
  console.log(`Inserted ${items.length} menu items.`);

  const tableRows: (typeof tables.$inferInsert)[] = [
    { label: "T1", capacity: 2, locationZone: "Garden Terrace" },
    { label: "T2", capacity: 2, locationZone: "Garden Terrace" },
    { label: "T3", capacity: 4, locationZone: "Main Dining" },
    { label: "T4", capacity: 4, locationZone: "Main Dining" },
    { label: "T5", capacity: 6, locationZone: "Main Dining" },
    { label: "T6", capacity: 8, locationZone: "Private Room" },
  ];
  await db.insert(tables).values(tableRows).onConflictDoNothing({ target: tables.label });
  console.log(`Ensured ${tableRows.length} tables exist.`);

  const existingOwner = await db.query.users.findFirst({
    where: (u, { eq }) => eq(u.email, "owner@watamudishes.co.ke"),
  });
  if (!existingOwner) {
    await db.insert(users).values({
      name: "Watamu Dishes Owner",
      email: "owner@watamudishes.co.ke",
      phone: "+254700000000",
      passwordHash: await hashPassword("ChangeMe123!"),
      role: "OWNER",
    });
    console.log("Created demo OWNER account: owner@watamudishes.co.ke / ChangeMe123!");
  }

  console.log("Seed complete.");
  sqlite.close();
}

seed().catch((err) => {
  console.error(err);
  sqlite.close();
  process.exit(1);
});
