import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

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

export function createMcpServer(userId) {
  const server = new McpServer({
    name: "twiggy-genie",
    version: "1.0.0"
  });

  const registerTool = (name, description, schema, handler) => {
    server.tool(name, description, schema, async (args) => {
      try {
        const result = await handler(args);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result)
            }
          ]
        };
      } catch (error) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: error.message || "Tool execution failed"
            }
          ]
        };
      }
    });
  };

  registerTool(
    "search_restaurants",
    "Search open restaurants by city, cuisine, budget and delivery ETA.",
    {
      city: z.string().optional(),
      cuisine: z.string().optional(),
      veg: z.boolean().optional(),
      budget: z.number().positive().optional(),
      minRating: z.number().min(0).max(5).optional(),
      maxEta: z.number().positive().optional()
    },
    (args) => searchRestaurants(args)
  );

  registerTool(
    "get_menu",
    "Get dishes available at a restaurant.",
    {
      restaurantId: z.string(),
      veg: z.boolean().optional()
    },
    (args) => getMenu(args.restaurantId, args)
  );

  registerTool(
    "add_to_cart",
    "Add a dish to the authenticated user's cart after diet and allergen checks.",
    {
      dishId: z.string(),
      quantity: z.number().int().min(1).max(10).optional()
    },
    (args) => addToCart(userId, args)
  );

  registerTool(
    "view_cart",
    "View the authenticated user's shopping cart.",
    {},
    () => viewCart(userId)
  );

  registerTool(
    "preview_order",
    "Create an order preview and a temporary confirmation ID.",
    {},
    () => previewOrder(userId)
  );

  registerTool(
    "place_order",
    "Place an order using a valid, unexpired confirmation ID.",
    {
      confirmationId: z.string()
    },
    (args) => placeOrder(userId, args.confirmationId)
  );

  registerTool(
    "track_order",
    "Track an order belonging to the authenticated user.",
    {
      orderId: z.string()
    },
    (args) => trackOrder(userId, args.orderId)
  );

  registerTool(
    "cancel_order",
    "Cancel an eligible order belonging to the authenticated user.",
    {
      orderId: z.string()
    },
    (args) => cancelOrder(userId, args.orderId)
  );

  return server;
}

export async function handleMcp(req, res, userId) {
  const server = createMcpServer(userId);

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });

  res.on("close", () => {
    transport.close();
    server.close();
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}