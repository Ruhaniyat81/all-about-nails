
"use strict";

(() => {
  const BASE =
    window.AAN_API_BASE ||
    (location.protocol === "file:" ? "http://localhost:3000" : "");

  const app = document.getElementById("app");
  if (!app) return;

  const TOKEN_KEY = "aanAdminToken";

  const PERMISSIONS = [
    ["orders", "Orders"],
    ["bookings", "Bookings"],
    ["products", "Products"],
    ["coupons", "Coupons"],
    ["reviews", "Reviews"],
    ["sales", "Sales"],
    ["influencers", "Influencers"]
  ];

  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);

    Object.entries(props).forEach(([key, value]) => {
      if (key === "className") node.className = value;
      else if (key === "textContent") node.textContent = value;
      else if (key === "htmlFor") node.htmlFor = value;
      else if (key in node) node[key] = value;
      else node.setAttribute(key, value);
    });

    children.flat().forEach(child => {
      if (child == null) return;
      node.append(
        child instanceof Node
          ? child
          : document.createTextNode(String(child))
      );
    });

    return node;
  };

  const api = async (method, path, body) => {
    const token = sessionStorage.getItem(TOKEN_KEY);

    const response = await fetch(BASE + "/api" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {})
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || "Request failed.");
    }

    return data;
  };

  const style = el("style", {
    textContent: `
      .staff-page { display:grid; gap:22px; }
      .staff-card {
        background:#fff;
        border:1px solid #e6d8d4;
        border-radius:14px;
        padding:18px;
        margin-bottom:14px;
      }
      .staff-card h3 { margin:0 0 7px; color:#101d3b; }
      .staff-muted { color:#77717a; font-size:13px; }
      .staff-form {
        display:grid;
        grid-template-columns:repeat(2,minmax(0,1fr));
        gap:12px;
      }
      .staff-form input {
        width:100%;
        min-width:0;
        padding:11px 12px;
        border:1px solid #e6d8d4;
        border-radius:8px;
        font:inherit;
      }
      .staff-permissions {
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(130px,1fr));
        gap:10px;
        margin:15px 0;
      }
      .staff-permissions label {
        display:flex;
        align-items:center;
        gap:7px;
        font-size:14px;
      }
      .staff-actions {
        display:flex;
        flex-wrap:wrap;
        gap:9px;
        margin-top:14px;
      }
      .staff-btn {
        border:0;
        border-radius:8px;
        padding:10px 15px;
        cursor:pointer;
        font:inherit;
        background:#101d3b;
        color:white;
      }
      .staff-btn.secondary { background:#e9d8d6; color:#252638; }
      .staff-btn.danger { background:#9e3434; color:white; }
      .staff-btn:disabled { opacity:.55; cursor:not-allowed; }
      .staff-message { margin:10px 0; font-size:14px; }
      .staff-message.error { color:#b42318; }
      .staff-message.success { color:#187547; }
      .staff-status {
        display:inline-block;
        border-radius:20px;
        padding:4px 9px;
        font-size:12px;
        background:#e8f5ec;
        color:#187547;
      }
      .staff-status.inactive { background:#fbe9e7; color:#a12c25; }
      @media(max-width:600px) {
        .staff-form { grid-template-columns:1fr; }
        .staff-card { padding:14px; }
      }
    `
  });

  if (!document.getElementById("staff-management-styles")) {
    style.id = "staff-management-styles";
    document.head.append(style);
  }

  const showMessage = (box, message, type = "error") => {
    const old = box.querySelector(".staff-message");
    if (old) old.remove();

    box.prepend(
      el("p", {
        className: "staff-message " + type,
        textContent: message
      })
    );
  };

  const getStaffList = data => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.staff)) return data.staff;
    if (Array.isArray(data.users)) return data.users;
    return [];
  };

  const permissionInputs = (selected = []) => {
    const wrap = el("div", { className: "staff-permissions" });

    PERMISSIONS.forEach(([value, label]) => {
      const checkbox = el("input", {
        type: "checkbox",
        value,
        checked: selected.includes(value)
      });

      checkbox.dataset.permission = value;

      wrap.append(
        el("label", {}, checkbox, label)
      );
    });

    return wrap;
  };

  const readPermissions = wrap =>
    [...wrap.querySelectorAll('input[type="checkbox"]:checked')]
      .map(input => input.dataset.permission);

  async function staffPage(box) {
    box.replaceChildren();

    const page = el("div", { className: "staff-page" });

    const heading = el("div", {},
      el("h2", { textContent: "Staff Management" }),
      el("p", {
        className: "staff-muted",
        textContent:
          "Create staff accounts and control which sections they can access."
      })
    );

    const createCard = el("section", { className: "staff-card" });
    const createForm = el("form", { className: "staff-form" });

    const name = el("input", {
      type: "text",
      placeholder: "Staff full name",
      required: true,
      maxLength: 80
    });

    const email = el("input", {
      type: "email",
      placeholder: "Staff email address",
      required: true,
      maxLength: 150
    });

    const password = el("input", {
      type: "password",
      placeholder: "Temporary password",
      required: true,
      minLength: 8,
      maxLength: 100
    });

    const permissionBox = permissionInputs([
      "orders",
      "bookings"
    ]);

   const createButton = el("button", {
  type: "button",
  className: "staff-btn",
  textContent: "Create Staff Account"
});

createButton.addEventListener("click", () => {
  console.log("CREATE BUTTON CLICKED");
  createForm.requestSubmit();
});

    createCard.append(
  el("h3", { textContent: "Create New Staff" }),
  el("p", {
    className: "staff-muted",
    textContent:
      "Select only the sections this staff member needs to manage."
  })
);

createForm.append(
  name,
  email,
  password,
  el("p", { textContent: "Staff permissions" }),
  permissionBox,
  createButton
);

createCard.append(createForm);

    createForm.append(name, email, password);
    createCard.append(
      el("p", { textContent: "Staff permissions" }),
      permissionBox,
      createButton
    );

    const listCard = el("section", { className: "staff-card" });
    const listHeading = el("h3", {
      textContent: "Existing Staff Accounts"
    });
    const listArea = el("div", {
      textContent: "Loading staff accounts..."
    });

    listCard.append(listHeading, listArea);
    page.append(heading, createCard, listCard);
    box.append(page);

    const loadStaff = async () => {
      listArea.replaceChildren(
        el("p", { className: "staff-muted", textContent: "Loading..." })
      );

      try {
        const data = await api("GET", "/admin/staff");
        const staff = getStaffList(data);

        listArea.replaceChildren();

        if (!staff.length) {
          listArea.append(
            el("p", {
              className: "staff-muted",
              textContent: "No staff accounts have been created yet."
            })
          );
          return;
        }

        staff.forEach(person => {
          const card = el("article", { className: "staff-card" });

          const active = person.isActive !== false;

          const status = el("span", {
            className: "staff-status" + (active ? "" : " inactive"),
            textContent: active ? "Active" : "Access Revoked"
          });

          const currentPermissions = Array.isArray(person.permissions)
            ? person.permissions
            : [];

          const permissionEditor = permissionInputs(currentPermissions);

          const saveButton = el("button", {
            type: "button",
            className: "staff-btn",
            textContent: "Save Permissions"
          });

          const accessButton = el("button", {
            type: "button",
            className: "staff-btn " + (active ? "danger" : "secondary"),
            textContent: active ? "Revoke Access" : "Restore Access"
          });

          const actions = el("div", { className: "staff-actions" },
            saveButton,
            accessButton
          );

          card.append(
            el("div", {},
              el("h3", { textContent: person.name || "Staff Member" }),
              el("p", {
                className: "staff-muted",
                textContent: person.email || ""
              }),
              status
            ),
            el("p", { textContent: "Permissions" }),
            permissionEditor,
            actions
          );

          saveButton.addEventListener("click", async () => {
            saveButton.disabled = true;

            try {
              await api(
                "PATCH",
                "/admin/staff/" + encodeURIComponent(person.id) + "/permissions",
                { permissions: readPermissions(permissionEditor) }
              );

              showMessage(
                card,
                "Staff permissions updated successfully.",
                "success"
              );
            } catch (error) {
              showMessage(card, error.message);
            } finally {
              saveButton.disabled = false;
            }
          });

          accessButton.addEventListener("click", async () => {
            const nextActive = !active;

            const confirmed = window.confirm(
              nextActive
                ? "Restore access for this staff member?"
                : "Revoke access for this staff member?"
            );

            if (!confirmed) return;

            accessButton.disabled = true;

            try {
              await api(
                "PATCH",
                "/admin/staff/" + encodeURIComponent(person.id) + "/access",
                { isActive: nextActive }
              );

              await loadStaff();
            } catch (error) {
              showMessage(card, error.message);
              accessButton.disabled = false;
            }
          });

          listArea.append(card);
        });
      } catch (error) {
        listArea.replaceChildren(
          el("p", {
            className: "staff-message error",
            textContent: error.message
          })
        );
      }
    };

    createForm.addEventListener("submit", async event => {
      event.preventDefault();

      createButton.disabled = true;
      createButton.textContent = "Creating...";

      try {
        const permissions = readPermissions(permissionBox);

        await api("POST", "/admin/staff", {
          name: name.value.trim(),
          email: email.value.trim().toLowerCase(),
          password: password.value,
          permissions
        });

        createForm.reset();
        permissionBox.querySelectorAll("input").forEach(input => {
          input.checked = ["orders", "bookings"].includes(
            input.dataset.permission
          );
        });

        showMessage(
          createCard,
          "Staff account created successfully.",
          "success"
        );

        await loadStaff();
      } catch (error) {
        showMessage(createCard, error.message);
      } finally {
        createButton.disabled = false;
        createButton.textContent = "Create Staff Account";
      }
    });

    await loadStaff();
  }

  let checkedToken = null;
  let checking = false;

  async function addStaffTab() {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      checkedToken = null;
      const oldTab = app.querySelector('[data-staff-management-tab="1"]');
      if (oldTab) oldTab.remove();
      return;
    }

    const tabs = app.querySelector(".tabs");
    if (!tabs) return;

    if (checkedToken === token) return;
    if (checking) return;

    checking = true;

    try {
      const result = await api("GET", "/auth/me");
      const user = result.user || result;

      const existing = tabs.querySelector(
        '[data-staff-management-tab="1"]'
      );

      if (user.role !== "admin") {
        if (existing) existing.remove();
        checkedToken = token;
        return;
      }

      if (existing) {
        checkedToken = token;
        return;
      }

      const button = el("button", {
        type: "button",
        className: "tab",
        textContent: "Staff Management"
      });

      button.dataset.staffManagementTab = "1";

      button.addEventListener("click", async () => {
        tabs.querySelectorAll(".tab").forEach(tab => {
          tab.classList.toggle("active", tab === button);
        });

        const filterLabel = tabs.querySelector("label");
        if (filterLabel) filterLabel.hidden = true;

        const wrap = app.querySelector(".wrap");
        if (!wrap) return;

        const content = el("div", {
          className: "staff-page",
          textContent: "Loading Staff Management..."
        });

        wrap.replaceChildren(content);

        try {
          await staffPage(content);
        } catch (error) {
          content.replaceChildren(
            el("p", {
              className: "staff-message error",
              textContent: error.message
            })
          );
        }
      });

      const spacer = tabs.querySelector(".spacer");
      tabs.insertBefore(button, spacer || null);

      checkedToken = token;
    } catch (error) {
      console.error("Staff Management tab:", error);
    } finally {
      checking = false;
    }
  }

  const observer = new MutationObserver(() => {
    addStaffTab();
  });

  observer.observe(app, {
    childList: true,
    subtree: true
  });

  addStaffTab();

  window.addEventListener("storage", event => {
    if (event.key === TOKEN_KEY) {
      checkedToken = null;
      addStaffTab();
    }
  });
})();
