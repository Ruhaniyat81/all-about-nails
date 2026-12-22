"use strict";

const RECENTLY_VIEWED_KEY = "recentlyViewedProducts";
const MAX_RECENT_PRODUCTS = 8;

function getRecentlyViewed() {
    try {
        const list = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || "[]");
        return Array.isArray(list) ? list : [];
    } catch (e) {
        return [];
    }
}

// Sirf id save hundi aa, taa ke vadde base64 images storage na bharan
function saveRecentlyViewed(product) {
    if (!product || !product.id) return;
    const list = getRecentlyViewed().filter(p => String(p.id) !== String(product.id));
    list.unshift({ id: product.id });
    try {
        localStorage.setItem(
            RECENTLY_VIEWED_KEY,
            JSON.stringify(list.slice(0, MAX_RECENT_PRODUCTS))
        );
    } catch (e) {
        console.warn("Recently viewed save nahi hoya", e);
    }
}

function clearRecentlyViewed() {
    localStorage.removeItem(RECENTLY_VIEWED_KEY);
    renderRecentlyViewed();
}

function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
}

function makeRecentCard(product) {
    const card = makeEl("article", "product");
    const link = makeEl("a");
    link.href = "product.html?id=" + encodeURIComponent(product.id);

    const imageBox = makeEl("div", "product-image");
    if (product.image) {
        const img = makeEl("img");
        img.src = product.image;
        img.alt = product.name;
        imageBox.append(img);
    } else {
        imageBox.append(makeEl("div", "product-art", product.emoji));
    }
    link.append(imageBox, makeEl("h3", "", product.name));

    const priceRow = makeEl("div", "price-row");
    priceRow.append(makeEl("span", "price", "₹" + product.price));

    const actions = makeEl("div", "product-actions");
    const button = makeEl("button", "btn", "Add to cart");
    button.type = "button";
    button.onclick = () => window.addToCart(product.id);
    actions.append(button);

    card.append(link, priceRow, actions);
    return card;
}

function renderRecentlyViewed() {
    // Section sirf album page (jithe .grid hai) te banega
    const grid = document.querySelector("main > .grid");
    if (!grid) return;

    let section = document.getElementById("recentlyViewed");
    if (!section) {
        section = makeEl("section");
        section.id = "recentlyViewed";
        section.style.marginTop = "48px";
        grid.after(section);
    }

    const all = window.AAN_PRODUCTS || [];
    const products = getRecentlyViewed()
        .map(item => all.find(p => p.id === item.id))
        .filter(Boolean);

    section.replaceChildren();
    section.hidden = products.length === 0;
    if (section.hidden) return;

    const head = makeEl("div", "section-head");
    const clear = makeEl("button", "btn secondary", "Clear history");
    clear.type = "button";
    clear.onclick = clearRecentlyViewed;
    head.append(makeEl("h2", "", "Recently viewed"), clear);

    const cards = makeEl("div", "grid");
    cards.append(...products.map(makeRecentCard));
    section.append(head, cards);
}

document.addEventListener("DOMContentLoaded", () => {
    // Product link click hon te save karo
    document.addEventListener("click", event => {
        const link = event.target.closest('a[href*="product.html?id="]');
        if (link) {
            saveRecentlyViewed({ id: new URL(link.href).searchParams.get("id") });
        }
    });

    // product.html sidha kholan te vi save karo
    if (location.pathname.includes("product")) {
        saveRecentlyViewed({ id: new URLSearchParams(location.search).get("id") });
    }

    renderRecentlyViewed();
});

// Back button naal wapas aun te list refresh karo
window.addEventListener("pageshow", renderRecentlyViewed);