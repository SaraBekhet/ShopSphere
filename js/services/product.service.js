import { getData } from "./api.service.js";
import { API_ENDPOINTS } from "../config/constants.js";
import {
  getStorage,
  getStorageWithStatus,
  setStorage,
  STORAGE_KEYS,
} from "./storage.service.js";

const MAX_RECENTLY_VIEWED = 8;
const MEMORY_CACHE_TTL_MS = 30000;
const PRODUCT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_PRODUCT_CACHE_ENTRIES = 100;
const productMemoryCache = new Map();
const productRequests = new Map();
let productsMemoryCache = null;
let productsMemoryExpiresAt = 0;
const relatedRequests = new Map();
const relatedMemoryCache = new Map();

export function getRecentlyViewedProductIds() {
  const savedIds = getStorage(STORAGE_KEYS.RECENTLY_VIEWED, []);
  if (!Array.isArray(savedIds)) return [];

  const uniqueIds = [];
  const seenIds = new Set();

  savedIds.forEach((value) => {
    const id = Number(value);
    if (Number.isInteger(id) && id > 0 && !seenIds.has(id)) {
      seenIds.add(id);
      uniqueIds.push(id);
    }
  });

  return uniqueIds.slice(0, MAX_RECENTLY_VIEWED);
}

export function trackRecentlyViewedProduct(productId) {
  const id = Number(productId);
  if (!Number.isInteger(id) || id <= 0) return false;

  const recentIds = getRecentlyViewedProductIds().filter(
    (recentId) => recentId !== id,
  );
  return setStorage(
    STORAGE_KEYS.RECENTLY_VIEWED,
    [id, ...recentIds].slice(0, MAX_RECENTLY_VIEWED),
  );
}

function getProductCache() {
  const result = getStorageWithStatus(
    STORAGE_KEYS.PRODUCT_CACHE,
    {},
  );

  if (!result.ok || result.value === null ||
      typeof result.value !== "object" ||
      Array.isArray(result.value)) {
    if (result.parseError) {
      console.warn("Corrupted product cache JSON will be ignored.");
    }
    return {};
  }

  const validCache = {};
  let changed = false;
  const now = Date.now();
  const cacheEntries = Object.entries(result.value);

  cacheEntries.forEach(([key, value]) => {
    const normalized = normalizeProduct(value);
    if (!normalized) {
      changed = true;
      return;
    }

    const cachedAt =
      typeof value.cachedAt === "number"
        ? value.cachedAt
        : null;
    if (cachedAt !== null &&
        (cachedAt > now ||
          now - cachedAt > PRODUCT_CACHE_TTL_MS)) {
      changed = true;
      return;
    }

    const cacheKey = String(normalized.id);
    validCache[cacheKey] = {
      ...normalized,
      ...(cachedAt !== null ? { cachedAt } : {}),
    };
  });

  if (Object.keys(validCache).length > MAX_PRODUCT_CACHE_ENTRIES) {
    const newestEntries = Object.entries(validCache)
      .sort(([, a], [, b]) =>
        (Number(b.cachedAt) || 0) -
        (Number(a.cachedAt) || 0),
      )
      .slice(0, MAX_PRODUCT_CACHE_ENTRIES);
    Object.keys(validCache).forEach((key) => {
      delete validCache[key];
    });
    newestEntries.forEach(([key, value]) => {
      validCache[key] = value;
    });
    changed = true;
  }

  if (cacheEntries.length !== Object.keys(validCache).length &&
      changed) {
    setStorage(STORAGE_KEYS.PRODUCT_CACHE, validCache);
  }

  return validCache;
}

function cacheProduct(product) {
  if (!product || !Number.isInteger(Number(product.id))) return false;

  const cache = getProductCache();
  cache[String(product.id)] = {
    ...product,
    cachedAt: Date.now(),
  };
  return setStorage(STORAGE_KEYS.PRODUCT_CACHE, cache);
}

export function cacheProductSnapshot(product) {
  if (!product) return;

  const normalizedProduct = normalizeProduct(product);
  if (normalizedProduct) {
    cacheProduct(normalizedProduct);
  }
}

