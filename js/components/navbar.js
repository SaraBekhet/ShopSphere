import { getCartCount } from "../modules/cart/cart.service.js";
import { getWishlistItems } from "../modules/wishlist/wishlist.service.js";

export function updateNavbarCounters() {
  const cartCounter = document.querySelector("#cartNavCount");
  const wishlistCounter = document.querySelector("#wishlistNavCount");

  if (cartCounter) {
    cartCounter.textContent = getCartCount();
  }

  if (wishlistCounter) {
    wishlistCounter.textContent = getWishlistItems().length;
  }
}
export function renderNavbar() {
  const insidePages = window.location.pathname.includes("/pages/");
  const homePath = insidePages ? "../index.html" : "./index.html";
  const productsPath = insidePages ? "./products.html" : "./pages/products.html";
  const comparisonPath = insidePages ? "./comparison.html" : "./pages/comparison.html";
  const ordersPath = insidePages ? "./orders.html" : "./pages/orders.html";
  const wishlistPath = insidePages ? "./wishlist.html" : "./pages/wishlist.html";
  const cartPath = insidePages ? "./cart.html" : "./pages/cart.html";
  const pathname = window.location.pathname.toLowerCase();
  const isHome = pathname === "/" ||
    pathname.endsWith("/index.html");
  const isProducts = pathname.includes("/products.html") ||
    pathname.includes("/product-details.html");
  const isComparison = pathname.includes("/comparison.html");
  const isOrders = pathname.includes("/orders.html") ||
    pathname.includes("/order-details.html") ||
    pathname.includes("/order-confirmation.html");

  const navLinkAttributes = (active) =>
    active
      ? ' class="nav-link active" aria-current="page"'
      : ' class="nav-link"';

  return `
        <nav class="navbar navbar-expand-lg shopsphere-navbar">
            <div class="container-custom">

                <a class="navbar-brand shopsphere-brand" href="${homePath}">
                    <span class="brand-icon">
                        <i class="bi bi-bag-check-fill"></i>
                    </span>
                    ShopSphere
                </a>

                <button
                    class="navbar-toggler"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#mainNavbar"
                    aria-controls="mainNavbar"
                    aria-expanded="false"
                    aria-label="Toggle navigation"
                >
                    <i class="bi bi-list"></i>
                </button>

                <div class="collapse navbar-collapse" id="mainNavbar">

                    <ul class="navbar-nav mx-auto">
                        <li class="nav-item">
                            <a${navLinkAttributes(isHome)} href="${homePath}">Home</a>
                        </li>

                        <li class="nav-item">
                            <a${navLinkAttributes(isProducts)} href="${productsPath}">Products</a>
                        </li>

                        <li class="nav-item">
    <a${navLinkAttributes(isComparison)} href="${comparisonPath}">
        Compare
    </a>
</li>
<li class="nav-item">
    <a${navLinkAttributes(isOrders)} href="${ordersPath}">
        <i class="bi bi-receipt"></i>
        My Orders
    </a>
</li>
                    </ul>

                    
<div class="navbar-actions">

    <a href="${wishlistPath}"
       class="nav-action"
       aria-label="Wishlist">
        <i class="bi bi-heart"></i>
        <span class="nav-counter" id="wishlistNavCount">${getWishlistItems().length}</span>
    </a>

    <a href="${cartPath}"
       class="nav-action"
       aria-label="Shopping cart">
        <i class="bi bi-cart3"></i>
        <span class="nav-counter" id="cartNavCount">${getCartCount()}</span>
    </a>

    <button
        class="nav-action theme-toggle"
        id="themeToggle"
        type="button"
        aria-label="Toggle theme"
    >
        <i class="bi bi-sun-fill"></i>
    </button>

</div>


                </div>
            </div>
        </nav>
    `;
}
