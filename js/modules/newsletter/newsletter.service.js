import {
    getStorage,
    setStorage,
    STORAGE_KEYS
} from "../../services/storage.service.js";

function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
}

function getSubscriptions() {
    const subscriptions = getStorage(
        STORAGE_KEYS.NEWSLETTER_SUBSCRIPTIONS,
        [],
    );

    if (!Array.isArray(subscriptions)) return [];

    return [...new Set(
        subscriptions
            .map(normalizeEmail)
            .filter(Boolean),
    )];
}

export function validateNewsletterEmail(email) {
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
        return {
            valid: false,
            normalizedEmail,
            message: "Please enter your email address.",
        };
    }

    if (normalizedEmail.length > 254) {
        return {
            valid: false,
            normalizedEmail,
            message: "Please enter a shorter email address.",
        };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return {
            valid: false,
            normalizedEmail,
            message: "Please enter a valid email address.",
        };
    }

    return {
        valid: true,
        normalizedEmail,
        message: "",
    };
}

export function subscribeToNewsletter(email) {
    const validation = validateNewsletterEmail(email);
    if (!validation.valid) {
        return { success: false, ...validation };
    }

    const subscriptions = getSubscriptions();
    if (subscriptions.includes(validation.normalizedEmail)) {
        return {
            success: false,
            duplicate: true,
            ...validation,
            message: "This email is already subscribed.",
        };
    }

    subscriptions.push(validation.normalizedEmail);
    const saved = setStorage(
        STORAGE_KEYS.NEWSLETTER_SUBSCRIPTIONS,
        subscriptions,
    );

    if (!saved) {
        return {
            success: false,
            ...validation,
            message: "Your subscription could not be saved. Please try again.",
        };
    }

    return {
        success: true,
        duplicate: false,
        ...validation,
        message: "You're subscribed to ShopSphere updates.",
    };
}

export function isNewsletterEmailSubscribed(email) {
    const normalizedEmail = normalizeEmail(email);
    return getSubscriptions().includes(normalizedEmail);
}
