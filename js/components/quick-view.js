import { addToCart } from "../modules/cart/cart.service.js";
import {
    addToComparison,
    isInComparison,
    removeFromComparison,
} from "../modules/comparison/comparison.service.js";
import {
    addToWishlist,
    isInWishlist,
    removeFromWishlist,
} from "../modules/wishlist/wishlist.service.js";
import { updateNavbarCounters } from "./navbar.js";
import { showToast } from "./toast.js";
import { formatCurrency, getDiscountedPrice } from "../utils/currency.js";

let modalElements;
let previouslyFocusedElement;
const backgroundElements = [];

function createElement(tagName, className, text) {
    const element = document.createElement(tagName);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function createActionButton(className, label) {
    const button = createElement("button", className, label);
    button.type = "button";
    return button;
}

function createModal() {
    const backdrop = createElement("div", "quick-view-backdrop");
    backdrop.hidden = true;
    backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) {
            closeQuickView();
        }
    });

    const dialog = createElement("section", "quick-view-dialog");
    dialog.id = "quickViewDialog";
    dialog.tabIndex = -1;
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "quickViewTitle");
    dialog.setAttribute("aria-describedby", "quickViewDescription");

    const header = createElement("header", "quick-view-header");
    const title = createElement("h2", "quick-view-title");
    title.id = "quickViewTitle";

    const closeButton = createActionButton(
        "quick-view-close",
        "Close",
    );
    closeButton.setAttribute("aria-label", "Close quick view");
    closeButton.addEventListener("click", closeQuickView);
    header.append(title, closeButton);

    const content = createElement("div", "quick-view-content");
    const imageWrapper = createElement("div", "quick-view-image-wrap");
    const image = document.createElement("img");
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    const imageFallback = createElement(
        "p",
        "quick-view-image-fallback",
        "Image unavailable",
    );
    imageFallback.hidden = true;
    imageWrapper.append(image, imageFallback);

    const information = createElement("div", "quick-view-information");
    const meta = createElement("p", "quick-view-meta");
    const rating = createElement("p", "quick-view-rating");
    const price = createElement("div", "quick-view-pricing");
    const stock = createElement("p", "quick-view-stock");
    stock.id = "quickViewStock";
    const description = createElement("p", "quick-view-description");
    description.id = "quickViewDescription";
    information.append(meta, rating, price, stock, description);
    content.append(imageWrapper, information);

    const actions = createElement("div", "quick-view-actions");
    const cartButton = createActionButton(
        "btn btn-primary quick-view-cart",
        "Add to Cart",
    );
    cartButton.setAttribute("aria-describedby", "quickViewStock");
    const wishlistButton = createActionButton(
        "btn btn-outline-secondary quick-view-wishlist",
        "Add to Wishlist",
    );
    const comparisonButton = createActionButton(
        "btn btn-outline-secondary quick-view-compare",
        "Add to Compare",
    );
    actions.append(cartButton, wishlistButton, comparisonButton);

    dialog.append(header, content, actions);
    backdrop.append(dialog);
    document.body.append(backdrop);

    modalElements = {
        backdrop,
        dialog,
        title,
        image,
        imageFallback,
        meta,
        rating,
        price,
        stock,
        description,
        cartButton,
        wishlistButton,
        comparisonButton,
    };
    cartButton.addEventListener("click", handleAddToCart);
    wishlistButton.addEventListener("click", handleWishlistToggle);
    comparisonButton.addEventListener("click", handleComparisonToggle);
    document.addEventListener("keydown", handleDialogKeydown);
}

function getModalElements() {
    if (!modalElements) {
        createModal();
    }

    return modalElements;
}

function getProductAvailability(product) {
    const stock = product.stock;
    const availability = String(product.availabilityStatus || "")
        .trim()
        .toLowerCase();
    const validId = Number.isInteger(Number(product.id)) &&
        Number(product.id) > 0;
    const validStock = Number.isInteger(stock) && stock >= 0;
    const unavailableStatus = availability.includes("out of stock") ||
        availability.includes("unavailable") ||
        availability.includes("not available") ||
        availability === "discontinued";

    return {
        canAddToCart: validId && validStock && stock > 0 &&
            !unavailableStatus,
        label: stock === 0 || unavailableStatus
            ? "Out of stock"
            : validStock
                ? `${stock} in stock`
                : "Availability unknown",
    };
}

