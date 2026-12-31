
const STORAGE_KEYS = {
    CART: "shopsphere_cart",
    WISHLIST: "shopsphere_wishlist",
    COMPARISON: "shopsphere_comparison",
    THEME: "shopsphere_theme",
    ORDERS: "shopsphere_orders",
    CHECKOUT: "shopsphere_checkout",
    PRODUCT_CACHE: "shopsphere_product_cache",
    RECENTLY_VIEWED: "shopsphere_recently_viewed",
    NEWSLETTER_SUBSCRIPTIONS: "shopsphere_newsletter_subscriptions",
    VERSION: "shopsphere_version"
};

export function getStorage(key, fallback = null) {
    return getStorageWithStatus(key, fallback).value;
}

export function getStorageWithStatus(key, fallback = null) {
    if (typeof key !== "string" || !key) {
        return {
            value: fallback,
            ok: false,
            parseError: true,
        };
    }

    try {
        const data = localStorage.getItem(key);

        if (data === null) {
            return {
                value: fallback,
                ok: true,
                parseError: false,
            };
        }

        return {
            value: JSON.parse(data),
            ok: true,
            parseError: false,
        };
    } catch (error) {
        console.error(`Storage read error: ${key}`, error);
        return {
            value: fallback,
            ok: false,
            parseError: error instanceof SyntaxError,
        };
    }
}

export function setStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error(`Storage write error: ${key}`, error);
        return false;
    }
}

export function removeStorage(key) {
    try {
        localStorage.removeItem(key);
        return true;
    } catch (error) {
        console.error(`Storage removal error: ${key}`, error);
        return false;
    }
}

export { STORAGE_KEYS };
