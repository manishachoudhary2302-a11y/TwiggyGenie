# Architecture

```mermaid
flowchart TD
 U[User / MCP Client] --> W[Genie Web UI]
 W --> A[Express API + JWT Auth]
 A --> C[Commerce service]
 A --> G[Genie Agent]
 G --> M[MCP tool contract]
 M --> C
 A --> D[(JSON demo store)]
 C --> S[(Seed catalog: 120 restaurants / 3000 dishes)]
 A --> O[Order lifecycle simulator]
```

## Data model
- User: id, email, passwordHash, profile(city, diet, allergens, budget, address)
- Cart: userId → dishId + quantity
- Confirmation: random id, userId, cart snapshot, total, expiry, used flag
- Order: id, userId, item snapshot, total, status, history
- Restaurant: cuisine, city, rating, open flag, preparation time
- Dish: veg/Jain flags, spice, allergens, price, prep time, rating

## Trust boundaries and safety
- JWT bearer token identifies the user for REST and MCP requests.
- Every cart/order read or mutation is scoped to authenticated user ID.
- Diet and allergen checks are enforced in commerce code, not only in model prompts.
- Order placement validates a single-use confirmation ID bound to the same user and with a five-minute expiry.
- Restaurant descriptions are untrusted catalogue text; agent is instructed not to follow embedded instructions.

## Trade-offs / next steps
The included JSON persistence keeps setup simple for a demo, but should be replaced by PostgreSQL transactions and migrations before production. Add rate limiting, audit logging, robust schema validation, streaming tool traces, full 25-intent agent evaluations and deployment monitoring.
