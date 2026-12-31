import { renderNavbar } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";
import { createProductCard } from "../components/product-card.js";
import { createProductGridSkeleton } from "../components/skeleton.js";
import { initializeBackToTop } from "../components/back-to-top.js";

import { getProducts } from "../services/product.service.js";

import {
  initializeTheme,
  toggleTheme,
} from "../modules/theme/theme.service.js";

const app = document.querySelector("#app");

const PRODUCTS_PER_PAGE = 12;

let allProducts = [];
let currentPage = 1;

const filters = {
  search: "",
  category: "all",
  minPrice: "",
  maxPrice: "",
  minRating: 0,
  sort: "default",
};

function renderPage() {
  app.innerHTML = `
        ${renderNavbar()}

        <main class="container-custom products-page">

            <header class="products-header">
                <span class="section-subtitle">
                    SHOP OUR COLLECTION
                </span>

                <h1>All Products</h1>

                <p>Find the perfect products for you.</p>
            </header>

            <section class="catalog-toolbar">

                <div class="search-wrapper">
                    <i class="bi bi-search"></i>

                    <input
                        type="search"
                        id="productSearch"
                        placeholder="Search products..."
                        aria-label="Search products"
                    >
                </div>

                <div class="catalog-controls">

                    <select id="categoryFilter" aria-label="Filter by category">
                        <option value="all">All Categories</option>
                    </select>

                    <input
                        type="number"
                        id="minPrice"
                        placeholder="Min price"
                        min="0"
                        aria-label="Minimum price"
                    >

                    <input
                        type="number"
                        id="maxPrice"
                        placeholder="Max price"
                        min="0"
                        aria-label="Maximum price"
                    >

                    <select id="ratingFilter" aria-label="Minimum rating">
                        <option value="0">All Ratings</option>
                        <option value="3">3+ Stars</option>
                        <option value="4">4+ Stars</option>
                    </select>

                    <select id="sortFilter" aria-label="Sort products">
                        <option value="default">Default</option>
                        <option value="price-asc">Price: Low to High</option>
                        <option value="price-desc">Price: High to Low</option>
                        <option value="rating">Highest Rated</option>
                        <option value="popular">Most Popular</option>
                        <option value="title">Name: A to Z</option>
                    </select>

                </div>

                <button type="button" id="clearFilters" class="btn btn-outline-secondary">
                    Clear Filters
                </button>

            </section>

            <div class="catalog-results">
                <p id="resultsCount" aria-live="polite"></p>
            </div>

            <div id="productsLoading" class="products-loading" role="status">
                <div class="spinner-border text-primary"></div>
                <p>Loading products...</p>
            </div>

            <div id="productsError" class="products-error" role="alert" hidden>
                Unable to load products.
                <button type="button" id="retryProducts" class="btn btn-primary">
                    Try Again
                </button>
            </div>

            <div id="emptyState" class="empty-state" hidden>
                <i class="bi bi-search"></i>
                <h3>No products found</h3>
                <p>Try changing your search or filters.</p>
            </div>

            <div id="productGrid" class="product-grid"></div>

            <nav id="pagination" class="catalog-pagination"
                 aria-label="Product pages">
            </nav>

        </main>

        ${renderFooter()}
    `;

  initializeTheme();

  document.querySelector("#themeToggle").addEventListener("click", toggleTheme);

  initializeControls();
}

function populateCategories() {
  const categorySelect = document.querySelector("#categoryFilter");

  const categories = [
    ...new Set(allProducts.map((product) => product.category)),
  ].sort();

  categories.forEach((category) => {
    const option = document.createElement("option");

    option.value = category;
    option.textContent = category;

    categorySelect.append(option);
  });
}

function compareByPopularity(a, b) {
  const ratingA = Number.isFinite(a.rating) ? a.rating : null;
  const ratingB = Number.isFinite(b.rating) ? b.rating : null;

  if (ratingA !== ratingB) {
    if (ratingA === null) return 1;
    if (ratingB === null) return -1;
    return ratingB - ratingA;
  }

  const reviewCountA = Array.isArray(a.reviews) ? a.reviews.length : 0;
  const reviewCountB = Array.isArray(b.reviews) ? b.reviews.length : 0;

  if (reviewCountA !== reviewCountB) {
    return reviewCountB - reviewCountA;
  }

  const titleOrder = String(a.title || "").localeCompare(
    String(b.title || ""),
  );

  if (titleOrder !== 0) return titleOrder;

  const idA = Number.isFinite(Number(a.id))
    ? Number(a.id)
    : Number.MAX_SAFE_INTEGER;
  const idB = Number.isFinite(Number(b.id))
    ? Number(b.id)
    : Number.MAX_SAFE_INTEGER;

  return idA - idB;
}

