import "dotenv/config";
import { load, save } from "./db.js";

import {
  searchRestaurants,
  getMenu,
  addToCart,
  viewCart,
  previewOrder,
  placeOrder,
  trackOrder,
  cancelOrder
} from "./commerce.js";

const MODEL =
  process.env.GROQ_MODEL || "openai/gpt-oss-20b";

const GROQ_URL =
  "https://api.groq.com/openai/v1/chat/completions";

// --------------------------------------
// NORMALIZATION
// --------------------------------------

const normalize = value =>
  String(value || "").trim().toLowerCase();

function isVegetarian(user) {
  const diet = normalize(user.profile?.diet);
  return ["veg", "vegetarian"].includes(diet);
}

function getDietPreference(user, message) {
  const text = normalize(message);

  const asksNonVeg =
    /\b(non[-\s]?veg|nonvegetarian|only non[-\s]?veg|non[-\s]?vegetarian)\b/.test(text);

  const asksVeg =
    /\b(vegetarian|veg)\b/.test(text) && !asksNonVeg;

  if (asksVeg) return "veg";
  if (asksNonVeg) return "nonveg";

  const profileDiet = normalize(user.profile?.diet);

  if (["veg", "vegetarian"].includes(profileDiet)) {
    return "veg";
  }

  if (["non-veg", "nonveg", "non vegetarian"].includes(profileDiet)) {
    return "nonveg";
  }

  return "all";
}

function getBudget(user, message) {
  const match = message.match(
    /(?:under|below|within|budget|₹|rs\.?)\s*₹?\s*(\d+)/i
  );

  if (match) return Number(match[1]);

  const profileBudget = user.profile?.budget;

  return profileBudget == null
    ? null
    : Number(profileBudget);
}

// --------------------------------------
// CRAVING DETECTION
// --------------------------------------

function detectCraving(message) {
  const text = normalize(message);

  if (
    /sweet|dessert|mithai|meetha|chocolate|cake|ice cream|gulab jamun|rasgulla|brownie/.test(text)
  ) {
    return "sweet";
  }

  if (
    /spicy|spice|hot food|teekha|masaledar|mirchi|chilli|chili/.test(text)
  ) {
    return "spicy";
  }

  if (
    /chinese|noodles|momos|manchurian|fried rice/.test(text)
  ) {
    return "chinese";
  }

  if (
    /healthy|salad|light food|soup|diet food/.test(text)
  ) {
    return "healthy";
  }

  if (
    /pizza|burger|sandwich|fast food/.test(text)
  ) {
    return "fastfood";
  }

  if (
    /anything|whatever|surprise me|kuch bhi|suggest|recommend|hungry|bhookh|craving|khane ka mann/.test(text)
  ) {
    return "mixed";
  }

  return null;
}

// --------------------------------------
// CRAVING MATCHING
// --------------------------------------

function matchesCraving(dish, craving) {
  const name = normalize(dish.name);
  const cuisine = normalize(dish.cuisine);

  switch (craving) {
    case "sweet":
      return (
        /sweet|dessert|cake|chocolate|ice cream|gulab|rasgulla|brownie|pastry|kheer|halwa|laddu|mithai|kulfi/.test(name) ||
        /dessert|bakery|sweet/.test(cuisine)
      );

    case "spicy":
      return (
        ["hot", "medium"].includes(
          normalize(dish.spiceLevel)
        )
      );

    case "chinese":
      return (
        /noodle|momo|manchurian|fried rice|chow mein|spring roll|chilli paneer|chilli chicken/.test(name) ||
        cuisine.includes("chinese")
      );

    case "healthy":
      return (
        /salad|soup|oats|sprout|fruit|grilled|steamed|healthy|quinoa/.test(name)
      );

    case "fastfood":
      return (
        /pizza|burger|sandwich|fries|wrap|roll/.test(name)
      );

    case "mixed":
      return true;

    default:
      return false;
  }
}

