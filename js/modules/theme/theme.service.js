
import {
    getState,
    updateState
} from "../../state/app-state.js";

export function applyTheme(theme) {
    if (!["dark", "light"].includes(theme)) {
        theme = "dark";
    }

    document.body.dataset.theme = theme;

    const themeIcon = document.querySelector(
        "#themeToggle i"
    );

    const themeButton = document.querySelector(
        "#themeToggle"
    );

    if (themeIcon) {
        themeIcon.className =
            theme === "dark"
                ? "bi bi-sun-fill"
                : "bi bi-moon-fill";
    }

    if (themeButton) {
        themeButton.setAttribute(
            "aria-label",
            theme === "dark"
                ? "Switch to light mode"
                : "Switch to dark mode"
        );
    }
}

export function initializeTheme() {
    applyTheme(getState().theme);
}

export function toggleTheme() {
    const currentTheme = getState().theme;

    const newTheme =
        currentTheme === "dark" ? "light" : "dark";

    updateState("theme", newTheme);
    applyTheme(newTheme);
}
