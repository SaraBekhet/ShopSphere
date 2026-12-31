
import { getState, updateState } from "../../state/app-state.js";
import { cacheProductSnapshot } from "../../services/product.service.js";

function getCart() {
    const cart = getState().cart;

    if (!Array.isArray(cart)) return [];

    return cart
        .filter(item =>
            Number.isInteger(item.productId) &&
            item.productId > 0 &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
        )
        .map(item => ({
            productId: item.productId,
            quantity: item.quantity
        }));
}

export function getCartItems() {
    return getCart();
}

export function getCartCount() {
    return getCart().reduce(
        (total, item) => total + item.quantity,
        0
    );
}

export function isInCart(productId) {
    return getCart().some(
        item => item.productId === Number(productId)
    );
}

export function addToCart(product, quantity = 1) {
    if (!product || !Number.isInteger(Number(product.id)) ||
        Number(product.id) <= 0) {
        return {
            success: false,
            message: "Invalid product."
        };
    }

    const qty = Number(quantity);

    if (!Number.isInteger(qty) || qty <= 0) {
        return {
            success: false,
            message: "Invalid quantity."
        };
    }

    const stock = Number(product.stock);

if (!Number.isInteger(stock) || stock < 0) {
    return {
        success: false,
        message: "Invalid stock information."
    };
}

if (stock === 0) {
    return {
        success: false,
        message: "Product is out of stock."
    };
}

    const cart = getCart();
    const productId = Number(product.id);

    const existingItem = cart.find(
        item => item.productId === productId
    );

    const currentQuantity = existingItem?.quantity || 0;

    if (currentQuantity + qty > stock) {
        return {
            success: false,
            message: `Only ${product.stock} items are available.`
        };
    }

    if (existingItem) {
        existingItem.quantity += qty;
    } else {
        cart.push({
            productId,
            quantity: qty
        });
    }

    cacheProductSnapshot(product);
    updateState("cart", cart);

    return {
        success: true,
        message: "Product added to cart."
    };
}

export function updateCartQuantity(productId, quantity, stock) {
    const id = Number(productId);
    const qty = Number(quantity);
    const availableStock = Number(stock);

    if (!Number.isInteger(id) || id <= 0) {
        return {
            success: false,
            message: "Invalid product ID."
        };
    }

    if (!Number.isInteger(qty) || qty <= 0) {
        return {
            success: false,
            message: "Invalid quantity."
        };
    }

    if (!Number.isInteger(availableStock) || availableStock < 0) {
        return {
            success: false,
            message: "Invalid stock information."
        };
    }

    if (qty > availableStock) {
        return {
            success: false,
            message: `Only ${availableStock} items are available.`
        };
    }

    const cart = getCart();


    const item = cart.find(
        item => item.productId === id
    );

    if (!item) {
        return {
            success: false,
            message: "Product not found in cart."
        };
    }

    item.quantity = qty;

    updateState("cart", cart);

    return { success: true };
}

export function removeFromCart(productId) {
    const id = Number(productId);

    const cart = getCart().filter(
        item => item.productId !== id
    );

    updateState("cart", cart);

    return { success: true };
}

export function clearCart() {
    updateState("cart", []);
}
