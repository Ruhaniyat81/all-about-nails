// Shows products added from the admin page, with Add to cart.
// Works on album.html (inside the shop grid) and on the homepage ("New Arrivals").
(async () => {
  "use strict";
  const BASE = window.AAN_API_BASE || (location.protocol === "file:" ? "http://localhost:3000" : "");
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };
  const rupees = (n) => "₹" + Number(n).toLocaleString("en-IN");
  let list;
  try {
    const res = await fetch(BASE + "/api/products");
    list = (await res.json()).products.filter((p) => p.images && p.images.length).reverse();
  } catch { return; }
  if (!list.length) return;
  if (document.readyState === "loading") await new Promise((r) => document.addEventListener("DOMContentLoaded", r));

  // Same cart that checkout.html reads: localStorage "aanCart".
  const addToCart = (p, btn) => {
    try {
      const cart = JSON.parse(localStorage.getItem("aanCart") || "[]");
      const found = cart.find((i) => i.id === p.id);
      if (found) found.qty++;
      else cart.push({ id: p.id, name: p.name, price: p.price, qty: 1 });
      localStorage.setItem("aanCart", JSON.stringify(cart));
      const count = document.getElementById("cartCount");
      if (count) count.textContent = cart.reduce((n, i) => n + i.qty, 0);
      btn.textContent = "Added ✓";
    } catch {
      btn.textContent = "Could not add";
    }
    setTimeout(() => (btn.textContent = "Add to cart"), 1500);
  };

  document.head.append(el("style", { textContent: `
    .np{padding:50px 20px;max-width:1100px;margin:auto;text-align:center}
    .np-grid{display:grid;gap:22px;grid-template-columns:repeat(auto-fit,minmax(230px,320px));justify-content:center}
    .np-card{background:#fff;color:#2b2233;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px #0002;text-align:left}
    .np-card>img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
    .np-body{padding:14px;overflow-wrap:anywhere}
    .np-thumbs{display:flex;flex-wrap:wrap;gap:6px}
    .np-thumbs button{padding:0;border:1px solid #ddd;border-radius:6px;background:none;cursor:pointer}
    .np-thumbs img{width:44px;height:44px;object-fit:cover;display:block;border-radius:5px}
    .np-body s{opacity:.6;margin-left:8px}
    .np-body p{white-space:pre-line}
    .np-add{cursor:pointer;padding:10px 16px;margin-right:6px}` }));

  const cards = list.map((p) => {
    const main = el("img", { src: BASE + p.images[0], alt: p.name });
    const thumbs = el("div", { className: "np-thumbs" });
    if (p.images.length > 1) p.images.forEach((src, i) => {
      const b = el("button", { type: "button" }, el("img", { src: BASE + src, alt: "Photo " + (i + 1) }));
      b.onclick = () => (main.src = BASE + src);
      thumbs.append(b);
    });
    const price = el("div", {}, el("strong", { textContent: rupees(p.price) }));
    if (p.originalPrice > p.price) {
      price.append(el("s", { textContent: rupees(p.originalPrice) }),
        " " + Math.round((1 - p.price / p.originalPrice) * 100) + "% off");
    }
    const add = el("button", { type: "button", className: "btn np-add", textContent: "Add to cart" });
    add.onclick = () => addToCart(p, add);
    const actions = el("div", {}, add, " ", el("a", { href: "checkout.html", textContent: "View cart" }));
    return el("article", { className: "np-card" }, main,
      el("div", { className: "np-body" }, thumbs, el("h3", { textContent: p.name }), price, el("p", { textContent: p.description }), actions));
  });

  const grid = document.querySelector("main .grid");
  if (grid && document.getElementById("cartCount")) return grid.prepend(...cards); // album page

  const section = el("section", { className: "np", id: "new-arrivals" },
    el("h2", { textContent: "New Arrivals" }), el("div", { className: "np-grid" }, ...cards));
  const before = document.getElementById("instagram");
  if (before) before.before(section);
  else (document.querySelector("main") || document.body).append(section);
})();