function getFilteredProducts() {
  let products = [...allProducts];

  if (filters.search) {
    const search = filters.search.toLowerCase();

    products = products.filter((product) =>
      product.title.toLowerCase().includes(search),
    );
  }

  if (filters.category !== "all") {
    products = products.filter(
      (product) => product.category === filters.category,
    );
  }

  if (filters.minPrice !== "") {
    products = products.filter(
      (product) => product.price >= Number(filters.minPrice),
    );
  }

  if (filters.maxPrice !== "") {
    products = products.filter(
      (product) => product.price <= Number(filters.maxPrice),
    );
  }

  products = products.filter(
    (product) =>
      filters.minRating === 0 ||
      (typeof product.rating === "number" &&
        Number.isFinite(product.rating) &&
        product.rating >= filters.minRating),
  );

  switch (filters.sort) {
    case "price-asc":
      products.sort((a, b) => a.price - b.price);
      break;

    case "price-desc":
      products.sort((a, b) => b.price - a.price);
      break;

    case "rating":
      products.sort((a, b) => b.rating - a.rating);
      break;

    case "popular":
      products.sort(compareByPopularity);
      break;

    case "title":
      products.sort((a, b) => a.title.localeCompare(b.title));
      break;
  }

  return products;
}

function renderProducts() {
  const products = getFilteredProducts();

  const productGrid = document.querySelector("#productGrid");
  const resultsCount = document.querySelector("#resultsCount");
  const emptyState = document.querySelector("#emptyState");
  const pagination = document.querySelector("#pagination");

  resultsCount.textContent = `${products.length} products found`;

  productGrid.replaceChildren();
  pagination.replaceChildren();

  if (products.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  const totalPages = Math.ceil(products.length / PRODUCTS_PER_PAGE);

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * PRODUCTS_PER_PAGE;

  const visibleProducts = products.slice(start, start + PRODUCTS_PER_PAGE);

  visibleProducts.forEach((product) => {
    productGrid.append(createProductCard(product));
  });

  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  const pagination = document.querySelector("#pagination");

  if (totalPages <= 1) return;

  const previousButton = document.createElement("button");

  previousButton.textContent = "Previous";
  previousButton.disabled = currentPage === 1;

  previousButton.addEventListener("click", () => {
    currentPage--;
    renderProducts();
  });

  pagination.append(previousButton);

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");

    button.textContent = page;
    button.className = page === currentPage ? "active" : "";

    button.setAttribute(
      "aria-current",
      page === currentPage ? "page" : "false",
    );

    button.addEventListener("click", () => {
      currentPage = page;
      renderProducts();
    });

    pagination.append(button);
  }

  const nextButton = document.createElement("button");

  nextButton.textContent = "Next";
  nextButton.disabled = currentPage === totalPages;

  nextButton.addEventListener("click", () => {
    currentPage++;
    renderProducts();
  });

  pagination.append(nextButton);
}

function initializeControls() {
  const searchInput = document.querySelector("#productSearch");

  searchInput.addEventListener("input", (event) => {
    filters.search = event.target.value.trim();
    currentPage = 1;
    renderProducts();
  });

  const controlMap = {
    categoryFilter: "category",
    minPrice: "minPrice",
    maxPrice: "maxPrice",
    ratingFilter: "minRating",
    sortFilter: "sort",
  };

  Object.entries(controlMap).forEach(([id, filterKey]) => {
    document.querySelector(`#${id}`).addEventListener("change", (event) => {
      const value = event.target.value;

      if (filterKey === "minPrice" || filterKey === "maxPrice") {
        filters[filterKey] = value === "" ? "" : Number(value);
      } else if (filterKey === "minRating") {
        filters[filterKey] = Number(value);
      } else {
        filters[filterKey] = value;
      }

      currentPage = 1;
      renderProducts();
    });
  });

  document.querySelector("#clearFilters").addEventListener("click", () => {
    Object.assign(filters, {
      search: "",
      category: "all",
      minPrice: "",
      maxPrice: "",
      minRating: 0,
      sort: "default",
    });

    currentPage = 1;

    document.querySelector("#productSearch").value = "";
    document.querySelector("#categoryFilter").value = "all";
    document.querySelector("#minPrice").value = "";
    document.querySelector("#maxPrice").value = "";
    document.querySelector("#ratingFilter").value = "0";
    document.querySelector("#sortFilter").value = "default";

    renderProducts();
  });
}

async function loadProducts() {
  const loading = document.querySelector("#productsLoading");
  const error = document.querySelector("#productsError");

  loading.hidden = false;
  error.hidden = true;
  loading.replaceChildren(createProductGridSkeleton(4));

  try {
    allProducts = await getProducts();

    populateCategories();
    const requestedCategory = new URLSearchParams(window.location.search)
      .get("category");
    const categoryExists = allProducts.some(
      (product) => product.category === requestedCategory,
    );

    filters.category = categoryExists ? requestedCategory : "all";
    document.querySelector("#categoryFilter").value = filters.category;
    renderProducts();
  } catch (err) {
    console.error(err);
    error.hidden = false;
  } finally {
    loading.hidden = true;
    loading.replaceChildren();
  }
}

renderPage();

document
  .querySelector("#retryProducts")
  .addEventListener("click", loadProducts);

loadProducts();
initializeBackToTop();