function renderProduct(product) {
    const elements = getModalElements();
    const availability = getProductAvailability(product);
    const title = typeof product.title === "string" && product.title.trim()
        ? product.title.trim()
        : "Product details";
    const description = typeof product.description === "string" &&
        product.description.trim()
        ? product.description.trim()
        : "No description available.";
    const category = String(product.category || "").trim();
    const brand = String(product.brand || "").trim();
    const details = [category, brand && brand.toLowerCase() !== "unknown"
        ? brand
        : ""].filter(Boolean);
    const rating = product.rating;
    const price = product.price;
    const discount = product.discountPercentage;

    elements.title.textContent = title;
    elements.image.alt = title;
    elements.imageFallback.hidden = true;
    elements.image.hidden = false;
    elements.image.removeAttribute("src");

    if (typeof product.thumbnail === "string" && product.thumbnail.trim()) {
        elements.image.src = product.thumbnail;
        elements.image.onerror = () => {
            elements.image.hidden = true;
            elements.imageFallback.hidden = false;
        };
    } else {
        elements.image.hidden = true;
        elements.imageFallback.hidden = false;
    }

    elements.meta.textContent = details.join(" · ");
    elements.meta.hidden = details.length === 0;
    elements.rating.textContent = Number.isFinite(rating)
        ? `★ ${rating} / 5`
        : "Rating unavailable";

    elements.price.replaceChildren();
    if (Number.isFinite(price) && price >= 0) {
        const currentPrice = createElement(
            "strong",
            "quick-view-price-current",
            formatCurrency(getDiscountedPrice(product)),
        );
        elements.price.append(currentPrice);

        if (
            Number.isFinite(discount) &&
            discount > 0 &&
            discount <= 100
        ) {
            const originalPrice = createElement(
                "span",
                "quick-view-price-original",
                formatCurrency(price),
            );
            const discountBadge = createElement(
                "span",
                "quick-view-discount",
                `${discount}% off`,
            );
            elements.price.append(originalPrice, discountBadge);
        }
    } else {
        elements.price.textContent = "Price unavailable";
    }

    elements.stock.textContent = availability.label;
    elements.stock.classList.toggle(
        "quick-view-stock-unavailable",
        !availability.canAddToCart,
    );
    elements.description.textContent = description;
    elements.cartButton.disabled = !availability.canAddToCart;
    elements.cartButton.title = availability.canAddToCart
        ? ""
        : "This product cannot currently be added to the cart.";
    const validProductId = Number.isInteger(Number(product.id)) &&
        Number(product.id) > 0;
    elements.wishlistButton.disabled = !validProductId;
    elements.comparisonButton.disabled = !validProductId;
    updateToggleButtons(product);
}

function updateToggleButtons(product) {
    const elements = getModalElements();
    const inWishlist = isInWishlist(product.id);
    const inComparison = isInComparison(product.id);

    elements.wishlistButton.textContent = inWishlist
        ? "Remove from Wishlist"
        : "Add to Wishlist";
    elements.wishlistButton.setAttribute(
        "aria-pressed",
        String(inWishlist),
    );
    elements.comparisonButton.textContent = inComparison
        ? "Remove from Compare"
        : "Add to Compare";
    elements.comparisonButton.setAttribute(
        "aria-pressed",
        String(inComparison),
    );
}

function handleAddToCart() {
    const product = modalElements.product;
    if (!product) return;

    const result = addToCart(product, 1);
    showToast(result.message, result.success ? "success" : "error");

    if (result.success) {
        updateNavbarCounters();
    }
}

function handleWishlistToggle() {
    const product = modalElements.product;
    if (!product) return;

    const wasInWishlist = isInWishlist(product.id);
    const result = wasInWishlist
        ? removeFromWishlist(product.id)
        : addToWishlist(product.id);

    showToast(
        result.message || (wasInWishlist
            ? "Product removed from wishlist."
            : "Product added to wishlist."),
        result.success ? "success" : "error",
    );

    if (result.success) {
        updateToggleButtons(product);
        updateNavbarCounters();
    }
}

function handleComparisonToggle() {
    const product = modalElements.product;
    if (!product) return;

    const wasInComparison = isInComparison(product.id);
    const result = wasInComparison
        ? removeFromComparison(product.id)
        : addToComparison(product.id);

    showToast(
        result.message || (wasInComparison
            ? "Product removed from comparison."
            : "Product added to comparison."),
        result.success ? "success" : "warning",
    );

    if (result.success) {
        updateToggleButtons(product);
    }
}

function getFocusableElements() {
    return Array.from(
        modalElements.dialog.querySelectorAll(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
    ).filter((element) => !element.hidden);
}

function handleDialogKeydown(event) {
    if (!modalElements || modalElements.backdrop.hidden) return;

    if (event.key === "Escape") {
        event.preventDefault();
        closeQuickView();
        return;
    }

    if (event.key !== "Tab") return;

    const focusableElements = getFocusableElements();
    if (focusableElements.length === 0) {
        event.preventDefault();
        modalElements.dialog.focus();
        return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
    } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
    ) {
        event.preventDefault();
        firstElement.focus();
    }
}

export function closeQuickView() {
    if (!modalElements || modalElements.backdrop.hidden) return;

    modalElements.backdrop.hidden = true;
    document.body.classList.remove("quick-view-open");
    backgroundElements.forEach((element) => {
        if ("inert" in element) {
            element.inert = false;
        }
        element.removeAttribute("aria-hidden");
    });
    backgroundElements.length = 0;
    if (previouslyFocusedElement?.isConnected) {
        previouslyFocusedElement.focus();
    }
    previouslyFocusedElement = null;
}

export function openQuickView(product, triggerElement) {
    if (!product || typeof product !== "object") return;

    const elements = getModalElements();
    elements.product = product;
    previouslyFocusedElement = triggerElement || document.activeElement;
    renderProduct(product);
    elements.backdrop.hidden = false;
    document.body.classList.add("quick-view-open");
    backgroundElements.length = 0;
    Array.from(document.body.children).forEach((element) => {
        if (element === elements.backdrop ||
            element.tagName === "SCRIPT") {
            return;
        }
        if ("inert" in element) {
            element.inert = true;
        } else {
            element.setAttribute("aria-hidden", "true");
        }
        backgroundElements.push(element);
    });
    elements.dialog.querySelector(".quick-view-close").focus();
}
