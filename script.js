/* =========================================================
   ALL ABOUT NAILS — SHARED WEBSITE JAVASCRIPT
   Add this to every HTML page before </body>:

   <script src="script.js" defer></script>
   ========================================================= */

(() => {
    "use strict";

    const CART_KEY = "aanCart";
    const WISHLIST_KEY = "aanWishlist";

    // PRODUCT CATALOGUE
    const PRODUCTS = [{
            id: "blush",
            name: "Blush Bloom",
            desc: "Soft blush-pink handmade press-on set.",
            price: 799,
            emoji: "🌸",
            image: ""
        },
        {
            id: "midnight",
            name: "Midnight Muse",
            desc: "Deep navy details for an elegant statement.",
            price: 899,
            emoji: "🌙",
            image: ""
        },
        {
            id: "pearl",
            name: "Pearl Whisper",
            desc: "Pearl-inspired details with a delicate finish.",
            price: 849,
            emoji: "🤍",
            image: ""
        },
        {
            id: "rose",
            name: "Rosy Romance",
            desc: "Romantic rosy tones for everyday beauty.",
            price: 799,
            emoji: "🌹",
            image: ""
        },
        {
            id: "starlight",
            name: "Starlight",
            desc: "A little shimmer for your special moments.",
            price: 949,
            emoji: "✨",
            image: ""
        },
        {
            id: "custom",
            name: "Your Custom Set",
            desc: "A made-to-order design inspired by your idea.",
            price: 1099,
            emoji: "🎀",
            image: ""
        }
    ];

    window.AAN_PRODUCTS = PRODUCTS;

    // STORAGE HELPERS
    function readStorage(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value !== null ? value : fallback;
        } catch {
            return fallback;
        }
    }

    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch {
            showToast("Your browser could not save this change.");
            return false;
        }
    }

    function getCart() {
        const cart = readStorage(CART_KEY, []);
        return Array.isArray(cart) ? cart : [];
    }

    function saveCart(cart) {
        writeStorage(CART_KEY, cart);
        updateCartCount();

        document.dispatchEvent(
            new CustomEvent("aan:cart-updated", {
                detail: { cart }
            })
        );
    }

    function getWishlist() {
        const list = readStorage(WISHLIST_KEY, []);
        return Array.isArray(list) ? list : [];
    }

    function saveWishlist(list) {
        writeStorage(WISHLIST_KEY, list);
        updateWishlistCount();

        document.dispatchEvent(
            new CustomEvent("aan:wishlist-updated", {
                detail: { wishlist: list }
            })
        );
    }

    // TOAST NOTIFICATIONS
    function showToast(message) {
        let toast = document.getElementById("toast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "toast";
            toast.className = "toast";
            toast.setAttribute("role", "status");
            toast.setAttribute("aria-live", "polite");
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(showToast.timer);

        showToast.timer = setTimeout(() => {
            toast.classList.remove("show");
        }, 2800);
    }

    // CART AND WISHLIST COUNTERS
    function updateCartCount() {
        const count = getCart().reduce(
            (total, item) => total + Math.max(0, Number(item.qty) || 0),
            0
        );

        document
            .querySelectorAll("#cartCount, .cart-count, [data-cart-count]")
            .forEach(element => {
                element.textContent = count;
            });
    }

    function updateWishlistCount() {
        const count = getWishlist().length;

        document
            .querySelectorAll("#wishlistCount, .wishlist-count, [data-wishlist-count]")
            .forEach(element => {
                element.textContent = count;
            });
    }

    // CART FUNCTIONS
    function addToCart(id, quantity = 1) {
        const product = PRODUCTS.find(item => item.id === String(id));

        if (!product) {
            showToast("This product could not be found.");
            return;
        }

        const cart = getCart();
        const existing = cart.find(item => item.id === product.id);
        const amount = Math.max(1, Number(quantity) || 1);

        if (existing) {
            existing.qty = (Number(existing.qty) || 0) + amount;
        } else {
            cart.push({...product, qty: amount });
        }

        saveCart(cart);
        showToast(`${product.name} added to your cart ♡`);
    }

    function changeQty(id, difference) {
        const cart = getCart();
        const item = cart.find(product => product.id === String(id));

        if (!item) return;

        item.qty = (Number(item.qty) || 0) + Number(difference || 0);

        saveCart(cart.filter(product => product.qty > 0));
        renderCart();
    }

    function removeItem(id) {
        const updated = getCart().filter(
            item => item.id !== String(id)
        );

        saveCart(updated);
        renderCart();
        showToast("Item removed from your bag.");
    }

    function clearCart() {
        saveCart([]);
        renderCart();
    }

    // WISHLIST FUNCTIONS
    function toggleWishlist(id) {
        const product = PRODUCTS.find(item => item.id === String(id));

        if (!product) return;

        const wishlist = getWishlist();

        const exists = wishlist.some(
            item => item.id === product.id
        );

        const updated = exists ?
            wishlist.filter(item => item.id !== product.id) : [...wishlist, {
                id: product.id,
                name: product.name
            }];

        saveWishlist(updated);

        showToast(
            exists ?
            "Removed from your favourites." :
            "Saved to your favourites ♡"
        );

        syncWishlistButtons();
    }

    function syncWishlistButtons() {
        const ids = new Set(
            getWishlist().map(item => item.id)
        );

        document.querySelectorAll("[data-favorite]").forEach(button => {
            const active = ids.has(button.dataset.favorite);

            button.classList.toggle("is-favorite", active);
            button.setAttribute("aria-pressed", String(active));

            const label = button.querySelector("[data-favorite-label]");

            if (label) {
                label.textContent = active ? "♥" : "♡";
            }
        });
    }

    // PRODUCT DISPLAY
    function productVisual(product) {
        if (product.image) {
            return `
        <img
          src="${product.image}"
          alt="${product.name}"
          style="width:100%;height:100%;object-fit:cover"
        >
      `;
        }

        return `
      <div class="product-art">
        ${product.emoji}
      </div>
    `;
    }

    function productCard(product) {
        const liked = getWishlist().some(
            item => item.id === product.id
        );

        return `
      <article class="product">

        <a href="product.html?id=${encodeURIComponent(product.id)}">

          <div class="product-image">
            ${productVisual(product)}
          </div>

          <h3>${product.name}</h3>

        </a>

        <p>${product.desc}</p>

        <div class="price-row">
          <span class="price">₹${product.price}</span>
        </div>

        <div class="product-actions">

          <button
            class="btn"
            type="button"
            data-add-cart="${product.id}"
          >
            Add to cart
          </button>

          <button
            class="btn secondary"
            type="button"
            data-favorite="${product.id}"
            aria-pressed="${liked}"
          >
            <span data-favorite-label>
              ${liked ? "♥" : "♡"}
            </span>
          </button>

        </div>

      </article>
    `;
    }

    // PRODUCT DETAIL PAGE
    function initProductPage() {
        const detail = document.getElementById("productDetail");

        if (!detail) return;

        const params = new URLSearchParams(window.location.search);
        const id = params.get("id");

        const product =
            PRODUCTS.find(item => item.id === id) || PRODUCTS[0];

        const suggestions = document.getElementById("suggestions");

        const related = PRODUCTS
            .filter(item => item.id !== product.id)
            .slice(0, 3);

        detail.innerHTML = `
      <div class="product-detail-layout">

        <div class="product-image product-detail-image">
          ${productVisual(product)}
        </div>

        <div class="product-detail-copy">

          <span class="eyebrow">
            HANDMADE PRESS-ON NAILS
          </span>

          <h1>${product.name}</h1>

          <p class="lead">
            ${product.desc}
            Each set is designed to bring a little beauty
            to your everyday look.
          </p>

          <h2 class="product-detail-price">
            ₹${product.price}
          </h2>

          <p class="lead">
            Includes a thoughtfully packed nail set.
            Size and customisation details can be confirmed
            before order.
          </p>

          <button
            class="btn"
            type="button"
            data-add-cart="${product.id}"
          >
            Add to cart
          </button>

          <a class="btn secondary" href="checkout.html">
            Go to checkout
          </a>

          <p class="notice">
            Product sizes, stock and shipping details
            can be added later.
          </p>

        </div>
      </div>
    `;

        if (suggestions) {
            suggestions.innerHTML = related
                .map(productCard)
                .join("");
        }
    }

    // CART PAGE
    function renderCart() {
        const itemsElement = document.getElementById("cartItems");
        const checkoutArea = document.getElementById("checkoutArea");

        if (!itemsElement || !checkoutArea) return;

        const cart = getCart();

        if (!cart.length) {
            itemsElement.innerHTML = `
        <div class="notice">
          Your cart is empty.

          <a href="album.html">
            <u>Explore the album</u>
          </a>

          and find a set you love.
        </div>
      `;

            checkoutArea.innerHTML = "";
            updateCartCount();
            return;
        }

        const total = cart.reduce(
            (sum, item) =>
            sum + (Number(item.price) || 0) *
            (Number(item.qty) || 0),
            0
        );

        itemsElement.innerHTML = cart.map(item => `
      <div class="cart-line">

        <div>
          <strong>${item.name}</strong>
          <div class="cart-unit-price">
            ₹${item.price} each
          </div>
        </div>

        <div class="cart-line-actions">

          <button
            class="btn secondary"
            type="button"
            data-qty="${item.id}"
            data-change="-1"
          >−</button>

          <b>${item.qty}</b>

          <button
            class="btn secondary"
            type="button"
            data-qty="${item.id}"
            data-change="1"
          >+</button>

          <b>₹${item.price * item.qty}</b>

          <button
            class="btn secondary"
            type="button"
            data-remove="${item.id}"
          >
            Remove
          </button>

        </div>

      </div>
    `).join("");

        checkoutArea.innerHTML = `
      <div class="checkout-summary">

        <h2>Order summary</h2>

        <p>
          Subtotal
          <b>₹${total}</b>
        </p>

        <p>
          Shipping
          <b>Calculated later</b>
        </p>

        <hr>

        <h3>
          Total
          <b>₹${total}</b>
        </h3>

        <form class="form" id="paymentForm">

          <input
            required
            name="fullName"
            placeholder="Full name"
          >

          <input
            required
            name="email"
            type="email"
            placeholder="Email address"
          >

          <input
            required
            name="address"
            placeholder="Delivery address"
            class="wide"
          >

          <select
            required
            name="paymentMethod"
            class="wide"
          >
            <option value="">
              Choose demo payment method
            </option>

            <option>UPI (demo only)</option>
            <option>Card (demo only)</option>
            <option>Cash on delivery (demo)</option>
          </select>

          <button class="btn wide" type="submit">
            Place demo order · ₹${total}
          </button>

        </form>

        <p class="notice">
          Demo only: no payment gateway is connected.
          Do not enter real card or banking details.
        </p>

      </div>
    `;

        updateCartCount();
    }

    // BOOKING FORM
    function initBookingForm() {
        const form = document.getElementById("bookingForm");
        const message = document.getElementById("bookingMessage");

        if (!form || !message) return;

        form.addEventListener("submit", event => {
            event.preventDefault();

            message.innerHTML = `
        <div class="notice">
          Thank you! Your demo booking enquiry is ready.
          A real booking system can be connected later.
        </div>
      `;

            form.reset();
        });
    }

    // REVIEW FORM
    function initReviewForm() {
        const form = document.getElementById("reviewForm");
        const message = document.getElementById("reviewMessage");

        if (!form || !message) return;

        form.addEventListener("submit", event => {
            event.preventDefault();

            message.innerHTML = `
        <div class="notice">
          Thank you for your review!
          This prototype does not publish or store reviews yet.
        </div>
      `;

            form.reset();
        });
    }

    // LOGIN AND REGISTER
    function initAuth() {
        const form = document.getElementById("authForm");
        const nameInput = document.getElementById("authName");
        const submit = document.getElementById("authSubmit");

        const tabs = document.querySelectorAll(
            ".tabs [data-tab]"
        );

        if (!form) return;

        let currentMode = "login";

        tabs.forEach(tab => {
            tab.addEventListener("click", () => {
                tabs.forEach(item => item.classList.remove("active"));

                tab.classList.add("active");

                currentMode =
                    tab.dataset.tab === "register" ?
                    "register" :
                    "login";

                if (nameInput) {
                    nameInput.hidden = currentMode !== "register";
                    nameInput.required = currentMode === "register";
                }

                if (submit) {
                    submit.textContent =
                        currentMode === "register" ?
                        "Create my account" :
                        "Login to your account";
                }
            });
        });

        form.addEventListener("submit", event => {
            event.preventDefault();

            showToast(
                currentMode === "register" ?
                "Account registration needs a backend connection." :
                "Login needs a backend connection."
            );
        });
    }

    // MOBILE NAVIGATION
    function initMenu() {
        const toggle = document.getElementById("menuToggle");
        const panel = document.getElementById("menuPanel");

        if (!toggle || !panel) return;

        toggle.addEventListener("click", () => {
            const open = panel.classList.toggle("open");

            toggle.classList.toggle("active", open);
            toggle.setAttribute("aria-expanded", String(open));
        });

        panel.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                panel.classList.remove("open");
                toggle.classList.remove("active");
                toggle.setAttribute("aria-expanded", "false");
            });
        });

        document.addEventListener("click", event => {
            if (!panel.contains(event.target) &&
                !toggle.contains(event.target)
            ) {
                panel.classList.remove("open");
                toggle.classList.remove("active");
                toggle.setAttribute("aria-expanded", "false");
            }
        });
    }

    // FALLING DECORATIVE ELEMENTS
    function initFallingDecor() {
        const container = document.getElementById("fallingDecor");

        if (!container || container.dataset.initialized === "true") {
            return;
        }

        container.dataset.initialized = "true";

        const symbols = ["✦", "✧", "♡", "✿"];
        const fragment = document.createDocumentFragment();

        for (let index = 0; index < 14; index++) {
            const piece = document.createElement("span");

            piece.className = "falling-piece";
            piece.setAttribute("aria-hidden", "true");
            piece.textContent = symbols[index % symbols.length];

            piece.style.left = `${(index * 37) % 100}%`;
            piece.style.animationDelay = `${(index % 7) * -1.7}s`;
            piece.style.animationDuration = `${10 + (index % 6) * 2}s`;
            piece.style.opacity = String(0.25 + (index % 5) * 0.1);

            fragment.appendChild(piece);
        }

        container.appendChild(fragment);
    }

    // GLOBAL BUTTON ACTIONS
    function initDelegatedActions() {
        document.addEventListener("click", event => {
            const addButton = event.target.closest("[data-add-cart]");

            if (addButton) {
                addToCart(addButton.dataset.addCart);
                return;
            }

            const qtyButton = event.target.closest("[data-qty]");

            if (qtyButton) {
                changeQty(
                    qtyButton.dataset.qty,
                    Number(qtyButton.dataset.change)
                );
                return;
            }

            const removeButton = event.target.closest("[data-remove]");

            if (removeButton) {
                removeItem(removeButton.dataset.remove);
                return;
            }

            const favouriteButton =
                event.target.closest("[data-favorite]");

            if (favouriteButton) {
                toggleWishlist(favouriteButton.dataset.favorite);
            }
        });

        // DEMO CHECKOUT SUBMISSION
        document.addEventListener("submit", event => {
            if (event.target.id !== "paymentForm") return;

            event.preventDefault();

            localStorage.removeItem(CART_KEY);
            updateCartCount();

            const itemsElement = document.getElementById("cartItems");
            const checkoutArea = document.getElementById("checkoutArea");

            if (itemsElement && checkoutArea) {
                itemsElement.innerHTML = `
          <div class="notice">
            <strong>Demo order placed!</strong>
            This is only a prototype confirmation.
            No payment was taken.
          </div>
        `;

                checkoutArea.innerHTML = `
          <a class="btn" href="album.html">
            Continue shopping
          </a>
        `;
            }
        });
    }

    // INITIALIZE ALL PAGE FEATURES
    function init() {
        initMenu();
        initAuth();
        initProductPage();
        initBookingForm();
        initReviewForm();
        initFallingDecor();
        initDelegatedActions();

        updateCartCount();
        updateWishlistCount();
        syncWishlistButtons();
        renderCart();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, {
            once: true
        });
    } else {
        init();
    }

    // PUBLIC API
    window.getCart = getCart;
    window.saveCart = saveCart;
    window.updateCartCount = updateCartCount;
    window.addToCart = addToCart;
    window.changeQty = changeQty;
    window.removeItem = removeItem;
    window.clearCart = clearCart;
    window.getWishlist = getWishlist;
    window.toggleWishlist = toggleWishlist;
    window.showToast = showToast;

    window.AAN = {
        products: PRODUCTS,
        getCart,
        saveCart,
        addToCart,
        changeQty,
        removeItem,
        clearCart,
        getWishlist,
        saveWishlist,
        toggleWishlist,
        updateCartCount,
        updateWishlistCount,
        renderCart,
        showToast
    };

})();