function getCachedProduct(id) {
  const cache = getProductCache();
  const cachedProduct = cache[String(id)];
  return cachedProduct ? normalizeProduct(cachedProduct) : null;
}

function normalizeInteger(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) && Number.isInteger(value)
      ? value
      : null;
  }

  if (typeof value === "string" && value.trim()) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) &&
      Number.isInteger(numericValue)
      ? numericValue
      : null;
  }

  return null;
}

function normalizeNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string" && value.trim()) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : null;
  }

  return null;
}

function normalizeText(value, fallback = "") {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : fallback;
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeReviews(value) {
  if (!Array.isArray(value)) return [];

  return value
    .filter((review) => review && typeof review === "object")
    .map((review) => {
      const normalizedReview = { ...review };
      const rating = normalizeNumber(review.rating);

      if (rating !== null && rating >= 0 && rating <= 5) {
        normalizedReview.rating = rating;
      } else {
        delete normalizedReview.rating;
      }

      normalizedReview.comment =
        normalizeText(review.comment, "");
      return normalizedReview;
    });
}

function normalizeDimensions(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const width = normalizeNumber(value.width);
  const height = normalizeNumber(value.height);
  const depth = normalizeNumber(value.depth);

  if ([width, height, depth].some((dimension) =>
    dimension === null || dimension < 0)) {
    return null;
  }

  return { width, height, depth };
}

export function normalizeProduct(product) {
  if (!product || typeof product !== "object" || Array.isArray(product)) {
    return null;
  }

  const id = normalizeInteger(product.id);
  if (id === null || id <= 0) return null;

  const title = normalizeText(product.title);
  if (!title) return null;

  const price = normalizeNumber(product.price);
  if (price === null || price < 0) return null;

  let stock = null;
  if (product.stock !== null && product.stock !== undefined) {
    const normalizedStock = normalizeInteger(product.stock);
    if (normalizedStock === null || normalizedStock < 0) {
      return null;
    }
    stock = normalizedStock;
  }

  let rating = null;
  if (product.rating !== null && product.rating !== undefined) {
    const normalizedRating = normalizeNumber(product.rating);
    if (normalizedRating !== null &&
        normalizedRating >= 0 &&
        normalizedRating <= 5) {
      rating = normalizedRating;
    }
  }

  const rawDiscount = normalizeNumber(product.discountPercentage);
  const discountPercentage =
    rawDiscount !== null
      ? Math.min(100, Math.max(0, rawDiscount))
      : 0;

  const weight = normalizeNumber(product.weight);

  return {
    id,
    title,
    description: normalizeText(product.description),
    category: normalizeText(product.category, "Unknown"),
    price,
    discountPercentage,
    rating,
    stock,
    thumbnail: normalizeText(product.thumbnail),
    images: normalizeStringArray(product.images),
    brand: normalizeText(product.brand, "Unknown"),
    sku: normalizeText(product.sku, "N/A"),
    weight: weight !== null && weight >= 0 ? weight : null,
    warrantyInformation:
      normalizeText(product.warrantyInformation),
    shippingInformation:
      normalizeText(product.shippingInformation),
    returnPolicy: normalizeText(product.returnPolicy),
    availabilityStatus:
      normalizeText(product.availabilityStatus),
    reviews: normalizeReviews(product.reviews),
    dimensions: normalizeDimensions(product.dimensions),
  };
}

export async function getProducts() {
  if (productsMemoryCache &&
      Date.now() < productsMemoryExpiresAt) {
    return productsMemoryCache;
  }

  try {
    const data = await getData(`${API_ENDPOINTS.PRODUCTS}?limit=0`);

    if (!Array.isArray(data.products)) {
      throw new Error("Invalid products response");
    }

    const products = data.products
      .map(normalizeProduct)
      .filter((product) => product !== null);
    products.forEach(cacheProduct);
    productsMemoryCache = products;
    productsMemoryExpiresAt = Date.now() + MEMORY_CACHE_TTL_MS;
    products.forEach((product) => {
      productMemoryCache.set(product.id, {
        product,
        expiresAt: Date.now() + MEMORY_CACHE_TTL_MS,
      });
    });
    return products;
  } catch (error) {
    const cachedProducts = Object.values(getProductCache())
      .map(normalizeProduct)
      .filter((product) => Number.isInteger(product.id));

    if (cachedProducts.length > 0) {
      console.warn("Using cached product data:", error);
      return cachedProducts;
    }

    throw error;
  }
}

export async function getProductById(id) {
  const normalizedId = Number(id);
  if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
    throw new Error("Invalid product ID");
  }

  const memoryEntry = productMemoryCache.get(normalizedId);
  if (memoryEntry && Date.now() < memoryEntry.expiresAt) {
    return memoryEntry.product;
  }

  const pendingRequest = productRequests.get(normalizedId);
  if (pendingRequest) {
    return pendingRequest;
  }

  const request = (async () => {
  try {
    const product = await getData(
      `${API_ENDPOINTS.PRODUCT_BY_ID}${encodeURIComponent(normalizedId)}`,
    );
    const normalizedProduct = normalizeProduct(product);
    if (!normalizedProduct) {
      throw new Error("Invalid product record");
    }
    cacheProduct(normalizedProduct);
    productMemoryCache.set(normalizedId, {
      product: normalizedProduct,
      expiresAt: Date.now() + MEMORY_CACHE_TTL_MS,
    });
    return normalizedProduct;
  } catch (error) {
    const cachedProduct = getCachedProduct(normalizedId);

    if (cachedProduct) {
      console.warn(`Using cached product data for ID ${id}:`, error);
      return cachedProduct;
    }

    throw error;
  }
  })();

  productRequests.set(normalizedId, request);
  try {
    return await request;
  } finally {
    productRequests.delete(normalizedId);
  }
}

