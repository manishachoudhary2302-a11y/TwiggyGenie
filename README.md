# 🍔 Twiggy Genie – AI-Powered Food Ordering Assistant

Twiggy Genie is an AI-powered food ordering web application that helps users discover restaurants, explore menus, manage a cart, and place and manage orders through a conversational assistant.

The project combines a web-based food commerce experience with AI-assisted recommendations and Model Context Protocol (MCP) integration.

---

## 🏠 Home Page

The home page introduces Twiggy Genie and allows users to create an account or log in before using the food-ordering experience.

![Twiggy Genie Home Page](Screenshot/00-home-page.png)

---

## ✨ Key Features

- **User Registration and Login:** Create an account and sign in securely.
- **AI Food Assistant:** Describe cravings and food requirements in natural language.
- **Restaurant Discovery:** Browse restaurants across supported cities and cuisines.
- **Menu Exploration:** View available dishes, prices, ratings, and delivery estimates.
- **Personalized Recommendations:** Match suggestions to dietary preferences and budget.
- **Dietary and Allergen Checks:** Apply food preference and allergen restrictions during supported ordering operations.
- **Smart Cart:** Add dishes, review quantities, and calculate the order total.
- **Order Preview:** Review the cart and total before confirming.
- **Order Confirmation:** Place an order only after explicit confirmation.
- **Order Tracking:** Ask Genie for the latest order status or track a selected order.
- **Order Cancellation:** Request cancellation of an eligible order.
- **Order History:** Review previous orders and their statuses.
- **MCP Integration:** Expose food-commerce actions through MCP tools for compatible clients.
- **Food Image Integration:** Support food imagery using Unsplash and Cloudinary integrations.

---

## 📸 Application Screenshots

### 1. Home Page
The landing page and account registration interface.

![Home Page](Screenshot/00-home-page.png)

### 2. Order Preview
Review the selected dishes and total amount before placing an order.

![Order Preview](Screenshot/01-order-preview.png)

### 3. Order Confirmation
View the confirmation message and order details after a successful order.

![Order Confirmation](Screenshot/02-order-confirmation.png)

### 4. Order Tracking
Ask Genie to check the latest order and display its current status.

![Order Tracking](Screenshot/03-order-tracking.png)

### 5. Order Cancellation
Request cancellation of an order through the assistant.

![Order Cancellation](Screenshot/04-order-cancellation.png)

### 6. Restaurant Discovery
Browse restaurants, cuisines, ratings, and delivery estimates.

![Restaurant Discovery](Screenshot/05-restaurant-discovery.png)

### 7. Order History
Review previous orders, totals, and statuses.

![Order History](Screenshot/06-order-history.png)

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| AI Integration | Groq API |
| AI Model | Configurable using `GROQ_MODEL` |
| AI Tool Integration | Model Context Protocol (MCP) |
| Authentication | JWT, bcryptjs |
| Validation | Zod |
| Image Services | Unsplash, Cloudinary |
| Data Storage | JSON-based application data |
| Configuration | dotenv |

---

## 🏗️ Project Structure

```text
Twiggy-Genie/
│
├── data/
│   ├── catalog.json
│   ├── dishes.csv
│   ├── restaurants.csv
│   ├── food-images.json
│   ├── runtime.json
│   └── unsplash-cache.json
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── scripts/
│   ├── eval.js
│   ├── test-cloudinary.js
│   └── upload-food-images.js
│
├── src/
│   ├── agent.js
│   ├── cloudinary.js
│   ├── commerce.js
│   ├── db.js
│   ├── mcp.js
│   ├── seed.js
│   ├── server.js
│   ├── simulator.js
│   ├── test-unsplash.js
│   └── unsplash.js
│
├── Screenshot/
│   ├── 00-home-page.png
│   ├── 01-order-preview.png
│   ├── 02-order-confirmation.png
│   ├── 03-order-tracking.png
│   ├── 04-order-cancellation.png
│   ├── 05-restaurant-discovery.png
│   └── 06-order-history.png
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/manishachoudhary2302-a11y/Twiggy-Genie.git
```

### 2. Open the Project Folder

```bash
cd Twiggy-Genie
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root using `.env.example` as a reference.

Add the required values for your local environment. For example:

```env
PORT=3000
JWT_SECRET=your-long-random-secret
GROQ_API_KEY=your-groq-api-key
GROQ_MODEL=your-supported-groq-model
PUBLIC_BASE_URL=http://localhost:3000
```

Add any other variables required by the enabled image integrations, following `.env.example`.

**Security:** Never commit `.env` or share API keys, JWT secrets, or Cloudinary credentials. Keep real credentials in local environment variables or your hosting provider's secret environment settings.

### 5. Start the Application

For normal startup:

```bash
npm start
```

For development with automatic server restarts:

```bash
npm run dev
```

### 6. Open in Your Browser

```text
http://localhost:3000
```

Create an account or log in to start using Twiggy Genie.

---

## 🔐 Security and Data Notes

- Passwords are hashed using bcryptjs.
- Authentication uses signed JWT tokens.
- Secret values are read from environment variables.
- Cart and order operations are associated with the authenticated user.
- Dietary and allergen checks are applied by the application during supported flows.
- Order placement requires an explicit confirmation step.
- Never commit `.env`, API keys, or other private credentials.

The application uses a JSON-based data store for this project/demo setup. Review the storage and deployment configuration before using it for production or concurrent real-world traffic.

---

## 🧪 Evaluation

The repository includes an evaluation/smoke-test script. Run it using:

```bash
npm run eval
```

Start the application first if the script requires a running server. Treat the script output as the checks it actually performs; do not describe it as a complete evaluation of every natural-language AI task unless those tasks have been tested.

---

## 🚀 Future Enhancements

- Persistent cloud database integration.
- Online payment gateway.
- Real-time delivery-partner and location tracking.
- Live restaurant and menu integrations.
- More extensive AI and MCP evaluation.
- Improved analytics and personalized recommendations.
- Production-grade monitoring, rate limiting, and deployment hardening.

---

## 🎯 Project Objective

Twiggy Genie explores how conversational AI and MCP-based tool integration can make food ordering more natural and convenient. Users can describe what they want in everyday language and use the assistant to discover food, manage their cart, and handle supported order actions.

---

## 👩‍💻 Author

**Manisha Choudhary**

GitHub: [@manishachoudhary2302-a11y](https://github.com/manishachoudhary2302-a11y)

---

## 📄 License

This project is maintained as a personal development project. No open-source license is granted unless a license file is added to the repository.
