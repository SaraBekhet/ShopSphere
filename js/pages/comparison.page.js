
import { renderNavbar } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";

import { getProductById } from "../services/product.service.js";

import {
    getComparisonItems,
    removeFromComparison,
    clearComparison,
    COMPARISON_LIMIT
} from "../modules/comparison/comparison.service.js";

import {
    initializeTheme,
    toggleTheme
} from "../modules/theme/theme.service.js";
import { formatCurrency, getDiscountedPrice } from "../utils/currency.js";
import { showToast } from "../components/toast.js";
import { createComparisonSkeleton } from "../components/skeleton.js";
import { initializeBackToTop } from "../components/back-to-top.js";

const app = document.querySelector("#app");

let comparisonProducts = [];
let showDifferencesOnly = false;

function renderPage() {
    app.innerHTML = `
        ${renderNavbar()}

        <main class="container-custom comparison-page">

            <header class="comparison-header">
                <span class="section-subtitle">
                    MAKE THE RIGHT CHOICE
                </span>

                <h1>Compare Products</h1>

                <p>
                    Compare product specifications and find
                    the best option for you.
                </p>
            </header>

            <div class="comparison-toolbar">
                <p id="comparisonCount">0 products selected</p>

                <label class="comparison-differences-toggle">
                    <input
                        id="showDifferencesOnly"
                        type="checkbox"
                        disabled
                    >
                    <span>Show Differences Only</span>
                </label>

                <button
                    id="clearComparison"
                    class="btn btn-outline-danger"
                    type="button"
                >
                    <i class="bi bi-trash"></i>
                    Clear All
                </button>
            </div>

            <div id="comparisonLoading"
                 class="products-loading"
                 role="status"
                 hidden>
                <div class="spinner-border text-primary"></div>
                <p>Loading comparison...</p>
            </div>

            <p class="comparison-scroll-hint" id="comparisonScrollHint">
                <i class="bi bi-arrow-left-right" aria-hidden="true"></i>
                <span>Swipe or scroll horizontally to view all products</span>
            </p>

            <div id="comparisonError"
                 class="products-error"
                 role="alert"
                 hidden>
                Some products could not be loaded.
            </div>

            <div id="comparisonEmpty" class="empty-state" hidden>
                <i class="bi bi-arrow-left-right"></i>

                <h3>No Products to Compare</h3>

                <p>
                    Add products to comparison to see their differences.
                </p>

                <a href="./products.html" class="btn btn-primary">
                    Browse Products
                </a>
            </div>

            <div id="comparisonTableWrapper"
                 class="comparison-table-wrapper"
                 hidden
                 tabindex="0"
                 role="region"
                 aria-label="Scrollable comparison table">

                <table class="comparison-table">

                    <tbody id="comparisonTableBody"></tbody>

                </table>

            </div>

        </main>

        ${renderFooter()}
    `;

    initializeTheme();

    document.querySelector("#themeToggle")
        .addEventListener("click", toggleTheme);

    document.querySelector("#clearComparison")
        .addEventListener("click", handleClearComparison);

    document.querySelector("#showDifferencesOnly")
        .addEventListener("change", (event) => {
            showDifferencesOnly = event.target.checked;
            renderComparisonTable();
        });
}

function createCell(content, className = "") {
    const cell = document.createElement("td");

    if (className) {
        cell.className = className;
    }

    if (content instanceof Node) {
        cell.append(content);
    } else {
        cell.textContent = content ?? "N/A";
    }

    return cell;
}

function createRow(label, values, hasDifferences) {
    const row = document.createElement("tr");

    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = label;

    row.append(heading);

    values.forEach((value) => {
        const cell = createCell(value);

        if (hasDifferences) {
            cell.classList.add("comparison-difference-cell");
        }

        row.append(cell);
    });

    return row;
}

function normalizeComparisonValue(value) {
    if (value === null || value === undefined) {
        return "N/A";
    }

    if (typeof value === "string") {
        return value.trim() || "N/A";
    }

    return String(value);
}

function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
}

function createProductHeader(product) {
    const container = document.createElement("div");
    container.className = "comparison-product";

    const image = document.createElement("img");
    image.src = product.thumbnail;
    image.alt = product.title;
    image.loading = "lazy";

    const title = document.createElement("h3");
    title.textContent = product.title;

    const detailsLink = document.createElement("a");
    detailsLink.href = `./product-details.html?id=${product.id}`;
    detailsLink.textContent = "View Details";
    detailsLink.className = "comparison-details-link";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "comparison-remove";
    removeButton.textContent = "Remove";

    removeButton.addEventListener("click", () => {
        removeFromComparison(product.id);
        showToast("Product removed from comparison.", "success");
        loadComparison();
    });

    container.append(
        image,
        title,
        detailsLink,
        removeButton
    );

    return container;
}

