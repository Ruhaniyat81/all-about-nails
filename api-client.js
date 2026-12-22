/* =========================================================
   ALL ABOUT NAILS — BACKEND CONNECTION
   Connects the existing forms (login/register, booking, review,
   checkout) to the Node backend. Loaded by index.html, booking.html,
   reviews.html and checkout.html.

   If the site is opened from another address than the backend,
   set this BEFORE this script:  window.AAN_API_BASE = "http://localhost:3000";
   ========================================================= */
(() => {
    "use strict";

    const BASE = window.AAN_API_BASE ||
        (location.protocol === "file:" ? "http://localhost:3000" : "");
    const TOKEN_KEY = "aanToken";

    const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
    const setToken = t => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch {} };

    async function api(method, path, body) {
        const headers = { "Content-Type": "application/json" };
        const token = getToken();
        if (token) headers.Authorization = "Bearer " + token;
        let res;
        try {
            res = await fetch(BASE + "/api" + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
        } catch {
            throw new Error("Could not reach the server. Please try again in a moment.");
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
        return data;
    }

    function toast(message) {
        if (typeof window.showToast === "function" && document.getElementById("toast")) return window.showToast(message);
        let el = document.getElementById("toast");
        if (!el) {
            el = document.createElement("div");
            el.id = "toast";
            el.className = "toast";
            el.setAttribute("role", "status");
            document.body.appendChild(el);
        }
        el.textContent = message;
        el.classList.add("show");
        clearTimeout(toast.t);
        toast.t = setTimeout(() => el.classList.remove("show"), 3200);
    }

    function notice(id, message) {
        const box = document.getElementById(id);
        if (!box) return toast(message);
        box.innerHTML = "";
        const div = document.createElement("div");
        div.className = "notice";
        div.textContent = message; // textContent: never inject server text as HTML
        box.appendChild(div);
    }

    // Reads a form without needing name="" attributes on the inputs.
    function readForm(form) {
        const v = el => (el ? el.value : "");
        const inputs = [...form.querySelectorAll("input")];
        const selects = [...form.querySelectorAll("select")];
        const first = (...types) => inputs.find(i => types.includes((i.type || "text").toLowerCase()));
        const textInputs = inputs.filter(i => ["text", ""].includes((i.type || "text").toLowerCase()) && !i.hidden);
        const selectText = s => (s && s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : "");
        const timeSelect = selects.find(s => /time/i.test(s.options[0] ? s.options[0].text : ""));
        const otherSelect = selects.find(s => s !== timeSelect);
        return {
            name: v(textInputs[0]).trim(),
            extraText: v(textInputs[1]).trim(),
            email: v(first("email")).trim(),
            phone: v(first("tel")).trim(),
            password: v(first("password")),
            date: v(first("date")),
            timeSlot: selectText(timeSelect),
            select: selectText(otherSelect),
            message: v(form.querySelector("textarea")).trim(),
        };
    }

    async function withBusy(form, work) {
        const btn = form.querySelector('button[type="submit"]');
        const label = btn && btn.textContent;
        if (btn) { btn.disabled = true; btn.textContent = "Please wait…"; }
        try { return await work(); }
        finally { if (btn) { btn.disabled = false; btn.textContent = label; } }
    }

    // ---------- Submit handlers ----------
    // Capture phase on document: runs before (and replaces) the old demo handlers.
    document.addEventListener("submit", async event => {
        const form = event.target;
        const handler = {
            authForm: onAuth,
            bookingForm: onBooking,
            reviewForm: onReview,
            
        }[form.id];
        if (!handler) return;
        event.preventDefault();
        event.stopPropagation();
        try {
            await withBusy(form, () => handler(form, readForm(form)));
        } catch (err) {
            if (form.id === "bookingForm" && document.getElementById("bookingMessage")) notice("bookingMessage", err.message);
            else if (form.id === "reviewForm") notice("reviewMessage", err.message);
            else toast(err.message);
        }
    }, true);

    async function onAuth(form, f) {
        const registerTab = document.querySelector('.tabs [data-tab="register"]');
        const registering = !!(registerTab && registerTab.classList.contains("active"));
        const data = registering
            ? await api("POST", "/auth/register", { name: f.name, email: f.email, password: f.password })
            : await api("POST", "/auth/login", { email: f.email, password: f.password });
        setToken(data.token);
        form.reset();
        toast(registering ? `Welcome, ${data.user.name}! Your account is ready ♡` : `Welcome back, ${data.user.name} ♡`);
        window.location.href = "account.html";
    }

    async function onBooking(form, f) {
        await api("POST", "/bookings", {
            name: f.name, email: f.email, phone: f.phone, date: f.date || undefined,
            timeSlot: /^preferred time$/i.test(f.timeSlot) ? "" : f.timeSlot,
            purpose: f.select, message: f.message,
        });
        const msg = "Thank you! Your booking request has been received. We will contact you soon ♡";
        document.getElementById("bookingMessage") ? notice("bookingMessage", msg) : toast(msg);
        form.reset();
    }

    async function onReview(form, f) {
        const stars = (f.select.match(/★/g) || []).length;
        await api("POST", "/reviews", {
            name: f.name, email: f.email || undefined, rating: stars,
            product: f.extraText, comment: f.message,
        });
        notice("reviewMessage", "Thank you for your review! It will appear on the site once approved.");
        form.reset();
    }

    async function onCheckout(form, f) {
        let cart = [];
        try { cart = JSON.parse(localStorage.getItem("aanCart") || "[]"); } catch {}
        const items = cart.map(i => ({ id: i.id, qty: i.qty }));
        const addressInput = form.querySelector('[name="customerAddress"]');
        const method = /^upi/i.test(f.select) ? "upi" : /^card/i.test(f.select) ? "card" : "cod";
        if (!items.length) throw new Error("Your cart is empty.");
        const { order } = await api("POST", "/orders", {
            items,
            customer: {
                name: f.name,
                email: f.email,
                phone: f.phone,
                address: addressInput ? addressInput.value.trim() : ""
            },
            paymentMethod: method,
        });
        try { localStorage.removeItem("aanCart"); } catch {}
        if (typeof window.updateCartCount === "function") window.updateCartCount();

        const items$ = document.getElementById("cartItems");
        const area = document.getElementById("checkoutArea");
        if (items$ && area) {
            items$.innerHTML = "";
            const box = document.createElement("div");
            box.className = "notice";
            const strong = document.createElement("strong");
            strong.textContent = "Order received!";
            box.append(strong, ` Your order number is ${order.code}. Total: ₹${order.total}. ` +
                "We will contact you by email to confirm payment and delivery.");
            items$.appendChild(box);
            area.innerHTML = '<a class="btn" href="album.html">Continue shopping</a>';
        }
    }

    window.AANApi = { api, getToken, logout: () => setToken(null) };

    // Keep customer navigation and the homepage login panel in sync with the session.
    async function syncCustomerUI() {
        const token = getToken();
        const nav = document.querySelector(".top-links, .header-actions");
        if (nav && !nav.querySelector('[data-aan-account-link]')) {
            const link = document.createElement("a");
            link.href = "account.html";
            link.textContent = "ACCOUNT";
            link.dataset.aanAccountLink = "true";
            nav.appendChild(link);
        }
        if (!token || !document.querySelector(".auth-card")) return;
        try {
            const { user } = await api("GET", "/auth/me");
            const card = document.querySelector(".auth-card");
            if (!card) return;
            const heading = document.createElement("h2");
            heading.textContent = `Welcome back, ${user.name} ♡`;
            const message = document.createElement("p");
            message.textContent = "Your account is ready. View your orders and manage your details.";
            const link = document.createElement("a");
            link.className = "primary-btn";
            link.href = "account.html";
            link.textContent = "Go to my account";
            card.replaceChildren(heading, message, link);
        } catch {
            setToken(null);
        }
    }
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", syncCustomerUI);
    } else {
        syncCustomerUI();
    }
})();
