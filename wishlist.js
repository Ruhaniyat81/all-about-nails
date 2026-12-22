(() => {
  "use strict";
  const WISHLIST_KEY = "aanWishlist";
  const CART_KEY = "aanCart";
  const read = key => {
    try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value : []; }
    catch { return []; }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const grid = document.getElementById("wishlistGrid");
  const empty = document.getElementById("wishlistEmpty");
  const summary = document.getElementById("wishlistSummary");

  function updateCounts() {
    const wishlistCount = read(WISHLIST_KEY).length;
    const cartCount = read(CART_KEY).reduce((sum, item) => sum + Math.max(0, Number(item.qty) || 0), 0);
    document.querySelectorAll("#wishlistCount,.wishlist-count").forEach(el => el.textContent = wishlistCount);
    document.querySelectorAll("#cartCount,.cart-count").forEach(el => el.textContent = cartCount);
  }

  function makeCard(product) {
    const card = document.createElement("article");
    card.className = "product wishlist-card";

    const link = document.createElement("a");
    link.href = "product.html?id=" + encodeURIComponent(product.id || "");
    const imageBox = document.createElement("div");
    imageBox.className = "product-image";
    if (typeof product.image === "string" && product.image.startsWith("data:image/")) {
      const img = document.createElement("img");
      img.src = product.image;
      img.alt = String(product.name || "Saved nail set");
      imageBox.appendChild(img);
    } else {
      const art = document.createElement("div");
      art.className = "product-art";
      art.textContent = product.emoji || "♡";
      imageBox.appendChild(art);
    }
    const heading = document.createElement("h3");
    heading.textContent = product.name || "Saved nail set";
    link.append(imageBox, heading);

    const description = document.createElement("p");
    description.textContent = product.desc || "";
    const priceRow = document.createElement("div");
    priceRow.className = "price-row";
    const price = document.createElement("span");
    price.className = "price";
    price.textContent = "₹" + (Number(product.price) || 0);
    priceRow.appendChild(price);

    const actions = document.createElement("div");
    actions.className = "product-actions";
    const add = document.createElement("button");
    add.className = "btn";
    add.type = "button";
    add.textContent = "Add to cart";
    add.addEventListener("click", () => addToCart(product));
    const remove = document.createElement("button");
    remove.className = "btn secondary remove-wishlist";
    remove.type = "button";
    remove.textContent = "Remove ♡";
    remove.addEventListener("click", () => removeFromWishlist(product.id));
    actions.append(add, remove);
    card.append(link, description, priceRow, actions);
    return card;
  }

  function render() {
    const items = read(WISHLIST_KEY);
    grid.replaceChildren();
    items.forEach(item => grid.appendChild(makeCard(item)));
    empty.hidden = items.length > 0;
    grid.hidden = items.length === 0;
    summary.textContent = items.length + (items.length === 1 ? " saved favourite" : " saved favourites");
    updateCounts();
  }

  function removeFromWishlist(id) {
    write(WISHLIST_KEY, read(WISHLIST_KEY).filter(item => item.id !== id));
    render();
  }

  function addToCart(product) {
    if (!product || !product.id) return;
    const cart = read(CART_KEY);
    const existing = cart.find(item => item.id === product.id);
    if (existing) existing.qty = (Number(existing.qty) || 0) + 1;
    else cart.push({ ...product, qty: 1 });
    write(CART_KEY, cart);
    updateCounts();
    alert((product.name || "Item") + " added to your cart ♡");
  }

  document.addEventListener("storage", render);
  render();
})();
