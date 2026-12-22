
"use strict";

// All About Nails - Admin Extra Features
(() => {
  "use strict";

  const BASE =
    window.AAN_API_BASE ||
    (location.protocol === "file:" ? "http://localhost:3000" : "");

  const TOKEN_KEY = "aanAdminToken";
  const app = document.getElementById("app");

  if (!app) return;

  const STAFF_PERMISSIONS = [
    ["orders", "Orders"],
    ["bookings", "Bookings"],
    ["products", "Products"],
    ["coupons", "Coupons"],
    ["reviews", "Reviews"],
    ["sales", "Sales"],
    ["influencers", "Influencers"]
  ];

  let currentUser = null;
  let initializing = false;
  let initializedTabs = null;

  // ---------- CSS ----------

  const css = document.createElement("style");

  css.textContent = `
    .x-box {
      background:#fff;
      color:#222;
      border:1px solid #ddd;
      border-radius:10px;
      padding:16px;
      margin-bottom:14px;
    }

    .x-grid {
      display:grid;
      gap:12px;
      grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
    }

    .x-big {
      font-size:24px;
      font-weight:700;
    }

    .x-box input,
    .x-box textarea,
    .x-box select {
      width:100%;
      box-sizing:border-box;
      padding:9px;
      font:inherit;
      border:1px solid #ccc;
      border-radius:6px;
    }

    .x-box label {
      display:block;
      margin-bottom:10px;
    }

    .x-bar {
      height:10px;
      background:#b4527a;
      border-radius:4px;
      min-width:2px;
    }

    .x-thumbs {
      display:flex;
      flex-wrap:wrap;
      gap:8px;
      margin:8px 0;
    }

    .x-thumbs img {
      width:80px;
      height:80px;
      object-fit:cover;
      border-radius:6px;
      display:block;
    }

    .x-actions {
      display:flex;
      flex-wrap:wrap;
      gap:8px;
      margin-top:12px;
    }

    .x-actions button {
      cursor:pointer;
    }

    .x-muted {
      color:#777;
      font-size:13px;
    }

    .x-status {
      font-weight:600;
    }

    .x-box button:disabled {
      opacity:.6;
      cursor:not-allowed;
    }
  `;

  if (!document.getElementById("admin-extra-styles")) {
    css.id = "admin-extra-styles";
    document.head.append(css);
  }

  // ---------- Helpers ----------

  const el = (tag, props = {}, ...kids) => {
    const node = document.createElement(tag);

    Object.entries(props).forEach(([key, value]) => {
      if (key === "className") node.className = value;
      else if (key === "textContent") node.textContent = value;
      else if (key === "htmlFor") node.htmlFor = value;
      else if (key.startsWith("on")) {
        node.addEventListener(key.slice(2), value);
      } else if (key === "style" && typeof value === "string") {
        node.style.cssText = value;
      } else {
        node[key] = value;
      }
    });

    node.append(
      ...kids.flat().filter(
        child => child !== null && child !== undefined
      )
    );

    return node;
  };

  const rupees = amount =>
    "₹" + Math.round(Number(amount) || 0).toLocaleString("en-IN");

  function toast(message) {
    const node = document.createElement("div");

    node.textContent = message;

    node.style.cssText =
      "position:fixed;bottom:20px;right:20px;background:#222;color:white;padding:12px 18px;border-radius:8px;z-index:99999";

    document.body.append(node);

    setTimeout(() => node.remove(), 3000);
  }

  // ---------- API ----------

  async function api(method, path, body) {
    const token = sessionStorage.getItem(TOKEN_KEY);

    const headers = {
      "Content-Type": "application/json"
    };

    if (token) {
      headers.Authorization = "Bearer " + token;
    }

    let response;

    try {
      response = await fetch(BASE + "/api" + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch {
      throw new Error("Could not reach the server.");
    }

    const json = await response.json().catch(() => ({}));

    if (response.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      throw new Error("Your session has expired. Please log in again.");
    }

    // 403 is a permission error, not a logout.
    if (!response.ok) {
      throw new Error(
        json.message ||
        json.error ||
        "Request failed (" + response.status + ")"
      );
    }

    return json;
  }

  async function loadCurrentUser() {
    const result = await api("GET", "/auth/me");

    currentUser = result.user || result;

    return currentUser;
  }

  function isOwner() {
    return currentUser?.role === "admin";
  }

  function can(permission) {
    if (isOwner()) return true;

    return (
      currentUser?.role === "staff" &&
      Array.isArray(currentUser.permissions) &&
      currentUser.permissions.includes(permission)
    );
  }

  // ---------- SALES ----------

  async function sales(box) {
    if (!can("sales")) {
  throw new Error("You do not have Sales permission.");
}

const result = await api("GET", "/admin/sales");
    const orders = result.orders || [];

    const period = el(
      "select",
      {},
      ...[
        ["7", "Last 7 days"],
        ["30", "Last 30 days"],
        ["0", "All time"]
      ].map(([value, textContent]) =>
        el("option", { value, textContent })
      )
    );

    period.value = "30";

    const output = el("div");

    const draw = () => {
      const from = new Date();

      from.setHours(0, 0, 0, 0);
      from.setDate(
        from.getDate() - (Number(period.value) - 1)
      );

      const list = orders.filter(order =>
        period.value === "0" ||
        new Date(order.createdAt) >= from
      );

      const sold = list.filter(order =>
        ["paid", "shipped", "delivered"].includes(order.status)
      );

      const sum = rows =>
        rows.reduce(
          (total, order) => total + Number(order.total || 0),
          0
        );

      const days = {};
      const items = {};

      [...sold]
        .sort((a, b) =>
          new Date(a.createdAt) - new Date(b.createdAt)
        )
        .forEach(order => {
          const day = new Date(order.createdAt).toLocaleDateString(
            "en-IN",
            {
              day: "numeric",
              month: "short",
              year: "2-digit"
            }
          );

          days[day] =
            (days[day] || 0) + Number(order.total || 0);

          (order.items || []).forEach(item => {
            items[item.name] =
              (items[item.name] || 0) + Number(item.qty || 0);
          });
        });

      const card = (label, value) =>
        el(
          "div",
          { className: "x-box" },
          el("div", { textContent: label }),
          el("div", {
            className: "x-big",
            textContent: String(value)
          })
        );

      const bars = (title, rows, format) => {
        const max = Math.max(1, ...rows.map(row => row[1]));

        return el(
          "div",
          { className: "x-box" },
          el("h3", { textContent: title }),

          rows.length
            ? rows.map(([name, amount]) => {
                const bar = el("div", {
                  className: "x-bar"
                });

                bar.style.width =
                  (amount / max) * 100 + "%";

                return el(
                  "div",
                  {},
                  el("div", {
                    textContent: name + " — " + format(amount)
                  }),
                  bar
                );
              })
            : el("div", {
                textContent: "No sales in this period."
              })
        );
      };

      output.replaceChildren(
        el(
          "div",
          { className: "x-grid" },
          card("Total sales", rupees(sum(sold))),
          card("Paid orders", sold.length),
          card(
            "Average order",
            rupees(sold.length ? sum(sold) / sold.length : 0)
          ),
          card(
            "Pending amount",
            rupees(
              sum(list.filter(order => order.status === "pending"))
            )
          ),
          card(
            "Cancelled orders",
            list.filter(order => order.status === "cancelled").length
          )
        ),

        bars("Sales by day", Object.entries(days), rupees),

        bars(
          "Top products",
          Object.entries(items)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8),
          amount => amount + " sold"
        )
      );
    };

    period.addEventListener("change", draw);
    draw();

    box.replaceChildren(
      el(
        "div",
        { className: "x-box" },
        el("label", {}, "Period", period)
      ),
      output
    );
  }

  // ---------- PRODUCTS ----------

  async function shrink(file) {
    if (!file.type.startsWith("image/")) {
      throw new Error("Please select an image file.");
    }

    const image = await createImageBitmap(file);

    const scale = Math.min(
      1,
      1000 / Math.max(image.width, image.height)
    );

    const canvas = el("canvas", {
      width: Math.round(image.width * scale),
      height: Math.round(image.height * scale)
    });

    const context = canvas.getContext("2d");

    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return canvas.toDataURL("image/jpeg", 0.75);
  }

  async function products(box) {
    if (!can("products")) {
      throw new Error("You do not have Products permission.");
    }

    let photos = [];

    const name = el("input", {
      required: true,
      placeholder: "Product name"
    });

    const original = el("input", {
      type: "number",
      min: 1,
      required: true,
      placeholder: "Original price"
    });

    const offer = el("input", {
      type: "number",
      min: 1,
      required: true,
      placeholder: "Offer price"
    });

    const description = el("textarea", {
      rows: 5,
      required: true,
      placeholder: "Product description"
    });

    const file = el("input", {
      type: "file",
      accept: "image/*",
      multiple: true
    });

    const thumbs = el("div", {
      className: "x-thumbs"
    });

    const message = el("p", {
      role: "status"
    });

    const button = el("button", {
      className: "btn",
      type: "submit",
      textContent: "Add product"
    });

    const list = el("div", {
      className: "x-grid"
    });

    const preview = () => {
      thumbs.replaceChildren(
        ...photos.map((source, index) =>
          el(
            "div",
            {},
            el("img", {
              src: source,
              alt: "Product photo " + (index + 1)
            }),
            el("button", {
              type: "button",
              textContent: "Remove",
              onclick: () => {
                photos.splice(index, 1);
                preview();
              }
            })
          )
        )
      );
    };

    file.addEventListener("change", async () => {
      button.disabled = true;

      try {
        for (const selectedFile of file.files) {
          photos.push(await shrink(selectedFile));
        }
      } catch (error) {
        message.textContent =
          error.message || "One photo could not be read.";
      }

      file.value = "";
      button.disabled = false;

      preview();
    });

    const refresh = async () => {
      const result = await api("GET", "/admin/products");
      const productList = result.products || [];

      list.replaceChildren(
        ...productList.map(product =>
          el(
            "div",
            { className: "x-box" },

            el(
              "div",
              { className: "x-thumbs" },
              ...(product.images || [])
                .slice(0, 1)
                .map(source =>
                  el("img", {
                    src: source,
                    alt: product.name
                  })
                )
            ),

            el("strong", {
              textContent: product.name
            }),

            el(
              "div",
              {},
              rupees(product.price),
              " ",
              el("s", {
                textContent: rupees(product.originalPrice)
              })
            ),

            el("button", {
              type: "button",
              textContent: "Delete",
              onclick: async () => {
                if (!confirm("Delete " + product.name + "?")) return;

                try {
                  await api(
                    "DELETE",
                    "/admin/products/" + encodeURIComponent(product.id)
                  );

                  await refresh();
                  toast("Product deleted.");
                } catch (error) {
                  message.textContent = error.message;
                }
              }
            })
          )
        )
      );

      if (!productList.length) {
        list.append(
          el("div", {
            className: "x-box",
            textContent: "No products found."
          })
        );
      }
    };

    const form = el(
      "form",
      {
        className: "x-box",
        onsubmit: async event => {
          event.preventDefault();

          if (!photos.length) {
            message.textContent = "Add at least one photo.";
            return;
          }

          if (Number(offer.value) > Number(original.value)) {
            message.textContent =
              "Offer price cannot be more than original price.";
            return;
          }

          button.disabled = true;
          message.textContent = "Saving...";

          try {
            await api("POST", "/admin/products", {
              name: name.value.trim(),
              description: description.value.trim(),
              originalPrice: Number(original.value),
              price: Number(offer.value),
              images: photos
            });

            form.reset();
            photos = [];
            preview();

            message.textContent = "Product added successfully.";

            await refresh();
          } catch (error) {
            message.textContent = error.message;
          } finally {
            button.disabled = false;
          }
        }
      },

      el("h2", { textContent: "Add new product" }),
      el("label", {}, "Product name", name),
      el("label", {}, "Original price (₹)", original),
      el("label", {}, "Offer price (₹)", offer),
      el("label", {}, "Description", description),
      el("label", {}, "Photos", file),
      thumbs,
      button,
      message
    );

    box.replaceChildren(form, list);

    await refresh();
  }

  // ---------- INFLUENCERS ----------

  async function influencers(box) {
    if (!can("influencers")) {
      throw new Error("You do not have Influencers permission.");
    }

    const message = el("p", {
      role: "status"
    });

    const search = el("input", {
      type: "search",
      placeholder: "Search influencer by name or email..."
    });

    const list = el("div", {
      className: "x-grid"
    });

    let customers = [];

    const draw = () => {
      const term = search.value.trim().toLowerCase();

      const filtered = customers.filter(user =>
        (user.name || "").toLowerCase().includes(term) ||
        (user.email || "").toLowerCase().includes(term)
      );

      if (!filtered.length) {
        list.replaceChildren(
          el("div", {
            className: "x-box",
            textContent: "No influencers found."
          })
        );

        return;
      }

      list.replaceChildren(
        ...filtered.map(user =>
          el(
            "div",
            { className: "x-box" },
            el("h3", {
              textContent: user.name || "Influencer"
            }),
            el("p", {
              textContent: user.email || ""
            }),
            el("p", {
              className: "x-status",
              textContent: "Influencer"
            })
          )
        )
      );
    };

    const refresh = async () => {
      message.textContent = "Loading influencers...";

      try {
        const result = await api("GET", "/admin/influencers");

        customers = result.influencers || [];

        draw();

        message.textContent =
          customers.length + " influencers found.";
      } catch (error) {
        message.textContent = error.message;
      }
    };

    search.addEventListener("input", draw);

    box.replaceChildren(
      el(
        "div",
        { className: "x-box" },
        el("h2", {
          textContent: "Influencer Management"
        }),
        el("label", {}, "Search influencers", search),
        message
      ),
      list
    );

    await refresh();
  }

  // ---------- COUPONS ----------

  async function coupons(box) {
    if (!can("coupons")) {
      throw new Error("You do not have Coupons permission.");
    }

    let editingId = null;
    let allCoupons = [];
    let influencersList = [];

    const form = el("form", {
      className: "x-box"
    });

    const heading = el("h3", {
      textContent: "Coupon Management"
    });

    const code = el("input", {
      required: true,
      maxLength: 30,
      placeholder: "Coupon code e.g. PRIYA15"
    });

    const type = el(
      "select",
      {},
      el("option", {
        value: "percentage",
        textContent: "Percentage Discount"
      }),
      el("option", {
        value: "fixed",
        textContent: "Fixed Discount"
      })
    );

    const value = el("input", {
      type: "number",
      required: true,
      min: "0.01",
      step: "0.01",
      placeholder: "Discount value"
    });

    const minOrder = el("input", {
      type: "number",
      min: "0",
      placeholder: "Minimum order amount"
    });

    const maxDiscount = el("input", {
      type: "number",
      min: "0",
      placeholder: "Maximum discount (optional)"
    });

    const usageLimit = el("input", {
      type: "number",
      min: "1",
      placeholder: "Usage limit (optional)"
    });

    const eligibility = el(
      "select",
      {},
      ...[
        ["all", "All Customers"],
        ["new_users", "New Users"],
        ["regular_users", "Regular Customers"],
        ["first_login", "First Login Offer"],
        ["influencers", "Influencers"]
      ].map(([value, textContent]) =>
        el("option", { value, textContent })
      )
    );

    const influencer = el(
      "select",
      {},
      el("option", {
        value: "",
        textContent: "Select Influencer"
      })
    );

    const influencerWrap = el(
      "div",
      { style: "display:none" },
      el("label", {
        textContent: "Assign to Influencer"
      }),
      influencer
    );

    const durationHours = el("input", {
      type: "number",
      min: "1",
      max: "8760",
      placeholder: "Expiry after hours"
    });

    const expiresAt = el("input", {
      type: "date"
    });

    const active = el("input", {
      type: "checkbox"
    });

    active.checked = true;

    const activeLabel = el(
      "label",
      {},
      active,
      " Active"
    );

    const submit = el("button", {
      type: "submit",
      className: "btn",
      textContent: "Create Coupon"
    });

    const cancel = el("button", {
      type: "button",
      className: "btn",
      textContent: "Cancel Edit"
    });

    const list = el("div", {
      className: "x-grid"
    });

    const message = el("p", {
      role: "status"
    });

    const field = (label, input) =>
      el(
        "label",
        {},
        el("span", { textContent: label }),
        input
      );

    async function loadInfluencers() {
      influencer.replaceChildren(
        el("option", {
          value: "",
          textContent: "Select Influencer"
        })
      );

      influencersList = [];

      // Staff can manage normal coupons without influencer permission.
      if (!can("influencers")) return;

      try {
        const result = await api("GET", "/admin/influencers");

        influencersList = result.influencers || [];

        influencersList.forEach(user => {
          influencer.append(
            el("option", {
              value: user.id,
              textContent: `${user.name} (${user.email})`
            })
          );
        });
      } catch (error) {
        message.textContent =
          "Influencer list unavailable: " + error.message;
      }
    }

    function showInfluencer() {
      const selected = eligibility.value === "influencers";

      influencerWrap.style.display = selected ? "" : "none";
      influencer.required = selected;
    }

    eligibility.addEventListener("change", showInfluencer);

    function resetForm() {
      editingId = null;
      form.reset();

      code.disabled = false;
      active.checked = true;
      eligibility.value = "all";
      influencer.value = "";

      influencerWrap.style.display = "none";

      submit.textContent = "Create Coupon";
      cancel.style.display = "none";
    }

    function startEdit(coupon) {
      editingId = coupon.id;

      code.value = coupon.code;
      code.disabled = true;

      type.value = coupon.type;
      value.value = coupon.value;

      minOrder.value = coupon.minOrder || "";
      maxDiscount.value = coupon.maxDiscount ?? "";
      usageLimit.value = coupon.usageLimit ?? "";

      eligibility.value = coupon.eligibility || "all";
      influencer.value = coupon.influencerId || "";

      active.checked = coupon.active === true;

      durationHours.value = coupon.durationHours || "";
      expiresAt.value = "";

      if (!coupon.durationHours && coupon.expiresAt) {
        expiresAt.value =
          new Date(coupon.expiresAt).toISOString().slice(0, 10);
      }

      showInfluencer();

      submit.textContent = "Update Coupon";
      cancel.style.display = "";

      form.scrollIntoView({
        behavior: "smooth"
      });
    }

    cancel.addEventListener("click", resetForm);

    form.addEventListener("submit", async event => {
      event.preventDefault();

      submit.disabled = true;
      message.textContent = "Saving coupon...";

      try {
        if (
          eligibility.value === "influencers" &&
          !influencer.value
        ) {
          throw new Error("Please select an influencer.");
        }

        if (
          type.value === "percentage" &&
          Number(value.value) > 100
        ) {
          throw new Error("Percentage discount cannot exceed 100.");
        }

        const payload = {
          type: type.value,
          value: Number(value.value),
          minOrder: Number(minOrder.value || 0),
          maxDiscount: maxDiscount.value || null,
          usageLimit: usageLimit.value || null,
          eligibility: eligibility.value,
          influencerId:
            eligibility.value === "influencers"
              ? influencer.value
              : null,
          active: active.checked
        };

        if (durationHours.value) {
          payload.durationHours = Number(durationHours.value);
        } else if (expiresAt.value) {
          payload.expiresAt = new Date(
            expiresAt.value + "T23:59:59"
          ).toISOString();
        } else {
          payload.durationHours = null;
        }

        if (editingId) {
          await api(
            "PATCH",
            `/admin/coupons/${encodeURIComponent(editingId)}`,
            payload
          );

          message.textContent = "Coupon updated successfully.";

        } else {
          payload.code = code.value.trim().toUpperCase();

          await api("POST", "/admin/coupons", payload);

          message.textContent = "Coupon created successfully.";
        }

        resetForm();

        await loadCoupons();

      } catch (error) {
        message.textContent = "Error: " + error.message;
      } finally {
        submit.disabled = false;
      }
    });

    async function loadCoupons() {
      try {
        const result = await api("GET", "/admin/coupons");

        allCoupons = result.coupons || [];

        renderCoupons();
      } catch (error) {
        list.replaceChildren(
          el("p", { textContent: error.message })
        );
      }
    }

    function renderCoupons() {
      list.replaceChildren();

      if (!allCoupons.length) {
        list.append(
          el("p", {
            textContent: "No coupons created yet."
          })
        );

        return;
      }

      allCoupons.forEach(coupon => {
        const influencerName =
          influencersList.find(
            user => user.id === coupon.influencerId
          )?.name || "Not assigned";

        const eligibilityName = {
          all: "All Customers",
          new_users: "New Users",
          regular_users: "Regular Customers",
          first_login: "First Login Offer",
          influencers: "Influencer"
        }[coupon.eligibility || "all"];

        const discountText =
          coupon.type === "percentage"
            ? `${coupon.value}% OFF`
            : `₹${coupon.value} OFF`;

        const expiryText = coupon.durationHours
          ? `${coupon.durationHours} hours`
          : coupon.expiresAt
            ? new Date(coupon.expiresAt).toLocaleDateString()
            : "No expiry";

        const card = el(
          "div",
          { className: "x-box" },

          el("h3", { textContent: coupon.code }),
          el("p", { textContent: discountText }),

          el("p", {
            textContent: "Eligibility: " + eligibilityName
          }),

          ...(coupon.eligibility === "influencers"
            ? [
                el("p", {
                  textContent: "Influencer: " + influencerName
                })
              ]
            : []),

          el("p", {
            textContent:
              "Minimum order: ₹" + (coupon.minOrder || 0)
          }),

          el("p", {
            textContent: "Expiry: " + expiryText
          }),

          el("p", {
            textContent:
              `Used: ${coupon.usedCount || 0} / ${coupon.usageLimit || "Unlimited"}`
          }),

          el("p", {
            textContent: coupon.active
              ? "Status: Active"
              : "Status: Inactive"
          }),

          el(
            "div",
            { className: "x-actions" },

            el("button", {
              type: "button",
              className: "btn",
              textContent: "Edit",
              onclick: () => startEdit(coupon)
            }),

            el("button", {
              type: "button",
              className: "btn",
              textContent: coupon.active ? "Deactivate" : "Activate",
              onclick: async () => {
                try {
                  await api(
                    "PATCH",
                    `/admin/coupons/${encodeURIComponent(coupon.id)}`,
                    { active: !coupon.active }
                  );

                  await loadCoupons();

                  toast("Coupon status updated.");
                } catch (error) {
                  toast(error.message);
                }
              }
            }),

            el("button", {
              type: "button",
              className: "btn",
              textContent: "Delete",
              onclick: async () => {
                if (!confirm(`Delete coupon ${coupon.code}?`)) return;

                try {
                  await api(
                    "DELETE",
                    `/admin/coupons/${encodeURIComponent(coupon.id)}`
                  );

                  await loadCoupons();

                  toast("Coupon deleted.");
                } catch (error) {
                  toast(error.message);
                }
              }
            })
          )
        );

        list.append(card);
      });
    }

    form.append(
      heading,
      field("Coupon Code", code),
      field("Discount Type", type),
      field("Discount Value", value),
      field("Minimum Order (₹)", minOrder),
      field("Maximum Discount (₹)", maxDiscount),
      field("Usage Limit", usageLimit),
      field("Customer Eligibility", eligibility),
      influencerWrap,
      field("Expiry After Hours", durationHours),
      field("OR Fixed Expiry Date", expiresAt),
      activeLabel,
      message,
      submit,
      cancel
    );

    cancel.style.display = "none";

    box.replaceChildren(form, list);

    await loadInfluencers();
    await loadCoupons();
  }

  // ---------- PERMISSION-BASED TAB REGISTRATION ----------

  async function initializeTabs() {
    if (initializing) return;

    const tabs = app.querySelector(".tabs");

    if (!tabs) return;

    if (tabs.dataset.extra === "1") return;

    const token = sessionStorage.getItem(TOKEN_KEY);

    if (!token) return;

    initializing = true;

    try {
      await loadCurrentUser();

      // Make sure the dashboard and login session still exist.
      if (!sessionStorage.getItem(TOKEN_KEY)) return;

      const currentTabs = app.querySelector(".tabs");

      if (!currentTabs || currentTabs.dataset.extra === "1") {
        return;
      }

      currentTabs.dataset.extra = "1";

      const views = [
        ["Sales", "sales", sales],
        ["Products", "products", products],
        ["Coupons", "coupons", coupons],
        ["Influencers", "influencers", influencers]
      ];

      views.forEach(([label, permission, view]) => {
        if (!can(permission)) return;

        // Sales currently reads /admin/orders.
        // Therefore staff must have both permissions.
        const button = el("button", {
          className: "tab",
          textContent: label
        });

        button.addEventListener("click", async () => {
          currentTabs.querySelectorAll(".tab").forEach(tab => {
            tab.classList.toggle("active", tab === button);
          });

          const filterLabel = currentTabs.querySelector("label");

          if (filterLabel) {
            filterLabel.hidden = true;
          }

          const wrap = app.querySelector(".wrap");

          if (!wrap) {
            toast("Dashboard content area not found.");
            return;
          }

          const content = el("div", {
            textContent: "Loading..."
          });

          wrap.replaceChildren(content);

          try {
            // Re-check the user's latest role and permissions.
            await loadCurrentUser();

            if (!can(permission)) {
              throw new Error(
                "Your permission for this section has been removed."
              );
            }

            await view(content);

          } catch (error) {
            content.replaceChildren(
              el("p", {
                textContent: error.message
              })
            );
          }
        });

        currentTabs.insertBefore(
          button,
          currentTabs.querySelector(".spacer")
        );
      });

      initializedTabs = token;

    } catch (error) {
      console.error("Admin extra tabs:", error);
    } finally {
      initializing = false;
    }
  }

  // ---------- WATCH DASHBOARD ----------

  const observer = new MutationObserver(() => {
    const tabs = app.querySelector(".tabs");

    if (tabs && tabs.dataset.extra !== "1") {
      initializeTabs();
    }
  });

  observer.observe(app, {
    childList: true,
    subtree: true
  });

  initializeTabs();

})();
