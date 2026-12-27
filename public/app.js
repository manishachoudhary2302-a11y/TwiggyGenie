
let token = "";
let pendingConfirmation = "";

const $ = id => document.getElementById(id);

// API helper
async function api(path, options = {}) {
    const response = await fetch(path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}

// Display chat messages
function say(message, who = "bot") {
    const element = document.createElement("div");
    element.className = `bubble ${who}`;
    element.textContent = message;

    $("messages").append(element);
    $("messages").scrollTop = $("messages").scrollHeight;
}

// Enter application after login/signup
async function enter(data) {
    token = data.token;

    $("auth").hidden = true;
    $("app").hidden = false;

    $("messages").innerHTML = "";

    say(
        `Hi ${data.name || "there"}! Welcome to Twiggy Genie. What would you like to eat today?`
    );

    await refreshCart();
    await refreshRestaurants();
    await refreshOrderHistory();
}

// Signup
async function signup() {
    const name = $("name").value.trim();
    const email = $("email").value.trim();
    const password = $("password").value;

    if (!name || !email || !password) {
        alert("Please enter your name, email and password.");
        return;
    }

    if (password.length < 8) {
        alert("Password must contain at least 8 characters.");
        return;
    }

    const data = await api("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name, email, password })
    });

    await enter(data);
}

// Login
async function login() {
    const email = $("email").value.trim();
    const password = $("password").value;

    if (!email || !password) {
        alert("Please enter your email and password.");
        return;
    }

    const data = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
    });

    await enter(data);
}

// Authentication buttons
$("signup").onclick = () => {
    signup().catch(error => alert(error.message));
};

$("login").onclick = () => {
    login().catch(error => alert(error.message));
};

// Order History section
function createOrderHistorySection() {
    if ($("orderHistory")) return;

    const section = document.createElement("section");
    section.id = "orderHistory";
    section.style.cssText = `
        background: white;
        padding: 24px;
        margin: 24px 0;
        border-radius: 16px;
        border: 1px solid #eee;
    `;

    const header = document.createElement("div");
    header.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 18px;
    `;

    const title = document.createElement("h2");
    title.textContent = "📦 My Order History";

    const refreshButton = document.createElement("button");
    refreshButton.textContent = "Refresh";
    refreshButton.onclick = () => refreshOrderHistory();

    const list = document.createElement("div");
    list.id = "orderHistoryList";

    header.append(title, refreshButton);
    section.append(header, list);

    $("app").append(section);
}

// Load previous orders
async function refreshOrderHistory() {
    createOrderHistorySection();

    const list = $("orderHistoryList");
    list.textContent = "Loading your orders...";

    try {
        const orders = await api("/api/orders");

        list.innerHTML = "";

        if (!orders.length) {
            list.textContent = "You haven't placed any orders yet.";
            return;
        }

        orders.forEach(order => {
            const card = document.createElement("div");

            card.style.cssText = `
                border: 1px solid #eee;
                border-radius: 12px;
                padding: 16px;
                margin-bottom: 14px;
                background: #fffaf6;
            `;

            const orderId = document.createElement("h3");
            orderId.textContent = `Order #${order.id}`;

            const items = document.createElement("p");
            items.textContent = (order.items || [])
                .map(item => `${item.name} × ${item.quantity}`)
                .join(", ");

            const total = document.createElement("p");
            total.textContent = `Total: ₹${order.total}`;

            const status = document.createElement("p");
            status.textContent = `Status: ${order.status}`;

            const date = document.createElement("small");
            date.textContent = order.createdAt
                ? `Ordered on: ${new Date(order.createdAt).toLocaleString()}`
                : "Order date unavailable";

            card.append(orderId, items, total, status, date);
            list.append(card);
        });

    } catch (error) {
        list.textContent = "Unable to load order history: " + error.message;
    }
}
// Refresh cart
async function refreshCart() {
    const cart = await api("/api/cart");

    $("count").textContent = cart.items.reduce(
        (total, item) => total + item.quantity,
        0
    );

    $("total").textContent = "₹" + cart.total;
    $("cartitems").innerHTML = "";

    if (!cart.items.length) {
        $("cartitems").textContent = "Your cart is empty.";
        return;
    }

    cart.items.forEach(item => {
        const element = document.createElement("div");
        element.className = "cartline";

        element.textContent =
            `${item.name} × ${item.quantity} — ₹${item.lineTotal}`;

        $("cartitems").append(element);
    });
}

// Add dish to cart
async function addDishToCart(item, button) {
    try {
        button.disabled = true;

        await api("/api/cart/items", {
            method: "POST",
            body: JSON.stringify({
                dishId: item.id,
                quantity: 1
            })
        });

        await refreshCart();

        button.textContent = "Added ✓";

    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
    }
}

