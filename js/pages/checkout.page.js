import { renderNavbar, updateNavbarCounters } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";

import { getProductById } from "../services/product.service.js";

import { getCartItems, getCartCount } from "../modules/cart/cart.service.js";
import {
  createOrder,
  getCheckoutDraft,
  saveCheckoutDraft,
  validateCheckoutData,
  validateCoupon,
  SUPPORTED_GOVERNORATES,
  SUPPORTED_PAYMENT_METHODS,
} from "../modules/checkout/checkout.service.js";
import {
  initializeTheme,
  toggleTheme,
} from "../modules/theme/theme.service.js";
import { formatCurrency, getDiscountedPrice } from "../utils/currency.js";
import { showToast } from "../components/toast.js";
import { createCheckoutSkeleton } from "../components/skeleton.js";
import { initializeBackToTop } from "../components/back-to-top.js";

const app = document.querySelector("#app");

let checkoutProducts = [];
let isSubmitting = false;
let appliedCoupon = null;

function formatPrice(value) {
  return formatCurrency(value);
}

function renderPage() {
  const draft = getCheckoutDraft() || {};
  appliedCoupon = null;

  if (draft.couponCode) {
    const savedCoupon = validateCoupon(draft.couponCode);

    if (savedCoupon.success) {
      appliedCoupon = savedCoupon;
    }
  }

  app.innerHTML = `
        ${renderNavbar()}

        <main class="container-custom checkout-page">

            <header class="checkout-header">
                <span class="section-subtitle">ALMOST THERE</span>
                <h1>Checkout</h1>
                <p>Complete your information to place your order.</p>
            </header>

            <div id="checkoutLoading" class="products-loading">
                <div class="spinner-border text-primary"></div>
                <p>Preparing your order...</p>
            </div>

            <div id="checkoutEmpty" class="empty-state" hidden>
                <i class="bi bi-cart-x"></i>
                <h3>Your Cart is Empty</h3>
                <p>Add products before proceeding to checkout.</p>
                <a href="./products.html" class="btn btn-primary">
                    Browse Products
                </a>
            </div>

            <div id="checkoutContent" class="checkout-layout" hidden>

                <form id="checkoutForm" novalidate>

                    <section class="checkout-section">
                        <h2><i class="bi bi-person"></i> Contact Information</h2>

                        <div class="form-group">
                            <label for="fullName">Full Name</label>
                            <input type="text" id="fullName" name="fullName"
    autocomplete="name"
    value="${escapeAttribute(draft.fullName || "")}"
    required>
                            <small class="field-error" data-error="fullName"></small>
                        </div>

                        <div class="form-group">
                            <label for="email">Email Address</label>
                            <input type="email" id="email" name="email"
    autocomplete="email"
    value="${escapeAttribute(draft.email || "")}"
    required>
                            <small class="field-error" data-error="email"></small>
                        </div>

                        <div class="form-group">
                            <label for="phone">Phone Number</label>
                            <input type="tel" id="phone" name="phone"
    autocomplete="tel"
    value="${escapeAttribute(draft.phone || "")}"
    placeholder="+20 1XXXXXXXXX"
    required>
                            <small class="field-error" data-error="phone"></small>
                        </div>
                    </section>

                    <section class="checkout-section">
                        <h2><i class="bi bi-geo-alt"></i> Shipping Address</h2>

                        <div class="form-group">
                            <label for="address">Full Address</label>
                            <textarea id="address" name="address"
    autocomplete="street-address"
    rows="3" required>${escapeHTML(draft.address || "")}</textarea>
                            <small class="field-error" data-error="address"></small>
                        </div>

                        <div class="form-group">
                            <label for="city">City</label>
                            <input type="text" id="city" name="city"
    autocomplete="address-level2"
    value="${escapeAttribute(draft.city || "")}"
    required>
                            <small class="field-error" data-error="city"></small>
                        </div>

                        <div class="form-group">
                            <label for="governorate">Governorate</label>
                            <select id="governorate" name="governorate" required>
                                <option value="">Select Governorate</option>
                                ${SUPPORTED_GOVERNORATES
                                  .map(
                                    (city) => `
                                    <option value="${city}"
                                        ${draft.governorate === city ? "selected" : ""}>
                                        ${city}
                                    </option>
                                `,
                                  )
                                  .join("")}
                            </select>
                            <small class="field-error" data-error="governorate"></small>
                        </div>
                    </section>

                    <section class="checkout-section">
                        <h2><i class="bi bi-credit-card"></i> Payment Method</h2>

                        <label class="payment-option">
                            <input type="radio" name="paymentMethod"
                                value="Cash on Delivery"
                                ${!draft.paymentMethod || draft.paymentMethod === "Cash on Delivery" ? "checked" : ""}>
                            <span>
                                <strong>Cash on Delivery</strong>
                                <small>Pay when your order arrives.</small>
                            </span>
                        </label>

                        <label class="payment-option">
                            <input type="radio" name="paymentMethod"
                                value="Card (Demo)"
                                ${draft.paymentMethod === "Card (Demo)" ? "checked" : ""}>
                            <span>
                                <strong>Card (Demo)</strong>
                                <small>Demonstration only. No real payment will be processed.</small>
                            </span>
                        </label>

                        <small class="field-error" data-error="paymentMethod"></small>
                    </section>

                    <button type="submit" id="placeOrderButton"
                        class="btn btn-primary place-order-button">
                        Place Order
                        <i class="bi bi-arrow-right"></i>
                    </button>

                    <p id="checkoutMessage" role="alert"></p>

                </form>

                <aside class="checkout-summary">
                    <h2>Order Summary</h2>

<div class="coupon-section">
    <h3>Have a Coupon?</h3>

    <div class="coupon-input-group">
        <input
            type="text"
            id="couponInput"
            placeholder="Enter coupon code"
            autocomplete="off"
        >

        <button type="button" id="applyCouponButton">
            Apply
        </button>
    </div>

    <p id="couponMessage" role="status"></p>

    <div id="appliedCouponInfo" hidden>
        <span id="appliedCouponText"></span>
        <button type="button" id="removeCouponButton">
            Remove
        </button>
    </div>
</div>


                    <div id="checkoutItems"></div>

                    <div class="summary-row">
                        <span>Subtotal</span>
                        <strong id="checkoutSubtotal"></strong>
                    </div>

                    <div class="summary-row">
                        <span>Discount</span>
                        <strong id="checkoutDiscount"></strong>
                    </div>
                    <div class="summary-row" id="couponDiscountRow" hidden>
    <span>Coupon Discount</span>
    <strong id="checkoutCouponDiscount"></strong>
</div>

                    <div class="summary-row">
                        <span>Shipping</span>
                        <strong>Free</strong>
                    </div>

                    <div class="summary-divider"></div>

                    <div class="summary-row summary-total">
                        <span>Total</span>
                        <strong id="checkoutTotal"></strong>
                    </div>
                </aside>

            </div>

        </main>

        ${renderFooter()}
    `;

  initializeTheme();

  document
    .querySelector("#themeToggle")
    ?.addEventListener("click", toggleTheme);

  document
    .querySelector("#checkoutForm")
    .addEventListener("submit", handleSubmit);

  document.querySelector("#checkoutForm").addEventListener("input", saveDraft);

  document.querySelector("#checkoutForm").addEventListener("change", saveDraft);
  document
    .querySelector("#applyCouponButton")
    .addEventListener("click", applyCoupon);

  document
    .querySelector("#removeCouponButton")
    .addEventListener("click", removeCoupon);

  document.querySelector("#couponInput").addEventListener("input", () => {
    const message = document.querySelector("#couponMessage");
    message.textContent = "";
    message.className = "";
  });
}

