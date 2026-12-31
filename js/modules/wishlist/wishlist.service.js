
import { getState, updateState } from "../../state/app-state.js";

function getWishlist() {
    const wishlist = getState().wishlist;

    if (!Array.isArray(wishlist)) return [];

    return [...new Set(
        wishlist.filter(id =>
            Number.isInteger(id) && id > 0
        )
    )];
}

export function getWishlistItems() {
    return getWishlist();
}

export function isInWishlist(productId) {
    return getWishlist().includes(Number(productId));
}

export function addToWishlist(productId) {
    const id = Number(productId);

    if (!Number.isInteger(id) || id <= 0) {
        return { success: false, message: "Invalid product ID." };
    }

    const wishlist = getWishlist();

    if (wishlist.includes(id)) {
        return { success: false, message: "Product already exists in wishlist." };
    }

    wishlist.push(id);
    updateState("wishlist", wishlist);

    return { success: true, message: "Product added to wishlist." };
}

export function removeFromWishlist(productId) {
    const id = Number(productId);

    const wishlist = getWishlist().filter(
        item => item !== id
    );

    updateState("wishlist", wishlist);

    return { success: true };
}

export function clearWishlist() {
    updateState("wishlist", []);
}
