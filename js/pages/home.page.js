
import {
    getProducts,
    getRecentlyViewedProductIds
} from "../services/product.service.js";
import { createProductCard } from "../components/product-card.js";
import { createProductGridSkeleton } from "../components/skeleton.js";

const FEATURED_PRODUCT_COUNT = 4;

function getReviewCount(product) {
    return Array.isArray(product.reviews) ? product.reviews.length : 0;
}

function compareFeaturedProducts(a, b) {
    const ratingA = Number.isFinite(a.rating) ? a.rating : null;
    const ratingB = Number.isFinite(b.rating) ? b.rating : null;

    if (ratingA !== ratingB) {
        if (ratingA === null) return 1;
        if (ratingB === null) return -1;
        return ratingB - ratingA;
    }

    const reviewDifference = getReviewCount(b) - getReviewCount(a);
    if (reviewDifference !== 0) return reviewDifference;

    const titleOrder = String(a.title || "").localeCompare(
        String(b.title || ""),
    );
    if (titleOrder !== 0) return titleOrder;

    return (Number(a.id) || 0) - (Number(b.id) || 0);
}

function selectFeaturedProducts(products) {
    return [...products]
        .sort(compareFeaturedProducts)
        .slice(0, FEATURED_PRODUCT_COUNT);
}

function getProductCategories(products) {
    const categories = new Map();

    products.forEach((product) => {
        const category =
            typeof product.category === "string"
                ? product.category.trim()
                : "";

        if (!category) return;

        if (!categories.has(category)) {
            categories.set(category, {
                category,
                count: 0,
                representative: product,
            });
        }

        categories.get(category).count += 1;
    });

    return [...categories.values()].sort((a, b) =>
        a.category.localeCompare(b.category),
    );
}

function formatCategoryName(category) {
    return category
        .split(/[-_]+/)
        .filter(Boolean)
        .map((word) => word[0].toUpperCase() + word.slice(1))
        .join(" ");
}

function createCategoryCard(categoryData) {
    const { category, count, representative } = categoryData;
    const card = document.createElement("a");
    card.className = "home-category-card";
    card.href = `./pages/products.html?category=${encodeURIComponent(category)}`;
    card.setAttribute(
        "aria-label",
        `Browse ${formatCategoryName(category)} products`,
    );

    const imageWrap = document.createElement("span");
    imageWrap.className = "home-category-image";

    const fallbackIcon = document.createElement("i");
    fallbackIcon.className = "bi bi-grid-1x2";
    fallbackIcon.setAttribute("aria-hidden", "true");
    imageWrap.append(fallbackIcon);

    const imageUrl =
        typeof representative.thumbnail === "string"
            ? representative.thumbnail.trim()
            : "";

    if (imageUrl) {
        const image = document.createElement("img");
        image.src = imageUrl;
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener(
            "error",
            () => {
                image.hidden = true;
                imageWrap.classList.add("is-image-missing");
            },
            { once: true },
        );
        imageWrap.append(image);
    } else {
        imageWrap.classList.add("is-image-missing");
    }

    const details = document.createElement("span");
    details.className = "home-category-details";

    const name = document.createElement("span");
    name.className = "home-category-name";
    name.textContent = formatCategoryName(category);

    const productCount = document.createElement("span");
    productCount.className = "home-category-count";
    productCount.textContent = `${count} ${count === 1 ? "product" : "products"}`;

    const arrow = document.createElement("i");
    arrow.className = "bi bi-arrow-up-right home-category-arrow";
    arrow.setAttribute("aria-hidden", "true");

    details.append(name, productCount);
    card.append(imageWrap, details, arrow);

    return card;
}

export async function initializeHomePage() {
    const productGrid = document.querySelector("#productGrid");
    const loading = document.querySelector("#productsLoading");
    const errorMessage = document.querySelector("#productsError");
    const errorCopy = document.querySelector("#productsErrorMessage");
    const categoriesSection = document.querySelector("#categoriesSection");
    const categoryGrid = document.querySelector("#categoryGrid");
    const recentlyViewedSection = document.querySelector("#recentlyViewedSection");
    const recentlyViewedGrid = document.querySelector("#recentlyViewedGrid");

    if (!productGrid) return;

    try {
        loading.hidden = false;
        errorMessage.hidden = true;
        loading.replaceChildren(createProductGridSkeleton(4));

        const products = await getProducts();

        productGrid.replaceChildren();

        selectFeaturedProducts(products).forEach((product) => {
            const card = createProductCard(product);
            productGrid.append(card);
        });

        const categories = getProductCategories(products);
        categoryGrid.replaceChildren();
        categories.forEach((category) => {
            categoryGrid.append(createCategoryCard(category));
        });
        categoriesSection.hidden = categories.length === 0;

        const productsById = new Map(
            products.map((product) => [Number(product.id), product]),
        );
        const recentlyViewedProducts = getRecentlyViewedProductIds()
            .map((id) => productsById.get(id))
            .filter(Boolean);

        recentlyViewedGrid.replaceChildren();
        recentlyViewedProducts.forEach((product) => {
            recentlyViewedGrid.append(createProductCard(product));
        });
        recentlyViewedSection.hidden = recentlyViewedProducts.length === 0;

    } catch (error) {
        console.error("Home Page Error:", error);

        errorCopy.textContent =
            "Unable to load products. Please try again.";

        errorMessage.hidden = false;

    } finally {
        loading.hidden = true;
        loading.replaceChildren();
    }
}
