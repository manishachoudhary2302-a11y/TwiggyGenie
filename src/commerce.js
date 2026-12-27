import crypto from "node:crypto";
import { load, save } from "./db.js";
import catalog from "../data/catalog.json" with { type: "json" };

const { restaurants, dishes } = catalog;

const clean = (r) => ({
  id: r.id,
  name: r.name,
  cuisine: r.cuisine,
  city: r.city,
  rating: r.rating,
  isOpen: r.isOpen,
  avgPrepMinutes: r.avgPrepMinutes
});

const normalize = (value) =>
  String(value || "").trim().toLowerCase();

const getEta = (restaurant) =>
  restaurant.avgPrepMinutes +
  Math.ceil(4 + (restaurant.id.charCodeAt(1) % 8));

function checkDiet(user, dish) {
  const diet = normalize(user.profile.diet);

  if (diet === "veg" && !dish.veg) {
    throw new Error("Vegetarian profile cannot add this dish.");
  }

  if (diet === "jain" && !dish.jainFriendly) {
    throw new Error("This dish is not marked Jain-friendly.");
  }
}

function checkAllergens(user, dish) {
  const userAllergens = (user.profile.allergens || []).map(normalize);
  const dishAllergens = (dish.allergens || []).map(normalize);

  const conflicts = dishAllergens.filter(
    allergen => userAllergens.includes(allergen)
  );

  if (conflicts.length) {
    throw new Error(
      `Allergen guardrail: dish contains ${conflicts.join(", ")}.`
    );
  }
}

export function searchRestaurants({
  city,
  cuisine,
  veg,
  budget,
  minRating = 0,
  maxEta = 999,
  spiceLevel,
  limit = 15
} = {}) {
  return restaurants
    .filter(r =>
      (!city || normalize(r.city) === normalize(city)) &&
      (
        !cuisine ||
        normalize(r.cuisine).includes(normalize(cuisine)) ||
        dishes.some(d =>
          d.restaurantId === r.id &&
          normalize(d.name).includes(normalize(cuisine))
        )
      ) &&
      r.rating >= minRating &&
      r.isOpen
    )
    .map(r => ({
      ...clean(r),
      estimatedEtaMinutes: getEta(r)
    }))
    .filter(r => r.estimatedEtaMinutes <= maxEta)
    .filter(r =>
      !budget ||
      dishes.some(d =>
        d.restaurantId === r.id &&
        d.price <= budget &&
        (veg !== true || d.veg) &&
        (!spiceLevel ||
          normalize(d.spiceLevel) === normalize(spiceLevel))
      )
    )
    .slice(0, Math.min(50, Math.max(1, limit)));
}

export function getMenu(
  restaurantId,
  { veg, spiceLevel, maxPrice } = {}
) {
  return dishes
    .filter(d => d.restaurantId === restaurantId)
    .filter(d => veg !== true || d.veg)
    .filter(d =>
      !spiceLevel ||
      normalize(d.spiceLevel) === normalize(spiceLevel)
    )
    .filter(d => !maxPrice || d.price <= maxPrice)
    .map(d => ({
      id: d.id,
      restaurantId: d.restaurantId,
      name: d.name,
      cuisine: d.cuisine,
      veg: d.veg,
      jainFriendly: d.jainFriendly,
      spiceLevel: d.spiceLevel,
      allergens: d.allergens || [],
      price: d.price,
      prepMinutes: d.prepMinutes,
      rating: d.rating,

      // Food image and photographer information
      imageUrl: d.imageUrl || null,
      photographer: d.photographer || null,
      photographerUrl: d.photographerUrl || null,
      photoUrl: d.photoUrl || null
    }));
}

export function addToCart(userId, { dishId, quantity = 1 }) {
  const db = load();

  const dish = dishes.find(d => d.id === dishId);

  if (!dish) {
    throw new Error("Dish not found.");
  }

  const user = db.users.find(u => u.id === userId);

  if (!user) {
    throw new Error("User not found.");
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    throw new Error("Quantity must be between 1 and 10.");
  }

  checkDiet(user, dish);
  checkAllergens(user, dish);

  const cart = db.carts[userId] || [];
  const existing = cart.find(x => x.dishId === dishId);

  if (existing) {
    if (existing.quantity + quantity > 10) {
      throw new Error("Maximum quantity per dish is 10.");
    }

    existing.quantity += quantity;
  } else {
    cart.push({ dishId, quantity });
  }

  db.carts[userId] = cart;
  save(db);

  return viewCart(userId);
}

