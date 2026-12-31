
import { renderNavbar, updateNavbarCounters } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";
import { createProductCard } from "../components/product-card.js";

import {
    getProductById,
    getRelatedProducts,
    trackRecentlyViewedProduct
} from "../services/product.service.js";

import {
    addToCart as addProductToCart
} from "../modules/cart/cart.service.js";

import {
    initializeTheme,
    toggleTheme
} from "../modules/theme/theme.service.js";
import { formatCurrency, getDiscountedPrice } from "../utils/currency.js";
import { addToComparison as saveToComparison } from "../modules/comparison/comparison.service.js";
import {
    addToWishlist as saveToWishlist
} from "../modules/wishlist/wishlist.service.js";
import { showToast } from "../components/toast.js";
import { createProductDetailsSkeleton } from "../components/skeleton.js";
import { initializeBackToTop } from "../components/back-to-top.js";

const app = document.querySelector("#app");

let currentProduct = null;
let selectedImage = "";
let quantity = 1;

const params = new URLSearchParams(window.location.search);
const productId = Number(params.get("id"));

function renderPage() {
    app.innerHTML = `
        ${renderNavbar()}

        <main class="container-custom details-page">

            <div class="breadcrumb">
                <a href="../index.html">Home</a>
                <i class="bi bi-chevron-right"></i>
                <a href="./products.html">Products</a>
                <i class="bi bi-chevron-right"></i>
                <span>Product Details</span>
            </div>

            <div id="detailsLoading" class="products-loading">
                <div class="spinner-border text-primary"></div>
                <p>Loading product details...</p>
            </div>

            <div id="detailsError" class="details-error" hidden>
                <i class="bi bi-exclamation-circle"></i>
                <h2>Product Not Found</h2>
                <p>We couldn't find the requested product.</p>
                <a href="./products.html" class="btn btn-primary">
                    Browse Products
                </a>
            </div>

            <section id="productDetails" hidden>

                <div class="product-details-layout">

                    <div class="product-gallery">

                        <div class="main-product-image">
                            <img id="mainProductImage" alt="" decoding="async">
                        </div>

                        <div id="productThumbnails"
                             class="product-thumbnails">
                        </div>

                    </div>

                    <div class="product-information">

                        <span id="productCategory"
                              class="product-category"></span>

                        <h1 id="productTitle"></h1>

                        <div class="details-rating">
                            <span id="productRating"></span>
                            <span id="productReviews"></span>
                        </div>

                        <p id="productDescription"></p>

                        <div class="details-price">
                            <span id="productPrice"></span>
                            <span id="productDiscount"></span>
                        </div>

                        <div class="product-availability">
                            <i class="bi bi-check-circle-fill"></i>
                            <span id="productStock"></span>
                        </div>

                        <div class="quantity-selector">

                            <span>Quantity:</span>

                            <div class="quantity-controls">
                                <button id="decreaseQuantity"
                                        type="button"
                                        aria-label="Decrease quantity">
                                    <i class="bi bi-dash"></i>
                                </button>

                                <span id="quantityValue">1</span>

                                <button id="increaseQuantity"
                                        type="button"
                                        aria-label="Increase quantity">
                                    <i class="bi bi-plus"></i>
                                </button>
                            </div>

                        </div>

                        <div class="product-actions">

                            <button id="addToCart"
                                    class="btn btn-primary"
                                    type="button">
                                <i class="bi bi-cart-plus"></i>
                                Add to Cart
                            </button>

                            <button id="addToWishlist"
                                    class="btn btn-outline-secondary"
                                    type="button">
                                <i class="bi bi-heart"></i>
                                Add to Wishlist
                            </button>

                            <button id="addToComparison"
                                    class="btn btn-outline-secondary"
                                    type="button">
                                <i class="bi bi-arrow-left-right"></i>
                                Compare
                            </button>

                        </div>

                    </div>

                </div>

                <section class="product-description-section">
                    <h2>Product Description</h2>
                    <p id="fullDescription"></p>

                    <h3>Specifications</h3>

                    <div id="productSpecifications"
                         class="specifications-grid">
                    </div>
                </section>

                <section class="related-products-section">
                    <h2>Related Products</h2>

                    <div id="relatedProducts"
                         class="product-grid">
                    </div>
                </section>

            </section>

        </main>

        ${renderFooter()}
    `;

    initializeTheme();

    document
        .querySelector("#themeToggle")
        .addEventListener("click", toggleTheme);
}

function displayProduct(product) {
    currentProduct = product;

    document.title = `${product.title} | ShopSphere`;

    document.querySelector("#productCategory").textContent =
        product.category;

    document.querySelector("#productTitle").textContent =
        product.title;

    document.querySelector("#productDescription").textContent =
        product.description;

    document.querySelector("#fullDescription").textContent =
        product.description;

    document.querySelector("#productRating").textContent =
        `★ ${product.rating} / 5`;

    document.querySelector("#productReviews").textContent =
        `${product.reviews?.length || 0} reviews`;

document.querySelector("#productPrice").textContent =
    `Price: ${formatCurrency(getDiscountedPrice(product))}`;

    document.querySelector("#productDiscount").textContent =
        `${product.discountPercentage}% OFF`;

    document.querySelector("#productStock").textContent =
        product.stock > 0
            ? `${product.stock} units available`
            : "Out of stock";

    selectedImage = product.thumbnail;

    displayMainImage(selectedImage);
    displayThumbnails(product.images);
    displaySpecifications(product);

    const detailsLoading = document.querySelector("#detailsLoading");
    detailsLoading.hidden = true;
    detailsLoading.replaceChildren();
    document.querySelector("#productDetails").hidden = false;

    document.querySelector("#addToCart").disabled =
        product.stock <= 0;
}

