
import { getState, updateState } from "../../state/app-state.js";

export const COMPARISON_LIMIT = 5;

function getComparison() {
    const comparison = getState().comparison;

    if (!Array.isArray(comparison)) return [];

    return [...new Set(
        comparison.filter(id =>
            Number.isInteger(id) && id > 0
        )
    )].slice(0, COMPARISON_LIMIT);
}

export function getComparisonItems() {
    return getComparison();
}

export function isInComparison(productId) {
    return getComparison().includes(Number(productId));
}

export function addToComparison(productId) {
    const id = Number(productId);

    if (!Number.isInteger(id) || id <= 0) {
        return { success: false, message: "Invalid product ID." };
    }

    const comparison = getComparison();

    if (comparison.includes(id)) {
        return { success: false, message: "Product already added." };
    }

    if (comparison.length >= COMPARISON_LIMIT) {
        return {
            success: false,
            message: `You can compare up to ${COMPARISON_LIMIT} products.`
        };
    }

    comparison.push(id);
    updateState("comparison", comparison);

    return { success: true, message: "Product added to comparison." };
}

export function removeFromComparison(productId) {
    const id = Number(productId);

    const comparison = getComparison().filter(
        item => item !== id
    );

    updateState("comparison", comparison);

    return { success: true };
}

export function clearComparison() {
    updateState("comparison", []);
}
