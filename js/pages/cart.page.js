
import { renderNavbar } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";

import { getProductById } from "../services/product.service.js";

import {
    getCartItems,
    getCartCount,
    updateCartQuantity,
    removeFromCart,
    clearCart
} from "../modules/cart/cart.service.js";

import {
    initializeTheme,
    toggleTheme
} from "../modules/theme/theme.service.js";
import { formatCurrency, getDiscountedPrice } from "../utils/currency.js";
import { showToast } from "../components/toast.js";
import { createCartSkeleton } from "../components/skeleton.js";
import { initializeBackToTop } from "../components/back-to-top.js";

const app = document.querySelector("#app");

let cartProducts = [];

function formatPrice(price) {
    return formatCurrency(price);
}

function renderPage() {
    app.innerHTML = `
        ${renderNavbar()}

        <main class="container-custom cart-page">

            <header class="cart-header">
                <span class="section-subtitle">YOUR SHOPPING BAG</span>
                <h1>Shopping Cart</h1>
                <p>Review your products before checkout.</p>
            </header>

            <div id="cartLoading" class="products-loading" hidden>
                <div class="spinner-border text-primary"></div>
                <p>Loading your cart...</p>
            </div>

            <div id="cartError" class="products-error" hidden>
                Unable to load some products. Please refresh the page.
            </div>

            <div id="cartEmpty" class="empty-state" hidden>
                <i class="bi bi-cart-x"></i>
                <h3>Your Cart is Empty</h3>
                <p>You haven't added any products yet.</p>
                <a href="./products.html" class="btn btn-primary">
                    Continue Shopping
                </a>
            </div>

            <section id="cartContent" hidden>

                <div class="cart-toolbar">
                    <p id="cartItemsCount"></p>

                    <button
                        id="clearCart"
                        class="btn btn-outline-danger"
                        type="button"
                    >
                        <i class="bi bi-trash"></i>
                        Clear Cart
                    </button>
                </div>

                <div class="cart-layout">

                    <div id="cartItems" class="cart-items"></div>

                    <aside class="cart-summary">

                        <h2>Order Summary</h2>

                        <div class="summary-row">
                            <span>Subtotal</span>
                            <strong id="cartSubtotal">EGP 0.00</strong>
                        </div>

                        <div class="summary-row">
                            <span>Discount</span>
                            <strong id="cartDiscount">EGP 0.00</strong>
                        </div>

                        <div class="summary-divider"></div>

                        <div class="summary-row summary-total">
                            <span>Total</span>
                            <strong id="cartTotal">EGP 0.00</strong>
                        </div>

                        <a
                            href="./checkout.html"
                            id="checkoutButton"
                            class="btn btn-primary checkout-button"
                        >
                            Proceed to Checkout
                            <i class="bi bi-arrow-right"></i>
                        </a>

                        <a href="./products.html" class="continue-shopping">
                            Continue Shopping
                        </a>

                    </aside>

                </div>

            </section>

        </main>

        ${renderFooter()}
    `;

    initializeTheme();

    document.querySelector("#themeToggle")
        ?.addEventListener("click", toggleTheme);

    document.querySelector("#clearCart")
        .addEventListener("click", handleClearCart);
}

function createCartItem(product, quantity, unavailable = false) {
    const item = document.createElement("article");
    item.className = "cart-item";
    if (unavailable) {
        item.classList.add("cart-item-unavailable");
    }

    const imageLink = document.createElement("a");
    if (unavailable) {
        imageLink.removeAttribute("href");
        imageLink.setAttribute("aria-disabled", "true");
    } else {
        imageLink.href = `./product-details.html?id=${product.id}`;
    }

    const image = document.createElement("img");
    image.src = product.thumbnail;
    image.alt = product.title;
    image.loading = "lazy";

    imageLink.append(image);

    const info = document.createElement("div");
    info.className = "cart-item-info";

    const category = document.createElement("span");
    category.className = "cart-item-category";
    category.textContent = product.category;

    const title = document.createElement("a");
    title.className = "cart-item-title";
    if (unavailable) {
        title.removeAttribute("href");
        title.setAttribute("aria-disabled", "true");
        title.textContent = "Product temporarily unavailable";
    } else {
        title.href = `./product-details.html?id=${product.id}`;
        title.textContent = product.title;
    }

    const price = document.createElement("strong");
    price.className = "cart-item-price";
    price.textContent = unavailable
        ? "Price unavailable"
        : formatPrice(getDiscountedPrice(product));

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "cart-remove";
    removeButton.innerHTML = '<i class="bi bi-trash"></i> Remove';

    removeButton.addEventListener("click", () => {
        removeFromCart(product.id);
        showToast("Product removed from cart.", "success");
        loadCart();
    });

    if (unavailable) {
        const unavailableMessage = document.createElement("p");
        unavailableMessage.className = "cart-unavailable-message";
        unavailableMessage.textContent =
            "Current product information could not be retrieved. This item remains in your cart.";
        info.append(category, title, price, unavailableMessage, removeButton);
        item.append(imageLink, info);
        return item;
    }

    const quantityControls = document.createElement("div");
    quantityControls.className = "cart-quantity-controls";

    const decrease = document.createElement("button");
    decrease.type = "button";
    decrease.textContent = "−";
    decrease.disabled = quantity <= 1;
    decrease.setAttribute("aria-label", "Decrease quantity");

    const quantityValue = document.createElement("span");
    quantityValue.textContent = quantity;

    const increase = document.createElement("button");
    increase.type = "button";
    increase.textContent = "+";
    increase.disabled = quantity >= product.stock;
    increase.setAttribute("aria-label", "Increase quantity");

    decrease.addEventListener("click", () => {
        changeQuantity(product, quantity - 1);
    });

    increase.addEventListener("click", () => {
        changeQuantity(product, quantity + 1);
    });

    quantityControls.append(decrease, quantityValue, increase);

    info.append(
        category,
        title,
        price,
        quantityControls,
        removeButton
    );

    const total = document.createElement("strong");
    total.className = "cart-item-total";
    total.textContent = formatPrice(
        getDiscountedPrice(product) * quantity
    );

    item.append(imageLink, info, total);

    return item;
}

