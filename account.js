
"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const API = window.AANApi;

    if (!API) {
        alert("API client not loaded. Please check api-client.js.");
        return;
    }

    const $ = id => document.getElementById(id);

    let currentUser = null;
    let currentProfile = {};
    let currentAddresses = [];
    let currentOrders = [];

    const api = (method, path, body) => API.api(method, path, body);

    function showMessage(id, message, type = "success") {
        const el = $(id);
        if (!el) return;

        el.textContent = message;
        el.className = `account-message show ${type}`;
    }

    function clearMessage(id) {
        const el = $(id);
        if (el) {
            el.textContent = "";
            el.className = "account-message";
        }
    }

    function value(id) {
        return $(id)?.value?.trim() || "";
    }

    function setValue(id, val) {
        if ($(id)) $(id).value = val ?? "";
    }

    function checked(id) {
        return Boolean($(id)?.checked);
    }

    function setChecked(id, val) {
        if ($(id)) $(id).checked = Boolean(val);
    }

    function escapeHTML(input) {
        return String(input ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function money(amount, currency = "INR") {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency
        }).format(Number(amount || 0));
    }

    function dateText(date) {
        if (!date) return "Not available";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) return String(date);

        return parsed.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function statusClass(status) {
        return String(status || "")
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, "");
    }

    function logoutAndRedirect() {
        API.logout();
        window.location.href = "login.html";
    }

    function showError(id, error) {
        console.error(error);

        showMessage(
            id,
            error?.message || "Something went wrong. Please try again.",
            "error"
        );
    }

    function setSection(section) {
    document.querySelectorAll(".account-section").forEach(el => {
        el.classList.remove("active");
    });

    document.querySelectorAll("[data-section]").forEach(el => {
        el.classList.remove("active");
    });

    const target = document.getElementById(`section-${section}`);

    if (target) target.classList.add("active");

    const button = document.querySelector(
        `[data-section="${section}"]`
    );

    if (button) button.classList.add("active");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

    function bindNavigation() {
        document.querySelectorAll("[data-section]").forEach(button => {
            button.addEventListener("click", () => {
                setSection(button.dataset.section);
            });
        });

        document.querySelectorAll("[data-go]").forEach(button => {
            button.addEventListener("click", () => {
                setSection(button.dataset.go);
            });
        });

        $("logoutButton")?.addEventListener("click", logoutAndRedirect);
    }

    async function loadAccount() {
        try {
            const [meResponse, profileResponse, orderResponse, addressResponse] =
                await Promise.all([
                    api("GET", "/auth/me"),
                    api("GET", "/profile"),
                    api("GET", "/orders/mine"),
                    api("GET", "/account/addresses")
                ]);

            currentUser = meResponse.user || meResponse;
            currentProfile = profileResponse.profile || {};

            currentOrders = Array.isArray(orderResponse.orders)
                ? orderResponse.orders
                : [];

            currentAddresses = Array.isArray(addressResponse.addresses)
                ? addressResponse.addresses
                : [];

            renderUser();
            renderPersonal();
            renderAddresses();
            renderOrders();
            renderOverview();
            renderPreferences();
            renderNotifications();
            renderLastLogin();
            renderHandImage();
if ($("accountContent")) {
    $("accountContent").hidden = false;
}

if ($("accountMessage")) {
    $("accountMessage").hidden = true;
    $("accountMessage").textContent = "";
}

} catch (error) {
    console.error("Account loading error:", error);

    const content = $("accountContent");

    if (content) {
        content.hidden = false;
        content.innerHTML = `
            <div class="empty-state">
                <strong>Unable to load your account</strong>
                <p>${escapeHTML(error.message)}</p>
                <p><a href="login.html">Please log in again</a></p>
            </div>
        `;
    }
}

    }

    function renderUser() {
        if (!currentUser) return;

        const name = currentUser.name || "Customer";
        const email = currentUser.email || "";

        if ($("sidebarName")) $("sidebarName").textContent = name;
        if ($("sidebarEmail")) $("sidebarEmail").textContent = email;

        const avatar = currentProfile.avatar || currentUser.avatar;

        if (avatar && $("avatarPreview")) {
            $("avatarPreview").src = avatar;
            $("avatarPreview").style.display = "block";

            if ($("avatarPlaceholder")) {
                $("avatarPlaceholder").style.display = "none";
            }
        } else {
            if ($("avatarPreview")) {
                $("avatarPreview").style.display = "none";
            }

            if ($("avatarPlaceholder")) {
                $("avatarPlaceholder").style.display = "grid";
                $("avatarPlaceholder").textContent =
                    name.charAt(0).toUpperCase();
            }
        }
    }

    function renderPersonal() {
        if (!currentUser) return;

        setValue("personalName", currentUser.name);
        setValue("personalEmail", currentUser.email);
        setValue("personalPhone", currentProfile.phone);
    }

    async function savePersonal(event) {
        event.preventDefault();
        clearMessage("personalMessage");

        try {
            await api("PUT", "/account/personal", {
                name: value("personalName"),
                phone: value("personalPhone")
            });

            await api("PUT", "/profile", {
                phone: value("personalPhone"),
                address: currentProfile.address || "",
                handImage: currentProfile.handImage || ""
            });

            await loadAccount();

            showMessage(
                "personalMessage",
                "Your personal information has been updated."
            );

        } catch (error) {
            showError("personalMessage", error);
        }
    }

    async function fileToDataURL(file, maxSize = 900, quality = 0.82) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onerror = () => reject(
                new Error("Unable to read selected image.")
            );

            reader.onload = () => {
                const img = new Image();

                img.onerror = () => reject(
                    new Error("Invalid image file.")
                );

                img.onload = () => {
                    const canvas = document.createElement("canvas");

                    const scale = Math.min(
                        1,
                        maxSize / Math.max(img.width, img.height)
                    );

                    canvas.width = Math.round(img.width * scale);
                    canvas.height = Math.round(img.height * scale);

                    const context = canvas.getContext("2d");

                    context.drawImage(
                        img,
                        0,
                        0,
                        canvas.width,
                        canvas.height
                    );

                    resolve(canvas.toDataURL("image/jpeg", quality));
                };

                img.src = reader.result;
            };

            reader.readAsDataURL(file);
        });
    }

    async function uploadAvatar(event) {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            showMessage(
                "personalMessage",
                "Please select a valid image.",
                "error"
            );
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showMessage(
                "personalMessage",
                "Image size must be less than 5 MB.",
                "error"
            );
            return;
        }

        try {
            const image = await fileToDataURL(file);

            await api("PUT", "/account/avatar", { avatar: image });

            await loadAccount();

            showMessage(
                "personalMessage",
                "Profile picture updated successfully."
            );

        } catch (error) {
            showError("personalMessage", error);
        }

        event.target.value = "";
    }

    function renderAddresses() {
        const container = $("addressesList");
        if (!container) return;

        container.replaceChildren();

        if (!currentAddresses.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <strong>No saved addresses</strong>
                    Add your first delivery address above.
                </div>
            `;
            return;
        }

        currentAddresses.forEach(address => {
            const card = document.createElement("div");
            card.className = "address-card";

            const top = document.createElement("div");
            top.className = "address-top";

            const heading = document.createElement("div");
            const title = document.createElement("h3");

            title.textContent = address.label || "Address";

            const phone = document.createElement("p");
            phone.textContent = address.phone || "";

            const addressText = document.createElement("p");
            addressText.textContent = address.address || "";

            heading.append(title, phone, addressText);

            top.appendChild(heading);

            if (address.isDefault) {
                const badge = document.createElement("span");
                badge.className = "default-label";
                badge.textContent = "DEFAULT";
                top.appendChild(badge);
            }

            const actions = document.createElement("div");
            actions.className = "address-actions";

            const edit = document.createElement("button");
            edit.className = "secondary-btn";
            edit.textContent = "Edit";

            edit.addEventListener("click", () => {
                setValue("addressId", address.id);
                setValue("addressLabel", address.label);
                setValue("addressPhone", address.phone);
                setValue("addressText", address.address);

                setSection("addresses");

                $("addressForm")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            });

            const makeDefault = document.createElement("button");
            makeDefault.className = "secondary-btn";
            makeDefault.textContent = "Set default";

            makeDefault.addEventListener("click", () => {
                setDefaultAddress(address.id);
            });

            const remove = document.createElement("button");
            remove.className = "danger-btn";
            remove.textContent = "Delete";

            remove.addEventListener("click", () => {
                deleteAddress(address.id);
            });

            actions.append(edit, makeDefault, remove);
            card.append(top, actions);
            container.appendChild(card);
        });
    }

    async function saveAddress(event) {
        event.preventDefault();
        clearMessage("addressMessage");

        const id = value("addressId");

        const payload = {
            label: value("addressLabel"),
            phone: value("addressPhone"),
            address: value("addressText")
        };

        try {
            if (id) {
                await api(
                    "PUT",
                    `/account/addresses/${encodeURIComponent(id)}`,
                    payload
                );
            } else {
                await api("POST", "/account/addresses", payload);
            }

            setValue("addressId", "");
            setValue("addressLabel", "");
            setValue("addressPhone", "");
            setValue("addressText", "");

            await loadAddresses();

            showMessage(
                "addressMessage",
                id ? "Address updated." : "New address added."
            );

        } catch (error) {
            showError("addressMessage", error);
        }
    }

    async function loadAddresses() {
        const result = await api("GET", "/account/addresses");

        currentAddresses = result.addresses || [];

        renderAddresses();
    }

    async function setDefaultAddress(id) {
        try {
            await api(
                "PUT",
                `/account/addresses/${encodeURIComponent(id)}/default`,
                {}
            );

            await loadAddresses();

        } catch (error) {
            showMessage(
                "addressMessage",
                error.message || "Unable to set default address.",
                "error"
            );
        }
    }

    async function deleteAddress(id) {
        if (!confirm("Are you sure you want to delete this address?")) {
            return;
        }

        try {
            await api(
                "DELETE",
                `/account/addresses/${encodeURIComponent(id)}`
            );

            await loadAddresses();

            showMessage("addressMessage", "Address deleted.");

        } catch (error) {
            showMessage(
                "addressMessage",
                error.message || "Unable to delete address.",
                "error"
            );
        }
    }

    function renderPreferences() {
        const preferences = currentProfile.preferences || {};

        setValue("nailShape", preferences.nailShape);
        setValue("nailLength", preferences.nailLength);
        setValue("nailSize", preferences.nailSize);
        setValue("nailColours", preferences.nailColours);
        setValue("favouriteCollections", preferences.favouriteCollections);
    }

    async function savePreferences(event) {
        event.preventDefault();
        clearMessage("preferencesMessage");

        try {
            await api("PUT", "/account/preferences", {
                nailShape: value("nailShape"),
                nailLength: value("nailLength"),
                nailSize: value("nailSize"),
                nailColours: value("nailColours"),
                favouriteCollections: value("favouriteCollections")
            });

            currentProfile.preferences = {
                nailShape: value("nailShape"),
                nailLength: value("nailLength"),
                nailSize: value("nailSize"),
                nailColours: value("nailColours"),
                favouriteCollections: value("favouriteCollections")
            };

            showMessage(
                "preferencesMessage",
                "Shopping preferences saved successfully."
            );

        } catch (error) {
            showError("preferencesMessage", error);
        }
    }

    function renderNotifications() {
        const settings = currentProfile.notifications || {};

        setChecked("orderUpdates", settings.orderUpdates ?? true);
        setChecked("paymentUpdates", settings.paymentUpdates ?? true);
        setChecked("shippingUpdates", settings.shippingUpdates ?? true);
        setChecked("newArrivals", settings.newArrivals ?? false);
        setChecked("offers", settings.offers ?? false);
        setChecked("emailNotifications", settings.emailNotifications ?? false);
    }

    async function saveNotifications(event) {
        event.preventDefault();
        clearMessage("notificationsMessage");

        try {
            const settings = {
                orderUpdates: checked("orderUpdates"),
                paymentUpdates: checked("paymentUpdates"),
                shippingUpdates: checked("shippingUpdates"),
                newArrivals: checked("newArrivals"),
                offers: checked("offers"),
                emailNotifications: checked("emailNotifications")
            };

            await api("PUT", "/account/notifications", settings);

            currentProfile.notifications = settings;

            showMessage(
                "notificationsMessage",
                "Notification preferences saved."
            );

        } catch (error) {
            showError("notificationsMessage", error);
        }
    }

    function renderLastLogin() {
        const date = currentUser?.lastLoginAt;

        if ($("lastLogin")) {
            $("lastLogin").textContent = date
                ? dateText(date)
                : "Not available";
        }
    }

    async function changePassword(event) {
        event.preventDefault();
        clearMessage("passwordMessage");

        const currentPassword = value("currentPassword");
        const newPassword = value("newPassword");
        const confirmPassword = value("confirmPassword");

        if (newPassword !== confirmPassword) {
            showMessage(
                "passwordMessage",
                "New password and confirmation do not match.",
                "error"
            );
            return;
        }

        if (newPassword.length < 8) {
            showMessage(
                "passwordMessage",
                "New password must contain at least 8 characters.",
                "error"
            );
            return;
        }

        try {
            await api("PUT", "/account/password", {
                currentPassword,
                newPassword
            });

            showMessage(
                "passwordMessage",
                "Password changed. Please log in again."
            );

            $("passwordForm")?.reset();

            setTimeout(logoutAndRedirect, 1500);

        } catch (error) {
            showError("passwordMessage", error);
        }
    }

    async function logoutAllDevices() {
        if (!confirm("Log out from all devices, including this one?")) {
            return;
        }

        try {
            await api("POST", "/account/logout-all", {});

            alert("All sessions have been logged out.");

            logoutAndRedirect();

        } catch (error) {
            alert(error.message || "Unable to log out all devices.");
        }
    }

    function renderOrders() {
        const container = $("ordersList");
        if (!container) return;

        container.replaceChildren();

        if (!currentOrders.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <strong>No orders yet</strong>
                    Your orders will appear here after your first purchase.
                </div>
            `;
            return;
        }

        [...currentOrders]
            .sort((a, b) =>
                new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
            )
            .forEach(order => {
                const card = document.createElement("article");
                card.className = "order-card";

                const top = document.createElement("div");
                top.className = "order-top";

                const details = document.createElement("div");

                const heading = document.createElement("h3");
                heading.textContent = `Order #${order.code || order.id}`;

                const date = document.createElement("p");
                date.textContent = dateText(order.createdAt);

                const total = document.createElement("p");
                total.textContent = `Total: ${money(order.total, order.currency || "INR")}`;

                const payment = document.createElement("p");
                payment.textContent =
                    `Payment method: ${order.paymentMethod || "Not specified"}`;

                details.append(heading, date, total, payment);

                const status = document.createElement("span");
                status.className = `status-pill ${statusClass(order.status)}`;
                status.textContent = order.status || "Pending";

                top.append(details, status);

                const items = document.createElement("p");

                items.textContent = (order.items || []).map(item => {
                    const name = item.name || item.title || "Product";
                    const quantity = Number(item.quantity || 1);

                    return `${name} × ${quantity}`;
                }).join(", ") || "Order items";

                card.append(top, items);

                if (order.tracking) {
                    const tracking = document.createElement("p");
                    tracking.textContent =
                        `Tracking: ${order.tracking}`;
                    card.appendChild(tracking);
                }

                const actions = document.createElement("div");
                actions.className = "order-actions";

                const invoice = document.createElement("button");
                invoice.className = "secondary-btn";
                invoice.textContent = "Print invoice";

                invoice.addEventListener("click", () => {
                    printInvoice(order);
                });

                actions.appendChild(invoice);

                if (String(order.status).toLowerCase() === "pending") {
                    const cancel = document.createElement("button");

                    cancel.className = "danger-btn";
                    cancel.textContent = "Cancel order";

                    cancel.addEventListener("click", () => {
                        cancelOrder(order.id);
                    });

                    actions.appendChild(cancel);
                }

                card.appendChild(actions);
                container.appendChild(card);
            });
    }

    function renderOverview() {
        const recent = $("recentOrders");
        if (!recent) return;

        recent.replaceChildren();

        if (!currentOrders.length) {
            recent.innerHTML = `
                <div class="empty-state">
                    <strong>Welcome to All About Nails</strong>
                    Your recent orders will appear here.
                </div>
            `;
            return;
        }

        const orders = [...currentOrders]
            .sort((a, b) =>
                new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
            )
            .slice(0, 3);

        orders.forEach(order => {
            const item = document.createElement("div");
            item.className = "order-card";

            const heading = document.createElement("h3");
            heading.textContent = `Order #${order.code || order.id}`;

            const status = document.createElement("span");
            status.className = `status-pill ${statusClass(order.status)}`;
            status.textContent = order.status || "Pending";

            const total = document.createElement("p");
            total.textContent = money(order.total, order.currency || "INR");

            item.append(heading, status, total);
            recent.appendChild(item);
        });
    }

    function printInvoice(order) {
        const popup = window.open("", "_blank", "width=800,height=700");

        if (!popup) {
            alert("Please allow pop-ups to print your invoice.");
            return;
        }

        const items = (order.items || []).map(item => {
            const name = escapeHTML(item.name || item.title || "Product");
            const quantity = Number(item.quantity || 1);
            const price = Number(item.price || 0);

            return `
                <tr>
                    <td>${name}</td>
                    <td>${quantity}</td>
                    <td>${money(price, order.currency || "INR")}</td>
                    <td>${money(price * quantity, order.currency || "INR")}</td>
                </tr>
            `;
        }).join("");

        popup.document.write(`
            <!doctype html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>Invoice ${escapeHTML(order.code || order.id)}</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        padding: 35px;
                        color: #292329;
                    }
                    h1 { color: #641b32; }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 25px;
                    }
                    th, td {
                        border-bottom: 1px solid #ddd;
                        padding: 12px;
                        text-align: left;
                    }
                    .total {
                        text-align: right;
                        margin-top: 25px;
                        font-size: 20px;
                        font-weight: bold;
                    }
                    .muted { color: #777; }
                </style>
            </head>
            <body>
                <h1>ALL ABOUT NAILS</h1>
                <p class="muted">Order Invoice</p>
                <hr>
                <p><strong>Order:</strong> ${escapeHTML(order.code || order.id)}</p>
                <p><strong>Date:</strong> ${escapeHTML(dateText(order.createdAt))}</p>
                <p><strong>Status:</strong> ${escapeHTML(order.status || "Pending")}</p>
                <p><strong>Payment:</strong> ${escapeHTML(order.paymentMethod || "Not specified")}</p>

                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Qty</th>
                            <th>Price</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>${items}</tbody>
                </table>

                <div class="total">
                    Total: ${escapeHTML(money(order.total, order.currency || "INR"))}
                </div>

                <p class="muted">Thank you for shopping with All About Nails.</p>
                <script>
                    window.onload = function() {
                        window.print();
                    };
                <\/script>
            </body>
            </html>
        `);

        popup.document.close();
    }

    async function cancelOrder(id) {
        if (!confirm(
            "Are you sure you want to cancel this pending order?"
        )) {
            return;
        }

        try {
            await api(
                "POST",
                `/orders/${encodeURIComponent(id)}/cancel`,
                {}
            );

            const result = await api("GET", "/orders/mine");

            currentOrders = result.orders || [];

            renderOrders();
            renderOverview();

            alert("Your order has been cancelled.");

        } catch (error) {
            alert(error.message || "Unable to cancel this order.");
        }
    }

    function renderHandImage() {
        const image = currentProfile.handImage;

        if ($("handImagePreview")) {
            if (image) {
                $("handImagePreview").src = image;
                $("handImagePreview").style.display = "block";
            } else {
                $("handImagePreview").removeAttribute("src");
                $("handImagePreview").style.display = "none";
            }
        }
    }

    async function deleteHandImage() {
        if (!confirm("Delete your saved hand image?")) return;

        try {
            await api("DELETE", "/account/hand-image");

            currentProfile.handImage = "";

            renderHandImage();

            showMessage(
                "privacyMessage",
                "Saved hand image deleted."
            );

        } catch (error) {
            showError("privacyMessage", error);
        }
    }

    async function deactivateAccount(event) {
        event.preventDefault();

        if (!confirm(
            "Are you sure you want to deactivate your account?"
        )) return;

        try {
            await api("POST", "/account/deactivate", {
                password: value("deactivatePassword")
            });

            alert("Your account has been deactivated.");

            logoutAndRedirect();

        } catch (error) {
            showMessage(
                "privacyMessage",
                error.message || "Unable to deactivate account.",
                "error"
            );
        }
    }

    async function deleteAccount(event) {
        event.preventDefault();

        const confirmation = prompt(
            'Type DELETE to permanently delete your account.'
        );

        if (confirmation !== "DELETE") return;

        try {
            await api("DELETE", "/account", {
                password: value("deletePassword")
            });

            alert(
                "Your account has been deleted. Existing order records may be retained for business records."
            );

            logoutAndRedirect();

        } catch (error) {
            showMessage(
                "privacyMessage",
                error.message || "Unable to delete account.",
                "error"
            );
        }
    }

    function bindForms() {
        $("personalForm")?.addEventListener("submit", savePersonal);
        $("avatarInput")?.addEventListener("change", uploadAvatar);

        $("addressForm")?.addEventListener("submit", saveAddress);

        $("cancelAddressEdit")?.addEventListener("click", () => {
            $("addressForm")?.reset();
            setValue("addressId", "");
            clearMessage("addressMessage");
        });

        $("passwordForm")?.addEventListener("submit", changePassword);
        $("logoutAllButton")?.addEventListener("click", logoutAllDevices);

        $("preferencesForm")?.addEventListener("submit", savePreferences);
        $("notificationsForm")?.addEventListener("submit", saveNotifications);

        $("deleteHandImage")?.addEventListener("click", deleteHandImage);

        $("deactivateForm")?.addEventListener(
            "submit",
            deactivateAccount
        );

        $("deleteAccountForm")?.addEventListener(
            "submit",
            deleteAccount
        );
    }

    bindNavigation();
    bindForms();

    if (!API.getToken()) {
        window.location.href = "login.html";
        return;
    }

    loadAccount();
});