// --------------------------------------
// DIRECT MENU SEARCH
// No Groq call for common cravings
// --------------------------------------

function findCravingDishes(user, message, craving) {
  const city = user.profile?.city || undefined;
  const budget = getBudget(user, message);
  const dietPreference = getDietPreference(user, message);

  const restaurants = searchRestaurants({
    city,
    limit: 50
  });

  const userAllergens = (
    user.profile?.allergens || []
  ).map(normalize);

  const results = [];

  for (const restaurant of restaurants) {
    const menu = getMenu(restaurant.id, {
      ...(dietPreference === "veg" ? { veg: true } : {})
    });

    for (const dish of menu) {
      // Strict dietary preference
      if (dietPreference === "nonveg" && dish.veg === true) {
        continue;
      }

      if (dietPreference === "veg" && dish.veg !== true) {
        continue;
      }

      // Match requested food category
      if (!matchesCraving(dish, craving)) {
        continue;
      }

      // Enforce user's budget
    if (
       budget != null &&
       Number(dish.price) > Number(budget)
    ) {
       continue;
    }

      // Check allergies
      const dishAllergens = (
        dish.allergens || []
      ).map(normalize);

      const hasAllergen = dishAllergens.some(
        allergen => userAllergens.includes(allergen)
      );

      if (hasAllergen) continue;

      results.push({
        ...dish,
        restaurantName: restaurant.name,
        restaurantCity: restaurant.city,
        estimatedEtaMinutes:
          restaurant.estimatedEtaMinutes
      });
    }
  }

  // Remove duplicate dishes
  const unique = [
    ...new Map(
      results.map(dish => [dish.id, dish])
    ).values()
  ];

  return unique.slice(0, 12);
}

// --------------------------------------
// FRIENDLY CRAVING RESPONSE
// --------------------------------------

function cravingReply(craving, count) {
  const messages = {
    sweet: "Something sweet sounds lovely! 🍰 Here are some desserts for you.",

    spicy: "Let's make it spicy! 🌶️ Here are some spicy dishes.",

    chinese: "Chinese food sounds delicious! 🥢 Have a look at these options.",

    healthy: "Let's find something healthy and delicious! 🥗",

    fastfood: "Craving some fast food? 🍔 Here are your options.",

    mixed: "Let's explore something delicious! 😋 Here are some options."
  };

  if (count === 0) {
    return (
      "I couldn't find matching dishes in the current menu. " +
      "Try another food category or change your budget."
    );
  }

  return messages[craving] ||
    "Here are some food options for you!";
}

// --------------------------------------
// AI TOOL IMPLEMENTATIONS
// --------------------------------------

const tools = {
  search_restaurants: args =>
    searchRestaurants(args),

  get_menu: args =>
    getMenu(args.restaurantId, args),

  add_to_cart: (args, userId) =>
    addToCart(userId, args),

  view_cart: (args, userId) =>
    viewCart(userId),

  preview_order: (args, userId) => {
    const preview = previewOrder(userId);

    const db = load();

    const user = db.users.find(
      u => u.id === userId
    );

    if (!user) {
      throw new Error("User not found.");
    }

    user.pendingConfirmationId =
      preview.confirmationId;

    save(db);

    return preview;
  },

    track_order: (args, userId) => {
    const db = load();
    const suppliedId = String(args.orderId || "").replace(/^#/, "");

    const userOrders = db.orders.filter(
      order => order.userId === userId
    );

    if (!userOrders.length) {
      throw new Error("No orders found for this account.");
    }

    let order;

    if (!suppliedId) {
      order = userOrders.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      )[0];
    } else {
      order = userOrders.find(
        o =>
          o.id === args.orderId ||
          String(o.orderNumber) === suppliedId
      );
    }

    if (!order) {
      throw new Error("Order not found.");
    }

    return trackOrder(userId, order.id);
  },

  cancel_order: (args, userId) =>
    cancelOrder(userId, args.orderId)
};

