import fs from "node:fs";
import path from "node:path";
import { searchFoodImages } from "./unsplash.js";

const cuisines = [
  "North Indian", "South Indian", "Chinese", "Italian",
  "Street Food", "Bengali", "Punjabi", "Continental"
];

const cities = [
  "Bengaluru", "Mumbai", "Delhi",
  "Hyderabad", "Pune", "Chennai"
];

const names = [
  "Meghana's Kitchen", "Spice Route", "Green Bowl",
  "Urban Tadka", "Dosa Corner", "Wok Express",
  "The Curry Leaf", "Paneer Palace", "Biryani House",
  "Cafe Juniper", "Masala Junction", "Little Italy"
];

const dishes = [
  "Paneer Tikka", "Veg Biryani", "Masala Dosa",
  "Dal Makhani", "Hakka Noodles", "Margherita Pizza",
  "Chole Bhature", "Idli Sambar", "Aloo Paratha",
  "Mushroom Pepper Fry", "Chicken Biryani", "Egg Curry",
  "Jain Thali", "Veg Pulao", "Schezwan Rice",
  "Butter Naan", "Gobi Manchurian", "Rajma Chawal",
  "Fish Curry", "Pav Bhaji", "Kadai Paneer",
  "Lemon Rice", "Veg Momos", "Palak Paneer",
  "Tandoori Chicken"
];

const allergens = [
  "peanuts", "milk", "gluten", "soy",
  "tree nuts", "sesame", "eggs", "shellfish"
];

// Fallback images in case an API search fails.
const fallbackImages = {
  biryani: "https://images.unsplash.com/photo-1563379091339-03246963d96c?auto=format&fit=crop&w=800&q=80",
  pizza: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80",
  noodles: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
  paneer: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
  dosa: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80",
  momos: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=800&q=80",
  dessert: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
  chicken: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80",
  thali: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
  default: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80"
};

function getFallbackImage(name) {
  const dish = name.toLowerCase();

  if (dish.includes("biryani")) return fallbackImages.biryani;
  if (dish.includes("pizza")) return fallbackImages.pizza;
  if (dish.includes("noodles") || dish.includes("schezwan")) return fallbackImages.noodles;
  if (dish.includes("paneer")) return fallbackImages.paneer;
  if (dish.includes("dosa") || dish.includes("idli")) return fallbackImages.dosa;
  if (dish.includes("momos")) return fallbackImages.momos;
  if (dish.includes("cake") || dish.includes("dessert")) return fallbackImages.dessert;
  if (dish.includes("chicken") || dish.includes("fish") || dish.includes("egg")) return fallbackImages.chicken;
  if (dish.includes("thali")) return fallbackImages.thali;

  return fallbackImages.default;
}

const DATA_DIR = "data";
const CACHE_FILE = path.join(DATA_DIR, "unsplash-cache.json");

fs.mkdirSync(DATA_DIR, { recursive: true });

// Load previously saved image searches.
let imageCache = {};

if (fs.existsSync(CACHE_FILE)) {
  try {
    imageCache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
  } catch {
    console.log("Old image cache could not be read. Creating a new cache.");
  }
}

// Search each unique dish only once.
// Each search returns up to 10 images.
async function buildImagePools() {
  const imagePools = {};

  for (const dish of dishes) {
    if (imageCache[dish]?.length) {
      imagePools[dish] = imageCache[dish];
      console.log(`Using cached images: ${dish}`);
      continue;
    }

    try {
      console.log(`Searching Unsplash: ${dish}`);

      const results = await searchFoodImages(dish, 10);

      imageCache[dish] = results;

      // Save after every successful search.
      fs.writeFileSync(
        CACHE_FILE,
        JSON.stringify(imageCache, null, 2)
      );

      imagePools[dish] = results;

      // Small pause between API requests.
      await new Promise(resolve => setTimeout(resolve, 400));

    } catch (error) {
      console.error(`Image search failed for ${dish}:`, error.message);

      imageCache[dish] = [];
      imagePools[dish] = [];
    }
  }

  return imagePools;
}

