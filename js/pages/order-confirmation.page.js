
import { renderNavbar, updateNavbarCounters } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";
import { getOrderById } from "../modules/checkout/checkout.service.js";
import { initializeTheme, toggleTheme } from "../modules/theme/theme.service.js";
import { initializeBackToTop } from "../components/back-to-top.js";
import {
    formatCurrency,
    formatFullDate,
    getOrderStatusMeta,
} from "../utils/currency.js";

const container = document.querySelector("#orderConfirmation");

const params = new URLSearchParams(window.location.search);
const orderId = params.get("id");

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function renderNavbarAndFooter() {
    document.querySelector("#navbar").innerHTML = renderNavbar();
    document.querySelector("#footer").innerHTML = renderFooter();

    updateNavbarCounters();

    document.querySelector("#themeToggle")?.addEventListener("click", toggleTheme);
}

function renderNotFound() {
    container.innerHTML = `
        <section class="order-not-found text-center">
            <i class="bi bi-exclamation-circle"></i>
            <h1>Order Not Found</h1>
            <p>We couldn't find this order.</p>
            <a href="../index.html" class="btn btn-primary">
                Back to Home
            </a>
        </section>
    `;
}

function renderOrder(order) {
    const statusMeta = getOrderStatusMeta(order.status);
    const itemsHTML = order.items.map(item => `
        <div class="confirmation-item">
            <div class="confirmation-item-image">
                <img
                    src="${escapeHTML(item.thumbnail)}"
                    alt="${escapeHTML(item.title)}"
                    loading="lazy"
                    decoding="async"
                >
            </div>

            <div class="confirmation-item-info">
                <h3>${escapeHTML(item.title)}</h3>
                <p>Quantity: ${item.quantity}</p>
                <p>${formatCurrency(item.unitPrice)} each</p>
            </div>

            <strong>${formatCurrency(item.total)}</strong>
        </div>
    `).join("");

    container.innerHTML = `
        <section class="order-confirmation-card">
            <div class="confirmation-success">
                <i class="bi bi-check-circle-fill"></i>
                <h1>Thank You for Your Order!</h1>
                <p>Your order has been placed successfully.</p>
            </div>

            <div class="order-reference">
                <span>Order Number</span>
                <strong>${escapeHTML(order.id)}</strong>
                <span>
                    ${escapeHTML(formatFullDate(order.createdAt))}
                </span>
            </div>

            <div class="confirmation-section">
                <h2>Order Details</h2>
                ${itemsHTML}
            </div>

            <div class="confirmation-section">
                <h2>Shipping Information</h2>
                <p><strong>Name:</strong> ${escapeHTML(order.customer.fullName)}</p>
                <p><strong>Email:</strong> ${escapeHTML(order.customer.email)}</p>
                <p><strong>Phone:</strong> ${escapeHTML(order.customer.phone)}</p>
                <p><strong>Address:</strong> ${escapeHTML(order.customer.address)}</p>
                <p><strong>City:</strong> ${escapeHTML(order.customer.city)}</p>
                <p><strong>Governorate:</strong> ${escapeHTML(order.customer.governorate)}</p>
                <p><strong>Payment:</strong> ${escapeHTML(order.paymentMethod)}</p>
                <p><strong>Status:</strong> ${escapeHTML(statusMeta.label)}</p>
            </div>

            <div class="confirmation-total">
                <div>
                    <span>Subtotal</span>
                    <strong>${formatCurrency(order.summary.subtotal)}</strong>
                </div>
                <div>
                    <span>Discount</span>
                    <strong>-${formatCurrency(order.summary.discount)}</strong>
                </div>
                ${Number(order.summary.couponDiscount) > 0 ? `
                <div>
                    <span>Coupon Discount${order.coupon ? ` (${escapeHTML(order.coupon.code)} - ${Number(order.coupon.percentage) || 0}%)` : ""}</span>
                    <strong>-${formatCurrency(order.summary.couponDiscount)}</strong>
                </div>
                ` : ""}
                <div>
                    <span>Shipping</span>
                    <strong>${formatCurrency(order.summary.shipping)}</strong>
                </div>
                <div class="grand-total">
                    <span>Total</span>
                    <strong>${formatCurrency(order.summary.total)}</strong>
                </div>
            </div>

            <div class="confirmation-actions">
                <a href="./products.html" class="btn btn-primary">
                    Continue Shopping
                </a>
                <a href="../index.html" class="btn btn-outline-secondary">
                    Back to Home
                </a>
            </div>
        </section>
    `;
}

function initializePage() {
    initializeTheme();
    renderNavbarAndFooter();

    const order = orderId ? getOrderById(orderId) : null;

    if (!order) {
        renderNotFound();
        return;
    }

    renderOrder(order);
}

initializePage();
initializeBackToTop();