export async function getRelatedProducts(category, currentProductId) {
  const normalizedCategory =
    typeof category === "string" ? category.trim() : "";
  const normalizedCurrentId = Number(currentProductId);
  const memoryKey =
    `${normalizedCategory.toLowerCase()}:${normalizedCurrentId}`;
  const memoryEntry = relatedMemoryCache.get(memoryKey);

  if (memoryEntry && Date.now() < memoryEntry.expiresAt) {
    return memoryEntry.products;
  }

  const pendingRequest = relatedRequests.get(memoryKey);
  if (pendingRequest) {
    return pendingRequest;
  }

  const request = (async () => {
  try {
    if (!normalizedCategory) {
      throw new Error("Invalid related product category");
    }

    const data = await getData(
      `/products/category/${encodeURIComponent(normalizedCategory)}?limit=5`,
    );

    if (!Array.isArray(data.products)) {
      throw new Error("Invalid related products response");
    }

    const seenIds = new Set();

    const relatedProducts = data.products
      .map(normalizeProduct)
      .filter((product) => {
        if (
          product === null ||
          product.id === normalizedCurrentId ||
          seenIds.has(product.id)
        ) {
          return false;
        }

        seenIds.add(product.id);
        return true;
      });
    relatedMemoryCache.set(memoryKey, {
      products: relatedProducts,
      expiresAt: Date.now() + MEMORY_CACHE_TTL_MS,
    });
    return relatedProducts;
  } catch (error) {
    const cachedProducts = Object.values(getProductCache())
      .map(normalizeProduct)
      .filter((product) =>
        product !== null &&
        product.id !== normalizedCurrentId &&
        typeof product.category === "string" &&
        product.category.toLowerCase() === normalizedCategory.toLowerCase(),
      );

    const seenIds = new Set();
    const uniqueCachedProducts = cachedProducts.filter((product) => {
      if (seenIds.has(product.id)) return false;
      seenIds.add(product.id);
      return true;
    });

    if (uniqueCachedProducts.length > 0) {
      console.warn("Using cached related products:", error);
      return uniqueCachedProducts;
    }

    throw error;
  }
  })();

  relatedRequests.set(memoryKey, request);
  try {
    return await request;
  } finally {
    relatedRequests.delete(memoryKey);
  }
}