// --------------------------------------
// COMPACT TOOL DEFINITIONS
// --------------------------------------

const definitions = [
  {
    type: "function",
    function: {
      name: "add_to_cart",
      description: "Add a selected dish to cart.",
      parameters: {
        type: "object",
        properties: {
          dishId: { type: "string" },
          quantity: { type: "integer" }
        },
        required: ["dishId"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "view_cart",
      description: "View the user's cart.",
      parameters: {
        type: "object",
        properties: {},
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "preview_order",
      description: "Preview cart before confirmation.",
      parameters: {
        type: "object",
        properties: {},
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "track_order",
      description: "Track an order by its ID or displayed order number. If the user asks for their latest order, call this tool without an orderId.",
      parameters: {
        type: "object",
        properties: {
          orderId: { type: "string" }
        },
        required: []
      }
    }
  },
  {
    type: "function",
    function: {
      name: "cancel_order",
      description: "Cancel an eligible order.",
      parameters: {
        type: "object",
        properties: {
          orderId: { type: "string" }
        },
        required: ["orderId"]
      }
    }
  }
];

// --------------------------------------
// SHORT SYSTEM PROMPT
// --------------------------------------

function getSystemPrompt(user) {
  const profile = user.profile || {};

  return `
You are Twiggy Genie, a friendly food ordering assistant.

Customer: ${user.name || "Customer"}
City: ${profile.city || "Not specified"}
Diet: ${profile.diet || "Not specified"}
Allergies: ${(profile.allergens || []).join(", ") || "None"}
Budget: ${profile.budget ?? "Not specified"}

Rules:
- Be friendly and concise.
- Never invent food, prices or order details.
- Respect dietary preferences and allergies.
- Use actual tool results.
- Use add_to_cart only for a dish the user selected.
- Preview before placing an order.
- Never place an order without explicit confirmation.
- Do not claim an order is placed without confirmation from the backend.
- Never use Markdown tables in order tracking responses.
- Show order details using simple bullet points.
- Clearly display order number, items, quantities, prices, total and status.
- Never display raw Markdown table syntax to the customer.
`;
}

// --------------------------------------
// GROQ REQUEST
// --------------------------------------

async function callGroq(messages) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is missing in .env");
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`
    },

    body: JSON.stringify({
      model: MODEL,
      messages,
      tools: definitions,
      tool_choice: "auto",
      temperature: 0.3,
      max_tokens: 250
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || "Groq API request failed."
    );
  }

  return data.choices?.[0]?.message;
}

// --------------------------------------
// SAVE CHAT HISTORY
// --------------------------------------

function saveChat(user, text, reply) {
  if (!user.chatHistory) {
    user.chatHistory = [];
  }

  user.chatHistory.push(
    { role: "user", content: text },
    { role: "assistant", content: reply }
  );

  // Keep only the latest 4 messages
  user.chatHistory = user.chatHistory.slice(-4);

  const db = load();

  const index = db.users.findIndex(
    u => u.id === user.id
  );

  if (index !== -1) {
    db.users[index].chatHistory = user.chatHistory;
    db.users[index].pendingConfirmationId =
      user.pendingConfirmationId || null;

    save(db);
  }
}

// --------------------------------------
// MAIN GENIE FUNCTION
// --------------------------------------

export async function askGenie(userId, message) {
  const db = load();

  const user = db.users.find(
    u => u.id === userId
  );

  if (!user) {
    throw new Error("User not found.");
  }

  if (!user.chatHistory) {
    user.chatHistory = [];
  }

  const text = String(message || "").trim();

  if (!text) {
    throw new Error("Please enter a message.");
  }

  const normalizedMessage = normalize(text);

  // ------------------------------------
  // ORDER CONFIRMATION
  // ------------------------------------

  const confirmationWords = [
    "yes",
    "yes please",
    "confirm",
    "confirm order",
    "place order",
    "proceed"
  ];

  if (
    user.pendingConfirmationId &&
    confirmationWords.includes(normalizedMessage)
  ) {
    const order = placeOrder(
      userId,
      user.pendingConfirmationId
    );

    user.pendingConfirmationId = null;

    
    const orderedItems = order.items
       .map(item => `• ${item.name} × ${item.quantity} — ₹${item.lineTotal}`)
       .join("\n");

    const reply =
       `🎉 Your order has been placed successfully!\n\n` +
       `🍽️ Your Ordered Items:\n${orderedItems}\n\n` +
       `💰 Total Amount: ₹${order.total}\n` +
       `🧾 Order ID: ${order.id}\n\n` +
       `Thank you for ordering with Twiggy Genie! ❤️`;

    user.chatHistory.push(
      { role: "user", content: text },
      { role: "assistant", content: reply }
    );

    user.chatHistory = user.chatHistory.slice(-4);

    save(db);

    return {
      reply,
      toolCalls: [
        {
          tool: "place_order",
          status: "completed",
          result: order
        }
      ]
    };
  }

  // ------------------------------------
  // ORDER REJECTION
  // ------------------------------------

  const rejectionWords = [
    "no",
    "no thanks",
    "cancel",
    "don't place",
    "do not place"
  ];

  if (
    user.pendingConfirmationId &&
    rejectionWords.includes(normalizedMessage)
  ) {
    user.pendingConfirmationId = null;

    const reply =
      "No problem! Your order has not been placed.";

    user.chatHistory.push(
      { role: "user", content: text },
      { role: "assistant", content: reply }
    );

    user.chatHistory = user.chatHistory.slice(-4);

    save(db);

    return {
      reply,
      toolCalls: []
    };
  }

  // ------------------------------------
  // DIRECT CRAVING HANDLER
  // ------------------------------------

  const craving = detectCraving(text);

  if (craving) {
    const dishes = findCravingDishes(
      user,
      text,
      craving
    );

    const reply = cravingReply(
      craving,
      dishes.length
    );

    saveChat(user, text, reply);

    return {
      reply,

      toolCalls: dishes.length
        ? [
            {
              tool: "get_menu",
              status: "completed",
              result: dishes
            }
          ]
        : []
    };
  }

  // ------------------------------------
  // NORMAL AI CHAT
  // ------------------------------------

  const messages = [
    {
      role: "system",
      content: getSystemPrompt(user)
    },

    ...user.chatHistory.slice(-4),

    {
      role: "user",
      content: text
    }
  ];

  const executedTools = [];

  let finalReply = "";

  for (let attempt = 0; attempt < 3; attempt++) {
    const assistantMessage =
      await callGroq(messages);

    if (!assistantMessage) {
      throw new Error("Genie did not return a response.");
    }

    messages.push(assistantMessage);

    const toolCalls =
      assistantMessage.tool_calls || [];

    if (!toolCalls.length) {
      finalReply =
        assistantMessage.content ||
        "How can I help you with your food order?";

      break;
    }

    for (const toolCall of toolCalls) {
      const toolName = toolCall.function.name;

      let args = {};

      try {
        args = JSON.parse(
          toolCall.function.arguments || "{}"
        );
      } catch {
        throw new Error("Invalid tool arguments received.");
      }

      if (!tools[toolName]) {
        throw new Error(`Unknown tool: ${toolName}`);
      }

      try {
        const result = await tools[toolName](
          args,
          userId
        );

        executedTools.push({
          tool: toolName,
          status: "completed",
          result
        });

        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(result)
        });

      } catch (error) {
        executedTools.push({
          tool: toolName,
          status: "failed",
          error: error.message
        });

        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify({
            error: error.message
          })
        });
      }
    }
  }

  if (!finalReply) {
    finalReply =
      "I can help you explore food or manage your order. What would you like to do?";
  }

  saveChat(user, text, finalReply);

  return {
    reply: finalReply,
    toolCalls: executedTools
  };
}