function getImageForDish(name, imagePools, occurrence) {
  const images = imagePools[name] || [];

  if (images.length > 0) {
    const selected = images[0];

    return {
      imageUrl: selected.imageUrl,
      photographer: selected.photographer,
      photographerUrl: selected.photographerUrl,
      photoUrl: selected.photoUrl
    };
  }

  return {
    imageUrl: getFallbackImage(name),
    photographer: null,
    photographerUrl: null,
    photoUrl: null
  };
}

async function seed() {
  console.log("\nStarting Twiggy Genie database generation...\n");

  const imagePools = await buildImagePools();

  const rows = [];

  for (let i = 0; i < 120; i++) {
    const city = cities[i % 6];
    const cuisine = cuisines[i % cuisines.length];

    const restaurant =
      names[i % names.length] +
      (i >= 12 ? ` ${Math.floor(i / 12) + 1}` : "");

    rows.push({
      id: `r${String(i + 1).padStart(3, "0")}`,
      name: restaurant,
      cuisine,
      city,
      rating: Number((3.5 + (i % 15) / 10).toFixed(1)),
      deliveryFee: i % 4 === 0 ? 0 : 29 + (i % 3) * 10,
      avgPrepMinutes: 15 + i % 21,
      isOpen: i % 17 !== 0,
      description: `Popular ${cuisine} restaurant in ${city}.`
    });
  }

  const items = [];
  const occurrenceCounts = {};

  for (let i = 0; i < 3000; i++) {
    const r = rows[i % 120];
    const name = dishes[i % dishes.length];

    const occurrence = occurrenceCounts[name] || 0;
    occurrenceCounts[name] = occurrence + 1;

    const veg = ![
      "Chicken Biryani",
      "Egg Curry",
      "Fish Curry",
      "Tandoori Chicken"
    ].includes(name);

    const jain =
      name.toLowerCase().includes("jain") ||
      ["Paneer Tikka", "Veg Pulao", "Lemon Rice"].includes(name);

    const foodImage = getImageForDish(
      name,
      imagePools,
      occurrence
    );

    items.push({
      id: `d${String(i + 1).padStart(4, "0")}`,
      restaurantId: r.id,
      name: `${name}${i >= 25 ? ` ${Math.floor(i / 25) + 1}` : ""}`,
      cuisine: r.cuisine,
      veg,
      jainFriendly: jain,
      spiceLevel: ["mild", "medium", "hot"][(Math.floor(i / 120) + (i % 120)) % 3],
      allergens: veg
        ? (i % 3 === 0 ? ["milk"] : i % 3 === 1 ? ["gluten"] : [])
        : ["milk"],
      price: 79 + (i % 18) * 25,
      prepMinutes: 10 + i % 25,
      rating: Number((3.6 + (i % 14) / 10).toFixed(1)),

      ...foodImage,

      description: "Freshly prepared menu item."
    });
  }

  const out = {
    restaurants: rows,
    dishes: items
  };

  fs.writeFileSync(
    path.join(DATA_DIR, "catalog.json"),
    JSON.stringify(out, null, 2)
  );

  fs.writeFileSync(
    path.join(DATA_DIR, "restaurants.csv"),
    "id,name,cuisine,city,rating,avgPrepMinutes,isOpen\n" +
    rows.map(x =>
      [
        x.id, x.name, x.cuisine, x.city,
        x.rating, x.avgPrepMinutes, x.isOpen
      ].join(",")
    ).join("\n")
  );

  fs.writeFileSync(
    path.join(DATA_DIR, "dishes.csv"),
    "id,restaurantId,name,cuisine,veg,jainFriendly,spiceLevel,allergens,price,prepMinutes,rating,imageUrl\n" +
    items.map(x =>
      [
        x.id,
        x.restaurantId,
        x.name,
        x.cuisine,
        x.veg,
        x.jainFriendly,
        x.spiceLevel,
        x.allergens.join(";"),
        x.price,
        x.prepMinutes,
        x.rating,
        x.imageUrl
      ].join(",")
    ).join("\n")
  );

  const uniqueImages = new Set(items.map(x => x.imageUrl));

  console.log("\n========== SEED COMPLETE ==========");
  console.log("Restaurants:", rows.length);
  console.log("Dishes:", items.length);
  console.log("Unique image URLs:", uniqueImages.size);
  console.log("Image cache:", CACHE_FILE);
  console.log("===================================\n");
}

seed().catch(error => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});