export function viewCart(userId) {
  const db = load();
  const cart = db.carts[userId] || [];

  const lines = cart.map(item => {
    const dish = dishes.find(d => d.id === item.dishId);

    if (!dish) return null;

    return {
      ...dish,
      quantity: item.quantity,
      lineTotal: dish.price * item.quantity
    };
  }).filter(Boolean);

  return {
    items: lines,
    total: lines.reduce((sum, item) => sum + item.lineTotal, 0)
  };
}

export function previewOrder(userId) {
  const db = load();
  const user = db.users.find(u => u.id === userId);

  if (!user) {
    throw new Error("User not found.");
  }

  const cart = viewCart(userId);

  if (!cart.items.length) {
    throw new Error("Your cart is empty.");
  }

  // Recheck every dish before order confirmation.
  for (const item of cart.items) {
    checkDiet(user, item);
    checkAllergens(user, item);
  }

  // Handle null budget correctly.
  const budget = user.profile.budget == null
    ? null
    : Number(user.profile.budget);

  if (
    budget !== null &&
    Number.isFinite(budget) &&
    cart.total > budget
  ) {
    throw new Error(
      `Cart total ₹${cart.total} exceeds your budget ₹${budget}.`
    );
  }

  const confirmationId = crypto.randomBytes(24).toString("hex");

  db.confirmations[confirmationId] = {
    userId,
    cart,
    total: cart.total,
    expiresAt: Date.now() + 5 * 60 * 1000,
    used: false
  };

  save(db);

  return {
    confirmationId,
    expiresInSeconds: 300,
    cart,
    total: cart.total,
    message: "Review your order and explicitly confirm before placing it."
  };
}

export function placeOrder(userId, confirmationId) {
  const db = load();
  const confirmation = db.confirmations[confirmationId];

  if (
    !confirmation ||
    confirmation.userId !== userId ||
    confirmation.used ||
    confirmation.expiresAt < Date.now()
  ) {
    throw new Error("Valid, unexpired confirmation required.");
  }

  const user = db.users.find(u => u.id === userId);

  if (!user) {
    throw new Error("User not found.");
  }

  // Verify cart has not changed after preview.
  const currentCart = viewCart(userId);

  if (
    JSON.stringify(currentCart.items.map(x => [x.id, x.quantity])) !==
    JSON.stringify(confirmation.cart.items.map(x => [x.id, x.quantity]))
  ) {
    throw new Error("Cart changed. Please preview your order again.");
  }

  if (currentCart.total !== confirmation.total) {
    throw new Error("Order total changed. Please preview again.");
  }

    // Final safety checks before placing the order.
  for (const item of currentCart.items) {
    checkDiet(user, item);
    checkAllergens(user, item);
  }

  // Recheck the user's current profile budget.
  const budget = user.profile?.budget == null
    ? null
    : Number(user.profile.budget);

  if (
    budget !== null &&
    Number.isFinite(budget) &&
    currentCart.total > budget
  ) {
    throw new Error(
      `Cart total ₹${currentCart.total} exceeds your budget ₹${budget}.`
    );
  }

  confirmation.used = true;

  const now = new Date().toISOString();

  const order = {
    id: "TW" + Date.now().toString(36).toUpperCase(),
    orderNumber: String((db.orders?.length || 0) + 1).padStart(3, "0"),
    userId,
    items: confirmation.cart.items,
    total: confirmation.total,
    status: "PLACED",
    createdAt: now,
    history: [
      {
        status: "PLACED",
        at: now
      }
    ]
  };

  db.orders.push(order);
  db.carts[userId] = [];

  save(db);

  return order;
}

export function trackOrder(userId, orderId) {
  const db = load();

  const order = db.orders.find(
    o => o.id === orderId && o.userId === userId
  );

  if (!order) {
    throw new Error("Order not found.");
  }

  return order;
}

export function cancelOrder(userId, orderId) {
  const db = load();

  const order = db.orders.find(
    o => o.id === orderId && o.userId === userId
  );

  if (!order) {
    throw new Error("Order not found.");
  }

  if (!["PLACED", "ACCEPTED"].includes(order.status)) {
    throw new Error("This order can no longer be cancelled.");
  }

  order.status = "CANCELLED";

  order.history.push({
    status: "CANCELLED",
    at: new Date().toISOString()
  });

  save(db);

  return order;
}

export function allRestaurants() {
  return restaurants.map(clean);
}