// Render food image cards
function renderMenuCards(items, headingText = "Available Dishes") {
    if (!Array.isArray(items) || !items.length) {
        say("No dishes available at the moment.");
        return;
    }

    const heading = document.createElement("div");
    heading.className = "menu-heading";
    heading.textContent = headingText;

    const grid = document.createElement("div");
    grid.className = "menu-grid";

    items.slice(0, 15).forEach(item => {
        const card = document.createElement("div");
        card.className = "menu-card";

        const img = document.createElement("img");

        img.alt = item.name;
        img.loading = "lazy";

        if (item.imageUrl) {
            img.src = item.imageUrl;
        } else {
            img.style.display = "none";
        }

        img.onerror = () => {
            img.style.display = "none";
        };

        const title = document.createElement("h3");
        title.textContent = item.name;

        const price = document.createElement("p");
        price.textContent = `₹${item.price}`;

        const details = document.createElement("p");

        details.textContent =
            `${item.veg ? "🟢 Vegetarian" : "🔴 Non-vegetarian"} · ${item.spiceLevel} spice`;

        const button = document.createElement("button");
        button.textContent = "Add to Cart";

        button.onclick = () => addDishToCart(item, button);

        card.append(img, title, price, details, button);
        grid.append(card);
    });

    $("messages").append(heading, grid);
    $("messages").scrollTop = $("messages").scrollHeight;
}

// View restaurant menu
async function menu(id, name) {
    const items = await api(`/api/restaurants/${id}/menu`);

    renderMenuCards(items, `${name} — Menu`);
}

// Refresh restaurants
async function refreshRestaurants() {
    const restaurants = await api("/api/restaurants");

    $("restaurants").innerHTML = "";

    restaurants.forEach(restaurant => {
        const element = document.createElement("div");
        element.className = "restaurant";

        const title = document.createElement("h3");
        title.textContent = restaurant.name;

        const details = document.createElement("p");
        details.textContent =
            `${restaurant.cuisine} · ${restaurant.city}`;

        const rating = document.createElement("p");
        rating.textContent =
            `⭐ ${restaurant.rating} · ${restaurant.estimatedEtaMinutes} min · Open`;

        const button = document.createElement("button");
        button.textContent = "View menu";

        button.onclick = () => {
            menu(restaurant.id, restaurant.name)
                .catch(error => say(error.message));
        };

        element.append(title, details, rating, button);

        $("restaurants").append(element);
    });
}

// Refresh restaurant button
$("refresh").onclick = () => {
    refreshRestaurants().catch(error => alert(error.message));
};

// Send message to Genie
async function send() {
    const message = $("prompt").value.trim();

    if (!message) return;

    $("prompt").value = "";

    say(message, "user");

    $("send").disabled = true;

    try {
        const data = await api("/api/agent/chat", {
            method: "POST",
            body: JSON.stringify({ message })
        });

        say(data.reply || "How can I help you?");

        // Show AI menu results as visual cards
        data.toolCalls?.forEach(call => {
            if (
                call.tool === "get_menu" &&
                Array.isArray(call.result)
            ) {
                renderMenuCards(
                    call.result,
                    "Genie's Food Recommendations"
                );
            }
        });

        // Show tool activity
        if (data.toolCalls?.length) {
            const trace = data.toolCalls.map(call =>
                `${call.tool}: ${call.error || "completed"}`
            ).join("\n");

            say("Genie actions:\n" + trace);
        }

        await refreshCart();

    } catch (error) {
        say("Sorry, " + error.message);
    } finally {
        $("send").disabled = false;
        $("prompt").focus();
    }
}

// Chat buttons
$("send").onclick = () => send();

$("prompt").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        send();
    }
});

// Preview order
$("preview").onclick = async () => {
    try {
        const data = await api("/api/orders/preview", {
            method: "POST",
            body: JSON.stringify({})
        });

        pendingConfirmation = data.confirmationId;

        $("confirmation").hidden = false;
        $("confirmation").innerHTML = "";

        const heading = document.createElement("b");
        heading.textContent = "Confirm your order?";

        const total = document.createElement("p");
        total.textContent = `Total: ₹${data.total}`;

        const expiry = document.createElement("p");
        expiry.textContent = "Confirmation expires in 5 minutes.";

        const button = document.createElement("button");
        button.textContent = "YES, PLACE ORDER";

        $("confirmation").append(heading, total, expiry, button);

        button.onclick = async () => {
            try {
                button.disabled = true;

                const order = await api("/api/orders", {
                    method: "POST",
                    body: JSON.stringify({
                        confirmationId: pendingConfirmation
                    })
                });

                const orderedItems = (order.items || [])
                    .map(item => `• ${item.name} × ${item.quantity} — ₹${item.lineTotal}`)
                    .join("\n");

                say(
                    `🎉 Your Order is Confirmed!\n\n` +
                     `Order #${order.orderNumber}\n\n` +
                    `🍽️ Ordered Items:\n${orderedItems}\n\n` +
                    `💰 Total Amount: ₹${order.total}\n\n` +
                    `Thank you for ordering with Twiggy Genie! 💗`
                );

                pendingConfirmation = "";
                $("confirmation").hidden = true;

                await refreshCart();
                await refreshOrderHistory();

            } catch (error) {
                alert(error.message);
                button.disabled = false;
            }
        };

    } catch (error) {
        alert(error.message);
    }
};