function renderComparisonTable() {
    const body = document.querySelector("#comparisonTableBody");

    body.replaceChildren();

    const headerRow = document.createElement("tr");

    const firstHeading = document.createElement("th");
    firstHeading.scope = "col";
    firstHeading.textContent = "Specifications";

    headerRow.append(firstHeading);

    comparisonProducts.forEach(product => {
        const productHeading = document.createElement("th");
        productHeading.scope = "col";
        productHeading.append(createProductHeader(product));
        headerRow.append(productHeading);
    });

    body.append(headerRow);

    const specifications = [
        {
            label: "Category",
            getValue: (product) => product.category,
        },
        {
            label: "Brand",
            getValue: (product) => product.brand,
        },
        {
            label: "Description",
            getValue: (product) => product.description,
        },
        {
            label: "Price",
            getValue: (product) =>
                isFiniteNumber(product.price) && product.price >= 0
                    ? formatCurrency(getDiscountedPrice(product))
                    : null,
        },
        {
            label: "Discount",
            getValue: (product) =>
                isFiniteNumber(product.discountPercentage)
                    ? `${product.discountPercentage}%`
                    : null,
        },
        {
            label: "Rating",
            getValue: (product) =>
                isFiniteNumber(product.rating)
                    ? `★ ${product.rating} / 5`
                    : null,
        },
        {
            label: "Stock",
            getValue: (product) =>
                isFiniteNumber(product.stock) ? product.stock : null,
        },
        {
            label: "Availability",
            getValue: (product) => product.availabilityStatus,
        },
        {
            label: "SKU",
            getValue: (product) => product.sku,
        },
        {
            label: "Weight",
            getValue: (product) =>
                isFiniteNumber(product.weight)
                    ? `${product.weight} kg`
                    : null,
        },
        {
            label: "Dimensions",
            getValue: (product) => {
                const dimensions = product.dimensions;

                if (
                    !dimensions ||
                    !isFiniteNumber(dimensions.width) ||
                    !isFiniteNumber(dimensions.height) ||
                    !isFiniteNumber(dimensions.depth)
                ) {
                    return null;
                }

                return `${dimensions.width} × ${dimensions.height} × ${dimensions.depth} cm`;
            },
        },
        {
            label: "Warranty",
            getValue: (product) => product.warrantyInformation,
        },
        {
            label: "Shipping",
            getValue: (product) => product.shippingInformation,
        },
        {
            label: "Return Policy",
            getValue: (product) => product.returnPolicy,
        },
    ];

    let visibleSpecificationCount = 0;

    specifications.forEach((specification) => {
        const values = comparisonProducts.map((product) =>
            normalizeComparisonValue(specification.getValue(product)),
        );
        const hasDifferences = values.some((value) => value !== values[0]);

        if (showDifferencesOnly && !hasDifferences) {
            return;
        }

        visibleSpecificationCount += 1;
        body.append(
            createRow(specification.label, values, hasDifferences),
        );
    });

    if (showDifferencesOnly && visibleSpecificationCount === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = comparisonProducts.length + 1;
        cell.className = "comparison-no-differences";
        cell.textContent = "No differences found across these products.";
        row.append(cell);
        body.append(row);
    }
}

async function loadComparison() {
    const loading = document.querySelector("#comparisonLoading");
    const empty = document.querySelector("#comparisonEmpty");
    const error = document.querySelector("#comparisonError");
    const wrapper = document.querySelector("#comparisonTableWrapper");

    const ids = getComparisonItems();

    loading.hidden = false;
    loading.replaceChildren(createComparisonSkeleton(ids.length || 3));
    empty.hidden = true;
    error.hidden = true;
    wrapper.hidden = true;

    document.querySelector("#comparisonCount").textContent =
        `${ids.length} of ${COMPARISON_LIMIT} products selected`;

    document.querySelector("#clearComparison").disabled =
        ids.length === 0;
    comparisonProducts = [];

    if (ids.length === 0) {
        showDifferencesOnly = false;
        const differencesToggle =
            document.querySelector("#showDifferencesOnly");
        differencesToggle.checked = false;
        differencesToggle.disabled = true;
        loading.hidden = true;
        loading.replaceChildren();
        empty.hidden = false;
        return;
    }

    const results = await Promise.allSettled(
        ids.map(id => getProductById(id))
    );

    comparisonProducts = results
        .filter(result => result.status === "fulfilled")
        .map(result => result.value);

    const differencesToggle =
        document.querySelector("#showDifferencesOnly");
    if (comparisonProducts.length < 2) {
        showDifferencesOnly = false;
    }
    differencesToggle.disabled = comparisonProducts.length < 2;
    differencesToggle.checked = showDifferencesOnly;

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            error.hidden = false;
        }
    });

    document.querySelector("#comparisonCount").textContent =
        `${ids.length} of ${COMPARISON_LIMIT} products selected`;

    loading.hidden = true;
    loading.replaceChildren();

    if (comparisonProducts.length === 0) {
        empty.hidden = false;
        return;
    }

    renderComparisonTable();
    wrapper.hidden = false;
}

function handleClearComparison() {
    if (!confirm("Are you sure you want to clear all compared products?")) {
        return;
    }

    clearComparison();
    showToast("Comparison cleared.", "success");
    loadComparison();
}

renderPage();
loadComparison();
initializeBackToTop();
