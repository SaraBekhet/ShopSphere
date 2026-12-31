import {
    addToCart as addProductToCart
} from "../modules/cart/cart.service.js";

import { updateNavbarCounters } from "./navbar.js";
import {
    addToComparison
} from "../modules/comparison/comparison.service.js";
import { formatCurrency, getDiscountedPrice } from "../utils/currency.js";
import { showToast } from "./toast.js";
import { openQuickView } from "./quick-view.js";
function createElement(tag, className, text = "") {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  element.textContent = text;

  return element;
}

export function createProductCard(product, options = {}) {
  
  const card = createElement("article", "product-card");

  const imageWrapper = createElement("div", "product-card-image");

  const image = document.createElement("img");

  image.src = product.thumbnail;
  image.alt = product.title;
   image.loading = "lazy";
   image.decoding = "async";

  image.addEventListener(
    "error",
    () => {
      imageWrapper.textContent = "Image unavailable";
    },
    { once: true },
  );

  imageWrapper.append(image);

  const content = createElement("div", "product-card-content");

  const category = createElement("span", "product-category", product.category);

  const title = createElement("h3", "product-title", product.title);

  const rating = createElement(
    "p",
    "product-rating",
    `★ ${product.rating} / 5`,
  );

  const price = createElement(
    "p",
    "product-price",
    `Price: ${formatCurrency(getDiscountedPrice(product))}`,
  );

  const button = createElement(
    "button",
    "btn btn-primary product-details-btn",
    "View Details",
  );
  const quickViewButton = createElement(
    "button",
    "btn btn-outline-secondary quick-view-trigger",
    "Quick View",
  );
  quickViewButton.type = "button";
  quickViewButton.setAttribute("aria-haspopup", "dialog");
  quickViewButton.setAttribute(
    "aria-label",
    `Quick view ${product.title}`,
  );
  quickViewButton.addEventListener("click", () => {
    openQuickView(product, quickViewButton);
  });

  const addToCartButton = createElement(
    "button",
    "btn btn-primary add-to-cart-btn",
    "Add to Cart"
);

addToCartButton.type = "button";

addToCartButton.addEventListener("click", () => {
    const result = addProductToCart(product, 1);

    showToast(
        result.message,
        result.success ? "success" : "error"
    );

    if (result.success) {
        updateNavbarCounters();
    }
});

const compareButton = createElement(
    "button",
    "btn btn-outline-secondary compare-product-btn",
    "Compare"
);

compareButton.type = "button";

compareButton.addEventListener("click", () => {
    const result = addToComparison(product.id);
    showToast(
        result.message,
        result.success ? "success" : "warning"
    );
});

  let wishlistActions = null;

  if (options.wishlist) {
    wishlistActions = createElement(
      "div",
      "wishlist-card-actions"
    );

    const moveToCartButton = createElement(
      "button",
      "btn btn-primary wishlist-move-to-cart",
      "Move to Cart"
    );
    moveToCartButton.type = "button";

    moveToCartButton.addEventListener("click", () => {
      if (typeof options.wishlist.onMoveToCart === "function") {
        options.wishlist.onMoveToCart(product);
      }
    });

    const removeButton = createElement(
      "button",
      "btn btn-outline-danger wishlist-remove",
      "Remove"
    );
    removeButton.type = "button";

    removeButton.addEventListener("click", () => {
      if (typeof options.wishlist.onRemove === "function") {
        options.wishlist.onRemove(product.id);
      }
    });

    wishlistActions.append(moveToCartButton, removeButton);
  }


  button.type = "button";

  
button.addEventListener("click", () => {
    const currentPageIsInsidePages =
        window.location.pathname.includes("/pages/");

    const detailsPath = currentPageIsInsidePages
        ? "./product-details.html"
        : "./pages/product-details.html";

    window.location.href =
        `${detailsPath}?id=${encodeURIComponent(product.id)}`;
});


  content.append(
    category,
    title,
    rating,
    price,
    addToCartButton,
    quickViewButton,
    button,
    compareButton
);

  if (wishlistActions) {
    content.append(wishlistActions);
  }

  card.append(imageWrapper, content);

  return card;
}
