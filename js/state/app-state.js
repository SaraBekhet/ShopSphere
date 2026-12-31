
import {
    getStorage,
    setStorage,
    STORAGE_KEYS
} from "../services/storage.service.js";

function validateCart(value) {
    if (!Array.isArray(value)) return [];

    const seen = new Set();
    return value
        .filter((item) =>
            item &&
            typeof item === "object" &&
            Number.isInteger(item.productId) &&
            item.productId > 0 &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0,
        )
        .filter((item) => {
            if (seen.has(item.productId)) return false;
            seen.add(item.productId);
            return true;
        })
        .map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
        }));
}

function validateIdList(value) {
    if (!Array.isArray(value)) return [];

    return [...new Set(
        value
            .filter((id) => Number.isInteger(id) && id > 0),
    )];
}

function validateTheme(value) {
    return value === "dark" || value === "light"
        ? value
        : "dark";
}

const initialState = {
    cart: validateCart(getStorage(STORAGE_KEYS.CART, [])),
    wishlist: validateIdList(getStorage(STORAGE_KEYS.WISHLIST, [])),
    comparison: validateIdList(getStorage(STORAGE_KEYS.COMPARISON, [])),
    theme: validateTheme(getStorage(STORAGE_KEYS.THEME, "dark")),
};

const state = {
    ...initialState
};

const listeners = new Set();

export function getState() {
    return { ...state };
}

export function updateState(key, value) {
    if (!(key in state)) {
        console.error(`Unknown state key: ${key}`);
        return;
    }

    state[key] = value;

    const storageKey = {
        cart: STORAGE_KEYS.CART,
        wishlist: STORAGE_KEYS.WISHLIST,
        comparison: STORAGE_KEYS.COMPARISON,
        theme: STORAGE_KEYS.THEME
    }[key];

    const saved = setStorage(storageKey, value);

    if (!saved) {
        console.warn(`Could not persist ${key}`);
    }

    listeners.forEach(listener => listener(getState()));
}

export function subscribe(listener) {
    listeners.add(listener);

    return () => listeners.delete(listener);
}
