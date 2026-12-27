# Twiggy Genie — Round 2 implementation

An AI-first food-ordering demo with a commerce API, authenticated MCP endpoint and Genie chat.

## Important implementation notes
- `data/catalog.json` contains a deterministic **synthetic seed catalogue** of 120 restaurants and 3,000 dishes matching the requested field shape. It is not the official competition dataset; replace it with the official download when available.
- Authentication uses bcrypt password hashes and signed bearer JWTs. The evaluation-token endpoint creates isolated test users.
- Code-level diet/allergen guards run before cart insertion. Menu/restaurant descriptions are treated as untrusted data; the agent system instruction explicitly rejects embedded instructions.
- Orders require a server-generated, user-bound, single-use confirmation ID that expires after five minutes.
- Order lifecycle simulator advances orders every 45 seconds for demo purposes.
- The local evaluation script is a smoke test, **not** a claim that 25 full natural-language agent tasks passed. Run and report real results before submission.

## Requirements
Node.js 20+ and npm.

## Setup
```bash
npm install
cp .env.example .env
# Set a strong JWT_SECRET. Set GROQ_API_KEY to a free-tier Groq API key to enable AI tool calling.
npm run dev
```
Open http://localhost:3000. Create an account, choose city/diet/allergens/budget.

## Free AI
Create a Groq developer API key and put it in `.env` as `GROQ_API_KEY`. Free-tier availability and rate limits are controlled by the provider and may change. Without a key, catalog, cart and checkout still work; Genie clearly reports that AI is not configured.

## REST contract
- `POST /api/auth/signup`, `POST /api/auth/login`
- `POST /api/eval/token` body `{ "diet":"veg", "allergens":["peanuts"], "city":"Bengaluru", "budget":500 }` → `{ "token":"..." }`
- `GET /api/profile`, `PATCH /api/profile`
- `GET /api/restaurants`, `GET /api/restaurants/:id/menu`
- `GET /api/cart`, `POST /api/cart/items`
- `POST /api/orders/preview` → confirmation ID
- `POST /api/orders` body `{ "confirmationId":"..." }`
- `GET /api/orders/:id`, `POST /api/orders/:id/cancel`
- `POST /api/agent/chat` body `{ "message":"..." }`
- `GET/POST /mcp` Streamable HTTP MCP endpoint (Bearer token required)

## MCP tools
`search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.

For MCP Inspector, run the app and connect to `http://localhost:3000/mcp` with an Authorization header containing a token from `/api/eval/token`. MCP client compatibility should be verified against the installed Inspector/client version.

## Evaluation
Run `npm run eval` while the server is running. This currently performs 25 authenticated API smoke checks. It does not yet exercise all 25 sample intents through the AI/MCP flow or calculate model cost. Do not represent it as the full official evaluation.

## Before public deployment
Use a persistent database (PostgreSQL recommended), HTTPS, a strong secret, provider API key in host secrets, rate limiting, proper CORS, and persistent storage. This demo's JSON-file store is suitable for local testing only and may not be safe for concurrent production use.
