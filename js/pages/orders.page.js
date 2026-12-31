
import { renderNavbar, updateNavbarCounters } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";
import { getOrders } from "../modules/checkout/checkout.service.js";
import {
    initializeTheme,
    toggleTheme,
} from "../modules/theme/theme.service.js";
import { initializeBackToTop } from "../components/back-to-top.js";
import {
    formatCurrency,
    formatDate,
    getOrderStatusMeta,
} from "../utils/currency.js";

const app = document.querySelector("#app");

let allOrders = [];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
    })[character]);
}

function renderOrderCard(order) {
    const items = Array.isArray(order.items) ? order.items : [];

    const totalQuantity = items.reduce(
        (total, item) => total + (Number(item.quantity) || 0),
        0
    );

    const statusMeta = getOrderStatusMeta(order.status);
    const status = escapeHTML(statusMeta.label);

    return `
        <article class="order-card">
            <div class="order-card-header">
                <div>
                    <span class="order-label">Order Number</span>
                    <h2>${escapeHTML(order.id)}</h2>
                </div>

                <span class="order-status ${statusMeta.className}">
                    ${status}
                </span>
            </div>

            <div class="order-card-info">
                <div>
                    <i class="bi bi-calendar3"></i>
                    <span>${escapeHTML(formatDate(order.createdAt))}</span>
                </div>

                <div>
                    <i class="bi bi-box-seam"></i>
                    <span>${totalQuantity} item(s)</span>
                </div>

                <div>
                    <i class="bi bi-credit-card"></i>
                    <span>${escapeHTML(order.paymentMethod || "Not specified")}</span>
                </div>
            </div>

            <div class="order-card-footer">
                <div>
                    <span class="order-label">Order Total</span>
                    <strong>${formatCurrency(order.summary?.total)}</strong>
                </div>

                <a
                    href="./order-details.html?id=${encodeURIComponent(order.id)}"
                    class="btn btn-primary order-details-button"
                >
                    View Details
                    <i class="bi bi-arrow-right"></i>
                </a>
            </div>
        </article>
    `;
}

function renderEmptyState() {
    return `
        <section class="orders-empty-state">
            <div class="empty-icon">
                <i class="bi bi-receipt"></i>
            </div>

            <h2>No Orders Yet</h2>

            <p>
                You haven't placed any orders yet.
                Start shopping to see your orders here.
            </p>

            <a href="./products.html" class="btn btn-primary">
                Start Shopping
                <i class="bi bi-arrow-right"></i>
            </a>
        </section>
    `;
}

function renderNoResults() {
    return `
        <section class="orders-empty-state orders-no-results">
            <div class="empty-icon">
                <i class="bi bi-search"></i>
            </div>

            <h2>No Matching Orders</h2>

            <p>
                No orders match your current search or filters.
                Try changing your search or filter settings.
            </p>

            <button type="button" class="btn btn-primary" id="resetOrderFilters">
                Reset Filters
            </button>
        </section>
    `;
}

function getFilteredOrders() {
    const searchValue = document
        .querySelector("#orderSearch")
        .value.trim()
        .toLowerCase();

    const selectedStatus = document.querySelector("#orderStatusFilter").value;
    const selectedSort = document.querySelector("#orderSort").value;

    let filteredOrders = [...allOrders];

    if (searchValue) {
        filteredOrders = filteredOrders.filter((order) =>
            String(order.id || "").toLowerCase().includes(searchValue)
        );
    }

    if (selectedStatus !== "all") {
        filteredOrders = filteredOrders.filter(
            (order) =>
                String(order.status || "").toLowerCase() === selectedStatus
        );
    }

    filteredOrders.sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime() || 0;
        const dateB = new Date(b.createdAt).getTime() || 0;
        const totalA = Number(a.summary?.total) || 0;
        const totalB = Number(b.summary?.total) || 0;

        switch (selectedSort) {
            case "oldest":
                return dateA - dateB;

            case "highest":
                return totalB - totalA;

            case "lowest":
                return totalA - totalB;

            case "newest":
            default:
                return dateB - dateA;
        }
    });

    return filteredOrders;
}

function updateOrdersList() {
    const filteredOrders = getFilteredOrders();
    const ordersList = document.querySelector("#ordersList");
    const resultsCount = document.querySelector("#ordersResultsCount");

    resultsCount.textContent =
        `Showing ${filteredOrders.length} of ${allOrders.length} order(s)`;

    if (allOrders.length === 0) {
        ordersList.innerHTML = renderEmptyState();
        return;
    }

    ordersList.innerHTML = filteredOrders.length
        ? filteredOrders.map(renderOrderCard).join("")
        : renderNoResults();

    document.querySelector("#resetOrderFilters")?.addEventListener(
        "click",
        resetOrderFilters
    );
}

function resetOrderFilters() {
    document.querySelector("#orderSearch").value = "";
    document.querySelector("#orderStatusFilter").value = "all";
    document.querySelector("#orderSort").value = "newest";

    updateOrdersList();
}

function renderOrders() {
    allOrders = getOrders();

    app.innerHTML = `
        ${renderNavbar()}

        <main class="container-custom orders-page">

            <header class="orders-header">
                <div>
                    <span class="section-subtitle">YOUR ACCOUNT</span>
                    <h1>My Orders</h1>
                    <p>Track and review your previous purchases.</p>
                </div>

                <div class="orders-count">
                    <i class="bi bi-box-seam"></i>
                    <span>${allOrders.length} Order(s)</span>
                </div>
            </header>

            <section class="orders-toolbar">
                <div class="orders-search">
                    <i class="bi bi-search"></i>
                    <input
                        type="search"
                        id="orderSearch"
                        placeholder="Search by order number..."
                        aria-label="Search orders by order number"
                    >
                </div>

                <div class="orders-filter-group">
                    <select id="orderStatusFilter" aria-label="Filter by status">
                        <option value="all">All Orders</option>
                        <option value="pending">Pending</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                    </select>

                    <select id="orderSort" aria-label="Sort orders">
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="highest">Highest Amount</option>
                        <option value="lowest">Lowest Amount</option>
                    </select>
                </div>
            </section>

            <div class="orders-results-count" id="ordersResultsCount"></div>

            <section class="orders-list" id="ordersList"></section>

        </main>

        ${renderFooter()}
    `;

    document.querySelector("#themeToggle")
        ?.addEventListener("click", toggleTheme);

    document.querySelector("#orderSearch")
        .addEventListener("input", updateOrdersList);

    document.querySelector("#orderStatusFilter")
        .addEventListener("change", updateOrdersList);

    document.querySelector("#orderSort")
        .addEventListener("change", updateOrdersList);

    updateNavbarCounters();
    updateOrdersList();
}

function initializePage() {
    initializeTheme();
    renderOrders();
}

initializePage();
initializeBackToTop();
