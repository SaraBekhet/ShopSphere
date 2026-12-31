
import { renderNavbar, updateNavbarCounters } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";
import { createProductCard } from "../components/product-card.js";

import { getProductById } from "../services/product.service.js";

import {
    getWishlistItems,
    clearWishlist,
    removeFromWishlist
} from "../modules/wishlist/wishlist.service.js";
import { addToCart } from "../modules/cart/cart.service.js";

import {
    initializeTheme,
    toggleTheme
} from "../modules/theme/theme.service.js";
import { showToast } from "../components/toast.js";
import {
    createProductGridSkeleton
} from "../components/skeleton.js";
import { initializeBackToTop } from "../components/back-to-top.js";

const app = document.querySelector("#app");

function renderPage() {
    app.innerHTML = `
        ${renderNavbar()}

        <main class="container-custom wishlist-page">

            <header class="wishlist-header">
                <span class="section-subtitle">YOUR FAVORITES</span>
                <h1>My Wishlist</h1>
                <p>Your favorite products in one place.</p>
            </header>

            <div class="wishlist-toolbar">
                <p id="wishlistCount"></p>

                <button
                    id="clearWishlist"
                    class="btn btn-outline-danger"
                    type="button"
                >
                    <i class="bi bi-trash"></i>
                    Clear Wishlist
                </button>
            </div>

            <div id="wishlistLoading" class="products-loading" hidden>
                <div class="spinner-border text-primary"></div>
                <p>Loading wishlist...</p>
            </div>

            <div id="wishlistGrid" class="product-grid"></div>

            <div id="wishlistEmpty" class="empty-state" hidden>
                <i class="bi bi-heart"></i>
                <h3>Your Wishlist is Empty</h3>
                <p>Save products you love and find them here.</p>

                <a href="./products.html" class="btn btn-primary">
                    Explore Products
                </a>
            </div>

            <div id="wishlistError" class="products-error" hidden>
                Some products could not be loaded.
            </div>

        </main>

        ${renderFooter()}
    `;

    initializeTheme();

    document.querySelector("#themeToggle")
        .addEventListener("click", toggleTheme);

    document.querySelector("#clearWishlist")
        .addEventListener("click", handleClearWishlist);
}

async function loadWishlist() {
    const loading = document.querySelector("#wishlistLoading");
    const grid = document.querySelector("#wishlistGrid");
    const empty = document.querySelector("#wishlistEmpty");
    const error = document.querySelector("#wishlistError");
    const count = document.querySelector("#wishlistCount");

    const ids = getWishlistItems();

    loading.hidden = false;
    loading.replaceChildren(createProductGridSkeleton(ids.length || 4));
    updateNavbarCounters();
    grid.replaceChildren();
    empty.hidden = true;
    error.hidden = true;

    count.textContent = `${ids.length} saved products`;

    document.querySelector("#clearWishlist").disabled =
        ids.length === 0;

    if (ids.length === 0) {
        loading.hidden = true;
        loading.replaceChildren();
        empty.hidden = false;
        return;
    }

    try {
        const results = await Promise.allSettled(
            ids.map(id => getProductById(id))
        );

        const products = results
            .filter(result => result.status === "fulfilled")
            .map(result => result.value);

        results.forEach((result, index) => {
            if (result.status === "rejected") {
                error.hidden = false;
            }
        });

        products.forEach(product => {
            grid.append(createProductCard(product, {
                wishlist: {
                    onRemove: handleRemoveWishlistProduct,
                    onMoveToCart: handleMoveWishlistProductToCart
                }
            }));
        });

        count.textContent = `${ids.length} saved products`;

        if (ids.length === 0) {
            empty.hidden = false;
        }

        document.querySelector("#clearWishlist").disabled =
            ids.length === 0;

    } catch (err) {
        console.error("Wishlist Error:", err);
        error.hidden = false;

    } finally {
        loading.hidden = true;
        loading.replaceChildren();
    }
}

function handleClearWishlist() {
    const confirmed = confirm(
        "Are you sure you want to clear your wishlist?"
    );

    if (!confirmed) return;

    clearWishlist();
    showToast("Wishlist cleared.", "success");
    loadWishlist();
}

function handleRemoveWishlistProduct(productId) {
    const result = removeFromWishlist(productId);

    if (result.success) {
        showToast("Product removed from wishlist.", "success");
        updateNavbarCounters();
        loadWishlist();
    } else {
        showToast(result.message || "Unable to remove product.", "error");
    }
}

function handleMoveWishlistProductToCart(product) {
    if (!product || Number(product.stock) <= 0) {
        showToast("This product is unavailable or out of stock.", "error");
        return;
    }

    const result = addToCart(product, 1);

    if (!result.success) {
        showToast(result.message, "error");
        return;
    }

    removeFromWishlist(product.id);
    showToast("Product moved to cart.", "success");
    updateNavbarCounters();
    loadWishlist();
}

renderPage();
loadWishlist();
initializeBackToTop();