function changeQuantity(product, quantity) {
    const result = updateCartQuantity(
        product.id,
        quantity,
        product.stock
    );

    if (!result.success) {
        showToast(result.message, "error");
        return;
    }

    loadCart();
}

function updateCartSummary() {
    let subtotal = 0;
    let discount = 0;

    cartProducts.forEach(({ product, quantity, unavailable }) => {
        if (unavailable) return;
        const originalPrice = product.price * quantity;

        const discountedPrice =
            getDiscountedPrice(product) * quantity;

        subtotal += originalPrice;
        discount += originalPrice - discountedPrice;
    });

    const total = subtotal - discount;

    document.querySelector("#cartSubtotal").textContent =
        formatPrice(subtotal);

    document.querySelector("#cartDiscount").textContent =
        `-${formatPrice(discount)}`;

    document.querySelector("#cartTotal").textContent =
        formatPrice(total);
}

function updateCartCounter() {
    const counter = document.querySelector("#cartNavCount");

    if (counter) {
        counter.textContent = getCartCount();
    }
}

async function loadCart() {
    const loading = document.querySelector("#cartLoading");
    const content = document.querySelector("#cartContent");
    const empty = document.querySelector("#cartEmpty");
    const error = document.querySelector("#cartError");
    const itemsContainer = document.querySelector("#cartItems");

    const cartItems = getCartItems();

    loading.hidden = false;
    loading.replaceChildren(createCartSkeleton(cartItems.length || 3));
    content.hidden = true;
    empty.hidden = true;
    error.hidden = true;

    itemsContainer.replaceChildren();

    updateCartCounter();

    if (cartItems.length === 0) {
        loading.hidden = true;
        loading.replaceChildren();
        empty.hidden = false;
        return;
    }

    try {
        const results = await Promise.allSettled(
            cartItems.map(item => getProductById(item.productId))
        );

        cartProducts = [];

        results.forEach((result, index) => {
            if (result.status === "fulfilled" && result.value) {
                const product = result.value;
                const quantity = cartItems[index].quantity;

                if (product.stock < quantity) {
                    const correctedQuantity = product.stock;

                    if (correctedQuantity > 0) {
                        updateCartQuantity(
                            product.id,
                            correctedQuantity,
                            product.stock
                        );

                        cartProducts.push({
                            product,
                            quantity: correctedQuantity
                        });
                    } else {
                        removeFromCart(product.id);
                    }

                    error.hidden = false;
                    return;
                }

                cartProducts.push({
                    product,
                    quantity
                });

            } else {
                cartProducts.push({
                    product: {
                        id: cartItems[index].productId,
                        title: "Product temporarily unavailable",
                        category: "Unavailable",
                        thumbnail: "",
                        price: null,
                        discountPercentage: 0,
                        stock: cartItems[index].quantity
                    },
                    quantity: cartItems[index].quantity,
                    unavailable: true
                });
                error.hidden = false;
            }
        });

        cartProducts.forEach(({ product, quantity, unavailable }) => {
            itemsContainer.append(
                createCartItem(product, quantity, unavailable)
            );
        });

        updateCartSummary();

        document.querySelector("#cartItemsCount").textContent =
            `${getCartCount()} items in your cart`;

        updateCartCounter();

        if (cartProducts.length === 0) {
            content.hidden = true;
            empty.hidden = false;
        } else {
            content.hidden = false;
        }

        const checkoutButton = document.querySelector("#checkoutButton");
        const hasUnavailableProduct = cartProducts.some(
            item => item.unavailable,
        );
        if (checkoutButton) {
            checkoutButton.classList.toggle(
                "disabled",
                hasUnavailableProduct,
            );
            checkoutButton.setAttribute(
                "aria-disabled",
                String(hasUnavailableProduct),
            );
            checkoutButton.onclick = hasUnavailableProduct
                ? (event) => {
                    event.preventDefault();
                    showToast(
                        "Remove unavailable products before checkout.",
                        "error",
                    );
                }
                : null;
        }

    } catch (err) {
        console.error("Cart Loading Error:", err);
        error.hidden = false;

    } finally {
        loading.hidden = true;
        loading.replaceChildren();
    }
}

function handleClearCart() {
    if (!confirm("Are you sure you want to clear your cart?")) {
        return;
    }

    clearCart();
    showToast("Cart cleared.", "success");
    loadCart();
}

renderPage();
loadCart();
initializeBackToTop();