function displayMainImage(imageUrl) {
    const image = document.querySelector("#mainProductImage");

    image.src = imageUrl;
    image.alt = currentProduct.title;
}

function displayThumbnails(images) {
    const container = document.querySelector("#productThumbnails");

    container.replaceChildren();

    images.forEach(imageUrl => {
        const button = document.createElement("button");
        const image = document.createElement("img");

        button.type = "button";
        button.className =
            imageUrl === selectedImage ? "active" : "";

        image.src = imageUrl;
        image.alt = currentProduct.title;

        button.append(image);

        button.addEventListener("click", () => {
            selectedImage = imageUrl;
            displayMainImage(imageUrl);

            container.querySelectorAll("button").forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");
        });

        container.append(button);
    });
}

function displaySpecifications(product) {
    const container = document.querySelector(
        "#productSpecifications"
    );

    container.replaceChildren();

    const specifications = {
        Brand: product.brand,
        Category: product.category,
        SKU: product.sku,
        Weight: product.weight,
        Warranty: product.warrantyInformation,
        Shipping: product.shippingInformation,
        ReturnPolicy: product.returnPolicy,
        Availability: product.availabilityStatus
    };

    Object.entries(specifications).forEach(([key, value]) => {
        if (!value) return;

        const item = document.createElement("div");
        const label = document.createElement("span");
        const content = document.createElement("strong");

        item.className = "specification-item";

        label.textContent = key;
        content.textContent = value;

        item.append(label, content);
        container.append(item);
    });
}

async function loadRelatedProducts(product) {
    const container = document.querySelector("#relatedProducts");

    try {
        const products = await getRelatedProducts(
            product.category,
            product.id
        );

        container.replaceChildren();

        if (products.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "related-products-empty";
            emptyMessage.textContent = "No related products available.";
            container.append(emptyMessage);
            return;
        }

        products.forEach(item => {
            container.append(createProductCard(item));
        });

    } catch (error) {
        console.error("Related products error:", error);
        container.replaceChildren();
        const errorMessage = document.createElement("p");
        errorMessage.className = "related-products-error";
        errorMessage.setAttribute("role", "alert");
        errorMessage.textContent =
            "Related products are temporarily unavailable.";
        container.append(errorMessage);
    }
}

function updateQuantity() {
    document.querySelector("#quantityValue").textContent =
        quantity;

    document.querySelector("#decreaseQuantity").disabled =
        quantity <= 1;

    document.querySelector("#increaseQuantity").disabled =
        quantity >= currentProduct.stock;
}

function initializeQuantity() {
    document.querySelector("#decreaseQuantity")
        .addEventListener("click", () => {
            if (quantity > 1) {
                quantity--;
                updateQuantity();
            }
        });

    document.querySelector("#increaseQuantity")
        .addEventListener("click", () => {
            if (quantity < currentProduct.stock) {
                quantity++;
                updateQuantity();
            }
        });

    updateQuantity();
}

function addToCart() {
    const result = addProductToCart(
        currentProduct,
        quantity
    );

    showToast(
        result.message,
        result.success ? "success" : "error"
    );

    if (result.success) {
        updateNavbarCounters();
    }
}

function addToWishlist() {
    const result = saveToWishlist(currentProduct.id);

    showToast(
        result.message,
        result.success ? "success" : "warning"
    );
    updateNavbarCounters();
}

function addToComparison() {
    const result = saveToComparison(currentProduct.id);
    showToast(
        result.message,
        result.success ? "success" : "warning"
    );
}

async function initializeProductDetails() {
    const loading = document.querySelector("#detailsLoading");
    const error = document.querySelector("#detailsError");
    loading.replaceChildren(createProductDetailsSkeleton());
    loading.hidden = false;
    error.hidden = true;

    if (!Number.isInteger(productId) || productId <= 0) {
        loading.hidden = true;
        loading.replaceChildren();
        error.hidden = false;
        return;
    }

    try {
        const product = await getProductById(productId);
        trackRecentlyViewedProduct(product.id);

        displayProduct(product);

        initializeQuantity();

        document.querySelector("#addToCart")
            .addEventListener("click", addToCart);

        document.querySelector("#addToWishlist")
            .addEventListener("click", addToWishlist);

        document.querySelector("#addToComparison")
            .addEventListener("click", addToComparison);

        await loadRelatedProducts(product);

    } catch (err) {
        console.error("Product Details Error:", err);

        loading.hidden = true;
        loading.replaceChildren();
        error.hidden = false;
    }
}

renderPage();
initializeProductDetails();
initializeBackToTop();