import { renderNavbar, updateNavbarCounters } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";

import {
  initializeTheme,
  toggleTheme,
} from "../modules/theme/theme.service.js";
import {
  getOrderById,
  cancelOrder,
} from "../modules/checkout/checkout.service.js";
import { showToast } from "../components/toast.js";
import { initializeBackToTop } from "../components/back-to-top.js";
import {
  formatCurrency,
  formatDate,
  getOrderStatusMeta,
} from "../utils/currency.js";

const app = document.querySelector("#app");

const params = new URLSearchParams(window.location.search);
const orderId = params.get("id");

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[char],
  );
}

function renderNotFound() {
  app.innerHTML = `
        ${renderNavbar()}

        <main class="container-custom order-details-page">
            <section class="order-details-empty">
                <i class="bi bi-exclamation-circle"></i>
                <h1>Order Not Found</h1>
                <p>This order does not exist or is no longer available.</p>

                <a href="./orders.html" class="btn btn-primary">
                    Back to My Orders
                </a>
            </section>
        </main>

        ${renderFooter()}
    `;

  initializePageControls();
}

function renderItems(items) {
  return items
    .map(
      (item) => `
        <article class="order-detail-item">
            <img
                src="${escapeHTML(item.thumbnail)}"
                alt="${escapeHTML(item.title)}"
                loading="lazy"
                decoding="async"
            >

            <div class="order-detail-item-info">
                <h3>${escapeHTML(item.title)}</h3>
                <p>Quantity: ${Number(item.quantity) || 0}</p>
                <p>Unit Price: ${formatCurrency(item.unitPrice)}</p>
            </div>

            <strong>
                ${formatCurrency(item.total)}
            </strong>
        </article>
    `,
    )
    .join("");
}

function renderOrder(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  const summary = order.summary || {};
  const customer = order.customer || {};
  const statusMeta = getOrderStatusMeta(order.status);

  app.innerHTML = `
        ${renderNavbar()}

        <main class="container-custom order-details-page">

            <header class="order-details-header">
                <div>
                    <span class="section-subtitle">PURCHASE DETAILS</span>
                    <h1>Order Details</h1>
                    <p>Review your order information and items.</p>
                </div>

                <a href="./orders.html" class="btn btn-outline-secondary">
                    <i class="bi bi-arrow-left"></i>
                    Back to My Orders
                </a>
            </header>

            <section class="order-detail-main-card">

                <div class="order-detail-top">
                    <div>
                        <span class="detail-label">Order Number</span>
                        <h2>${escapeHTML(order.id)}</h2>
                    </div>

                    <span class="order-status ${statusMeta.className}">
                        ${escapeHTML(statusMeta.label)}
                    </span>
                </div>

                <div class="order-detail-meta">
                    <div>
                        <i class="bi bi-calendar3"></i>
                        <span>${escapeHTML(formatDate(order.createdAt))}</span>
                    </div>

                    <div>
                        <i class="bi bi-credit-card"></i>
                        <span>${escapeHTML(order.paymentMethod || "Not specified")}</span>
                    </div>
                </div>
                ${
                  order.status === "Pending"
                    ? `
    <div class="cancel-order-wrapper">
        <button
            type="button"
            id="cancelOrderButton"
            class="btn btn-danger"
        >
            <i class="bi bi-x-circle"></i>
            Cancel Order
        </button>
    </div>
`
                    : ""
                }

            </section>

            <div class="order-details-grid">

                <section class="order-detail-section">
                    <h2><i class="bi bi-box-seam"></i> Ordered Products</h2>

                    <div class="order-detail-items">
                        ${renderItems(items)}
                    </div>
                </section>

                <aside class="order-detail-sidebar">

                    <section class="order-detail-section">
                        <h2><i class="bi bi-person"></i> Customer Information</h2>

                        <p><strong>Name:</strong> ${escapeHTML(customer.fullName)}</p>
                        <p><strong>Email:</strong> ${escapeHTML(customer.email)}</p>
                        <p><strong>Phone:</strong> ${escapeHTML(customer.phone)}</p>
                    </section>

                    <section class="order-detail-section">
                        <h2><i class="bi bi-geo-alt"></i> Shipping Address</h2>

                        <p>${escapeHTML(customer.address)}</p>
                        <p>${escapeHTML(customer.city)}</p>
                        <p>${escapeHTML(customer.governorate)}</p>
                    </section>

                    <section class="order-detail-section">
                        <h2><i class="bi bi-receipt"></i> Order Summary</h2>

                        <div class="detail-summary-row">
                            <span>Subtotal</span>
                            <strong>${formatCurrency(summary.subtotal)}</strong>
                        </div>

                        <div class="detail-summary-row">
                            <span>Discount</span>
                            <strong>-${formatCurrency(summary.discount)}</strong>
                        </div>

                        ${Number(summary.couponDiscount) > 0 ? `
                        <div class="detail-summary-row">
                            <span>Coupon Discount${order.coupon ? ` (${escapeHTML(order.coupon.code)} - ${Number(order.coupon.percentage) || 0}%)` : ""}</span>
                            <strong>-${formatCurrency(summary.couponDiscount)}</strong>
                        </div>
                        ` : ""}

                        <div class="detail-summary-row">
                            <span>Shipping</span>
                            <strong>${formatCurrency(summary.shipping)}</strong>
                        </div>

                        <div class="detail-summary-total">
                            <span>Total</span>
                            <strong>${formatCurrency(summary.total)}</strong>
                        </div>
                    </section>

                </aside>

            </div>

        </main>

        ${renderFooter()}
    `;

  initializePageControls();
}

function initializePageControls() {
  document
    .querySelector("#themeToggle")
    ?.addEventListener("click", toggleTheme);

  updateNavbarCounters();
  const cancelButton = document.querySelector("#cancelOrderButton");

cancelButton?.addEventListener("click", () => {
    const confirmed = window.confirm(
        "Are you sure you want to cancel this order?"
    );

    if (!confirmed) return;

    const result = cancelOrder(orderId);

    if (!result.success) {
        showToast(result.message, "error");
        return;
    }

    showToast(result.message, "success");

    const updatedOrder = getOrderById(orderId);

    if (updatedOrder) {
        renderOrder(updatedOrder);
    }
});
}

function initializePage() {
  initializeTheme();

  const order = orderId ? getOrderById(orderId) : null;

  if (!order) {
    renderNotFound();
    return;
  }

  renderOrder(order);
}

initializePage();
initializeBackToTop();