function escapeHTML(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

function escapeAttribute(value) {
  return escapeHTML(value);
}

function getFormData() {
  const form = document.querySelector("#checkoutForm");

  const data = new FormData(form);

  return {
    fullName: data.get("fullName") || "",
    email: data.get("email") || "",
    phone: data.get("phone") || "",
    address: data.get("address") || "",
    city: data.get("city") || "",
    governorate: data.get("governorate") || "",
    paymentMethod: data.get("paymentMethod") || "",
    couponCode: appliedCoupon?.code || "",
  };
}

function saveDraft(event) {
  const data = getFormData();

  // Save current form data
  saveCheckoutDraft(data);

  // Validate all fields
  const validation = validateCheckoutData(data);
  const field = event.target;
  const fieldName = field.name;

  if (!fieldName) return;

  // Update the edited field's validation message
  const errorElement = document.querySelector(`[data-error="${fieldName}"]`);

  if (errorElement) {
    errorElement.textContent = validation.errors[fieldName] || "";
  }

  // Update invalid styling
  if (fieldName === "paymentMethod") {
    document.querySelectorAll(".payment-option").forEach((option) => {
      option.classList.toggle(
        "payment-invalid",
        Boolean(validation.errors.paymentMethod),
      );
    });
  } else {
    const hasError = Boolean(validation.errors[fieldName]);

    field.classList.toggle("is-invalid", hasError);

    if (hasError) {
      field.setAttribute("aria-invalid", "true");
    } else {
      field.removeAttribute("aria-invalid");
    }
  }

  // Clear the general message only when every field is valid
  const message = document.querySelector("#checkoutMessage");

  if (message && validation.isValid) {
    message.textContent = "";
    message.className = "";
  }
}

function displayErrors(errors = {}) {
  // Clear all previous errors
  document.querySelectorAll(".field-error").forEach((element) => {
    element.textContent = "";
  });

  document
    .querySelectorAll(
      "#checkoutForm input, #checkoutForm textarea, #checkoutForm select",
    )
    .forEach((field) => {
      field.classList.remove("is-invalid");
      field.removeAttribute("aria-invalid");
    });

  document.querySelectorAll(".payment-option").forEach((option) => {
    option.classList.remove("payment-invalid");
  });

  // Display new errors
  Object.entries(errors).forEach(([field, message]) => {
    const errorElement = document.querySelector(`[data-error="${field}"]`);

    if (errorElement) {
      errorElement.textContent = message;
    }

    if (field === "paymentMethod") {
      document
        .querySelectorAll('input[name="paymentMethod"]')
        .forEach((radio) => {
          radio.closest(".payment-option")?.classList.add("payment-invalid");
        });

      return;
    }

    const input = document.querySelector(`#${field}`);

    if (input) {
      input.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
    }
  });
}

function calculateSummary() {
  let subtotal = 0;
  let discount = 0;

  checkoutProducts.forEach(({ product, quantity }) => {
    const original = product.price * quantity;
    const discounted = original * (1 - (product.discountPercentage || 0) / 100);

    subtotal += original;
    discount += original - discounted;
  });

  const discountedSubtotal = subtotal - discount;

  const couponDiscount = appliedCoupon
    ? discountedSubtotal * (appliedCoupon.percentage / 100)
    : 0;

  return {
    subtotal,
    discount,
    couponDiscount,
    total: Math.max(0, discountedSubtotal - couponDiscount),
  };
}

function renderSummary() {
  const container = document.querySelector("#checkoutItems");
  container.replaceChildren();

  checkoutProducts.forEach(({ product, quantity }) => {
    const item = document.createElement("div");
    item.className = "checkout-product";

    const title = document.createElement("span");
    title.textContent = `${product.title} × ${quantity}`;

    const price = document.createElement("strong");

    price.textContent = formatPrice(
      product.price * (1 - (product.discountPercentage || 0) / 100) * quantity,
    );

    item.append(title, price);
    container.append(item);
  });

  const summary = calculateSummary();

  document.querySelector("#checkoutSubtotal").textContent = formatPrice(
    summary.subtotal,
  );

  document.querySelector("#checkoutDiscount").textContent =
    `-${formatPrice(summary.discount)}`;

  document.querySelector("#checkoutCouponDiscount").textContent =
    `-${formatPrice(summary.couponDiscount)}`;

  document.querySelector("#checkoutTotal").textContent = formatPrice(
    summary.total,
  );

  updateCouponUI();
}

function updateCouponUI() {
  const input = document.querySelector("#couponInput");
  const message = document.querySelector("#couponMessage");
  const info = document.querySelector("#appliedCouponInfo");
  const text = document.querySelector("#appliedCouponText");
  const row = document.querySelector("#couponDiscountRow");

  if (!input || !message || !info || !text || !row) return;

  if (appliedCoupon && document.activeElement !== input) {
    input.value = appliedCoupon.code;
  }

  if (appliedCoupon) {
    message.textContent = appliedCoupon.message;
    message.className = "coupon-success";

    info.hidden = false;
    text.textContent = `${appliedCoupon.code} — ${appliedCoupon.percentage}% off`;

    row.hidden = false;
  } else {
    message.textContent = "";
    message.className = "";

    info.hidden = true;
    row.hidden = true;
  }
}

function applyCoupon() {
  const input = document.querySelector("#couponInput");
  const message = document.querySelector("#couponMessage");

  const result = validateCoupon(input.value);

  if (!result.success) {
    message.textContent = result.message;
    message.className = "coupon-error";
    showToast(result.message, "error");
    return;
  }

  if (appliedCoupon && appliedCoupon.code === result.code) {
    message.textContent = "This coupon is already applied.";
    message.className = "coupon-success";
    showToast("This coupon is already applied.", "info");
    return;
  }

  appliedCoupon = result;

  saveCheckoutDraft(getFormData());

  renderSummary();

  message.textContent = result.message;
  message.className = "coupon-success";
  showToast(result.message, "success");
}

function removeCoupon() {
  appliedCoupon = null;

  saveCheckoutDraft(getFormData());

  renderSummary();

  const input = document.querySelector("#couponInput");

  if (input) input.value = "";
  showToast("Coupon removed.", "info");
}
async function loadCheckout() {
  const loading = document.querySelector("#checkoutLoading");
  const empty = document.querySelector("#checkoutEmpty");
  const content = document.querySelector("#checkoutContent");

  const cart = getCartItems();

  if (cart.length === 0) {
    loading.hidden = true;
    loading.replaceChildren();
    empty.hidden = false;
    return;
  }

  loading.hidden = false;
  loading.replaceChildren(createCheckoutSkeleton());
  content.hidden = true;

  try {
    const results = await Promise.allSettled(
      cart.map((item) => getProductById(item.productId)),
    );

    checkoutProducts = [];

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        checkoutProducts.push({
          product: result.value,
          quantity: cart[index].quantity,
        });
      }
    });

    if (results.some((result) => result.status === "rejected")) {
      throw new Error("Some products are temporarily unavailable.");
    }

    if (
      checkoutProducts.some(
        (item) => !item.product || item.product.stock < item.quantity,
      )
    ) {
      throw new Error("Some products are unavailable or exceed stock.");
    }

    renderSummary();
    updateCouponUI();

    loading.hidden = true;
    loading.replaceChildren();
    content.hidden = false;

    updateNavbarCounters();
  } catch (error) {
    console.error("Checkout Loading Error:", error);

    loading.hidden = true;
    loading.replaceChildren();

    const message = document.createElement("p");
    message.className = "checkout-load-error";
    message.textContent = error.message;

    content.hidden = true;
    empty.hidden = false;
    empty.querySelector("p").replaceWith(message);
  }
}

async function handleSubmit(event) {
  event.preventDefault();

  // Prevent duplicate submissions
  if (isSubmitting) return;

  const button = document.querySelector("#placeOrderButton");
  const message = document.querySelector("#checkoutMessage");

  displayErrors();

  const data = getFormData();

  isSubmitting = true;

  button.disabled = true;
  button.textContent = "Processing...";

  message.textContent = "";
  message.className = "";

  try {
    const result = await createOrder(data);

    if (!result.success) {
      displayErrors(result.errors || {});

      if (Object.keys(result.errors || {}).length > 0) {
        message.textContent = "Please review the highlighted fields.";
      } else {
        message.textContent = result.message;
      }

      message.className = "checkout-error";
      return;
    }

    window.location.href = `./order-confirmation.html?id=${encodeURIComponent(result.order.id)}`;
  } catch (error) {
    console.error("Checkout Submission Error:", error);

    message.textContent = "Something went wrong. Please try again.";

    message.className = "checkout-error";
  } finally {
    isSubmitting = false;

    button.disabled = false;
    button.innerHTML = 'Place Order <i class="bi bi-arrow-right"></i>';
  }
}

renderPage();
loadCheckout();
initializeBackToTop();