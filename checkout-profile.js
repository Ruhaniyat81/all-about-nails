
"use strict";

(function () {
  let appliedCouponCode = "";
  let appliedCouponData = null;

  // Get the current form whenever needed because renderCart()
  // can recreate it after cart quantity changes.
  function getForm() {
    return document.getElementById("paymentForm");
  }

  // 1. Load saved customer details
  async function loadSavedProfile() {
    if (!window.AANApi || !window.AANApi.getToken()) return;

    try {
      const [{ user }, { profile }] = await Promise.all([
        window.AANApi.api("GET", "/auth/me"),
        window.AANApi.api("GET", "/profile"),
      ]);

      const form = getForm();
      if (!form) return;

      function fill(name, value) {
        const field = form.elements.namedItem(name);
        if (field && value && !field.value) {
          field.value = value;
        }
      }

      fill("customerName", user.name);
      fill("customerEmail", user.email);
      fill("customerPhone", profile.phone);
      fill("customerAddress", profile.address);

    } catch (error) {
      console.error("Could not load saved checkout details:", error);
    }
  }

  loadSavedProfile();

  // 2. Cart and customer helpers
  function getCartItems() {
    const keys = ["aanCart", "aan_cart", "cart", "items"];

    for (const key of keys) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;

        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed) && parsed.length) {
          return parsed.map(item => ({
            id: item.id,
            qty: Number(item.qty || item.quantity || 1),
          }));
        }
      } catch {
        // Ignore invalid cart data.
      }
    }

    return [];
  }

  function getField(form, name) {
    const field = form.elements.namedItem(name);
    return field ? String(field.value || "").trim() : "";
  }

  function getPaymentMethod(form) {
    const checked = form.querySelector(
      'input[name="paymentMethod"]:checked'
    );

    if (checked) return checked.value;

    const select = form.elements.namedItem("paymentMethod");

    return select && select.value ? select.value : "upi";
  }

  function clearCart() {
    ["aanCart", "aan_cart", "cart", "items"].forEach(key => {
      localStorage.removeItem(key);
    });

    if (typeof window.updateCartCount === "function") {
      window.updateCartCount();
    }
  }

  // 3. Status messages
  function showStatus(message, type = "info") {
    const form = getForm();
    if (!form) return;

    let statusEl = document.getElementById("paymentStatus");

    if (!statusEl) {
      statusEl = document.createElement("div");
      statusEl.id = "paymentStatus";

      statusEl.style.cssText = [
        "margin-top:14px",
        "padding:12px 14px",
        "border-radius:10px",
        "font-size:14px",
        "line-height:1.45",
      ].join(";");

      form.appendChild(statusEl);
    }

    statusEl.textContent = message;
    statusEl.style.display = "block";

    if (type === "success") {
      statusEl.style.background = "#edf8f1";
      statusEl.style.color = "#1f5f3a";
      statusEl.style.border = "1px solid #b9e2c7";
    } else if (type === "error") {
      statusEl.style.background = "#fdf1f1";
      statusEl.style.color = "#8b2525";
      statusEl.style.border = "1px solid #f2c2c2";
    } else {
      statusEl.style.background = "#faf6f3";
      statusEl.style.color = "#4a3f3a";
      statusEl.style.border = "1px solid #e7ddd6";
    }
  }

  // 4. Checkout total display
  function updateSummary(data) {
    const subtotal = Number(data.subtotal || 0);
    const discount = Number(data.discount || 0);
    const shipping = Number(data.shipping || 0);
    const finalTotal = Number(data.total || 0);

    const subtotalEl = document.getElementById("checkoutSubtotal");
    const shippingEl = document.getElementById("checkoutShipping");
    const discountRow = document.getElementById("checkoutDiscountRow");
    const discountEl = document.getElementById("checkoutDiscount");
    const totalEl = document.getElementById("checkoutTotal");
    const submitBtn = getForm()?.querySelector('button[type="submit"]');

    if (subtotalEl) subtotalEl.textContent = `₹${subtotal}`;

    if (shippingEl) shippingEl.textContent = `₹${shipping}`;

    if (discountRow) {
      discountRow.hidden = discount <= 0;
    }

    if (discountEl) {
      discountEl.textContent = `-₹${discount}`;
    }

    if (totalEl) {
      totalEl.textContent = `₹${finalTotal}`;
    }

    if (submitBtn) {
      submitBtn.textContent = `Proceed to checkout · ₹${finalTotal}`;
    }
  }

  function resetSummary() {
    const cart = getCartItems();

    // Display subtotal from the visible cart.
    let subtotal = 0;

    try {
      const raw = localStorage.getItem("aanCart");
      const parsed = raw ? JSON.parse(raw) : [];

      if (Array.isArray(parsed)) {
        subtotal = parsed.reduce((sum, item) => {
          return sum + Number(item.price || 0) *
            Number(item.qty || item.quantity || 1);
        }, 0);
      }
    } catch {
      subtotal = 0;
    }

    const subtotalEl = document.getElementById("checkoutSubtotal");
    const shippingEl = document.getElementById("checkoutShipping");
    const discountRow = document.getElementById("checkoutDiscountRow");
    const discountEl = document.getElementById("checkoutDiscount");
    const totalEl = document.getElementById("checkoutTotal");
    const submitBtn = getForm()?.querySelector('button[type="submit"]');

    if (subtotalEl) subtotalEl.textContent = `₹${subtotal}`;
    if (shippingEl) shippingEl.textContent = "Calculated later";
    if (discountRow) discountRow.hidden = true;
    if (discountEl) discountEl.textContent = "-₹0";
    if (totalEl) totalEl.textContent = `₹${subtotal}`;

    if (submitBtn) {
      submitBtn.textContent = `Proceed to checkout · ₹${subtotal}`;
    }
  }

  function showCouponMessage(message, type) {
    const messageEl = document.getElementById("couponMessage");
    if (!messageEl) return;

    messageEl.textContent = message;
    messageEl.className = `coupon-message ${type}`;
  }

  function clearCouponState() {
    appliedCouponCode = "";
    appliedCouponData = null;

    const input = document.getElementById("couponCode");
    const applied = document.getElementById("appliedCoupon");

    if (input) input.disabled = false;
    if (applied) applied.classList.remove("visible");

    resetSummary();
  }

  // 5. Apply coupon using backend validation
  async function applyCoupon() {
    if (!window.AANApi || !window.AANApi.getToken()) {
      showCouponMessage(
        "Please log in before applying a coupon.",
        "error"
      );
      return;
    }

    const input = document.getElementById("couponCode");
    const applyBtn = document.getElementById("applyCouponBtn");

    if (!input || !applyBtn) return;

    const code = input.value.trim().toUpperCase();

    if (!code) {
      showCouponMessage("Please enter a coupon code.", "error");
      return;
    }

    const items = getCartItems();

    if (!items.length) {
      showCouponMessage("Your cart is empty.", "error");
      return;
    }

    applyBtn.disabled = true;
    applyBtn.textContent = "Checking...";

    try {
      const result = await window.AANApi.api(
        "POST",
        "/payments/validate-coupon",
        {
          items,
          couponCode: code,
        }
      );

      appliedCouponCode = code;
      appliedCouponData = result;

      const input = document.getElementById("couponCode");
      const applied = document.getElementById("appliedCoupon");
      const appliedText = document.getElementById("appliedCouponText");

      if (input) input.disabled = true;

      if (appliedText) {
        appliedText.textContent = `${code} applied successfully`;
      }

      if (applied) {
        applied.classList.add("visible");
      }

      updateSummary(result);

      showCouponMessage(
        `Congratulations! You saved ₹${Number(result.discount || 0)}.`,
        "success"
      );

    } catch (error) {
      appliedCouponCode = "";
      appliedCouponData = null;

      showCouponMessage(
        error.message || "This coupon could not be applied.",
        "error"
      );

    } finally {
      const currentBtn = document.getElementById("applyCouponBtn");

      if (currentBtn) {
        currentBtn.disabled = false;
        currentBtn.textContent = "Apply";
      }
    }
  }

  // 6. Event delegation: works even when renderCart recreates elements.
  document.addEventListener("click", async event => {
    const applyBtn = event.target.closest("#applyCouponBtn");
    const removeBtn = event.target.closest("#removeCouponBtn");

    if (applyBtn) {
      event.preventDefault();
      await applyCoupon();
      return;
    }

    if (removeBtn) {
      event.preventDefault();

      clearCouponState();

      const input = document.getElementById("couponCode");
      const messageEl = document.getElementById("couponMessage");

      if (input) {
        input.value = "";
        input.disabled = false;
      }

      if (messageEl) {
        messageEl.textContent = "";
        messageEl.className = "coupon-message";
      }
    }
  });

  // Allow Enter key to apply coupon without submitting the checkout form.
  document.addEventListener("keydown", event => {
    if (
      event.key === "Enter" &&
      event.target &&
      event.target.id === "couponCode"
    ) {
      event.preventDefault();
      applyCoupon();
    }
  });

  // If cart contents change, clear any previously applied coupon.
  const cartContainer = document.getElementById("cartItems");

  if (cartContainer) {
    const observer = new MutationObserver(() => {
      if (appliedCouponCode) {
        clearCouponState();

        const messageEl = document.getElementById("couponMessage");
        if (messageEl) {
          messageEl.textContent = "";
          messageEl.className = "coupon-message";
        }
      }
    });

    observer.observe(cartContainer, {
      childList: true,
      subtree: true,
    });
  }

  // 7. Handle checkout submission
  document.addEventListener("submit", async event => {
    const form = event.target;

    if (!form || form.id !== "paymentForm") return;

    event.preventDefault();

    if (!window.AANApi || !window.AANApi.getToken()) {
      showStatus(
        "Please log in to your account before placing an order.",
        "error"
      );
      return;
    }

    const items = getCartItems();

    if (!items.length) {
      showStatus(
        "Your bag is empty. Please add a nail set before checking out.",
        "error"
      );
      return;
    }

    const customer = {
      name: getField(form, "customerName"),
      email: getField(form, "customerEmail"),
      phone: getField(form, "customerPhone"),
      address: getField(form, "customerAddress"),
    };

    if (
      !customer.name ||
      !customer.email ||
      !customer.phone ||
      customer.address.length < 8
    ) {
      showStatus(
        "Please fill in your name, email, phone number, and complete delivery address.",
        "error"
      );
      return;
    }

    const paymentMethod = getPaymentMethod(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn?.textContent || "Place Order";

    function setLoading(isLoading, label) {
      if (!submitBtn) return;

      submitBtn.disabled = isLoading;
      submitBtn.style.opacity = isLoading ? "0.7" : "1";
      submitBtn.style.cursor = isLoading ? "not-allowed" : "pointer";

      submitBtn.textContent = isLoading
        ? (label || "Processing...")
        : originalBtnText;
    }

    setLoading(
      true,
      paymentMethod === "cod"
        ? "Opening ₹100 advance..."
        : "Opening payment..."
    );

    showStatus("Please wait while we prepare your order...", "info");

    try {
      const created = await window.AANApi.api(
        "POST",
        "/payments/create-order",
        {
          items,
          customer,
          paymentMethod,
          couponCode: appliedCouponCode || undefined,
        }
      );

      if (typeof window.Razorpay !== "function") {
        throw new Error(
          "Payment window could not load. Please refresh the page and try again."
        );
      }

      const rzp = new window.Razorpay({
        key: created.keyId,
        amount: created.razorpayOrder.amount,
        currency: created.razorpayOrder.currency || "INR",
        name: "All About Nails",

        description: paymentMethod === "cod"
          ? `₹${created.chargeNow} COD Advance for Order ${created.code}`
          : `Order ${created.code}`,

        order_id: created.razorpayOrder.id,

        prefill: {
          name: customer.name,
          email: customer.email,
          contact: customer.phone,
        },

        theme: {
          color: "#702b3c",
        },

        handler: async function (response) {
          setLoading(true, "Verifying payment...");

          showStatus(
            "Confirming your payment, please do not close this page...",
            "info"
          );

          try {
            const verified = await window.AANApi.api(
              "POST",
              "/payments/verify",
              {
                orderId: created.orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }
            );

            clearCart();
            appliedCouponCode = "";
            appliedCouponData = null;

            const msg = verified.balanceDue > 0
              ? `₹${verified.advancePaid} advance received! Order ${verified.code} is confirmed. Please pay ₹${verified.balanceDue} on delivery.`
              : `Payment successful! Your order ${verified.code} is confirmed.`;

            showStatus(msg, "success");
            form.reset();

          } catch (err) {
            showStatus(
              `Payment was received, but verification needs a moment (${err.message}). Please share order code ${created.code} with us if it does not update.`,
              "error"
            );
          } finally {
            setLoading(false);
          }
        },

        modal: {
          ondismiss: function () {
            setLoading(false);

            showStatus(
              `Payment was cancelled. Order ${created.code} is still pending — you can try again anytime.`,
              "info"
            );
          },
        },
      });

      rzp.on("payment.failed", function (resp) {
        setLoading(false);

        const reason =
          resp?.error?.description ||
          "Payment could not be completed.";

        showStatus(`${reason} Please try again.`, "error");
      });

      rzp.open();

    } catch (err) {
      setLoading(false);

      showStatus(
        err.message || "Something went wrong. Please try again.",
        "error"
      );
    }
  });

})();
