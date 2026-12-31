
import { renderNavbar } from "./components/navbar.js";
import { renderFooter } from "./components/footer.js";


import {
    initializeTheme,
    toggleTheme
} from "./modules/theme/theme.service.js";

import { initializeHomePage } from "./pages/home.page.js";
import { initializeBackToTop } from "./components/back-to-top.js";
import { showToast } from "./components/toast.js";
import {
    subscribeToNewsletter,
    validateNewsletterEmail
} from "./modules/newsletter/newsletter.service.js";

const app = document.querySelector("#app");

function renderApp() {
    app.innerHTML = `
        ${renderNavbar()}

        <main class="home-page">

            <section class="home-hero container-custom" aria-labelledby="homeHeroHeading">
                <div class="home-hero-copy">
                    <span class="section-subtitle">TECH FOR EVERY DAY</span>
                    <h1 id="homeHeroHeading">Everyday tech, <span>elevated.</span></h1>
                    <p>
                        Find thoughtful essentials, audio favorites, and devices
                        that make more of every day.
                    </p>
                    <div class="home-hero-actions">
                        <a href="./pages/products.html" class="btn btn-primary">
                            Shop all products
                            <i class="bi bi-arrow-right" aria-hidden="true"></i>
                        </a>
                        <a href="#featuredProducts" class="btn btn-outline-secondary">
                            Explore featured
                        </a>
                    </div>
                </div>

                <div class="home-hero-art" aria-hidden="true">
                    <div class="hero-art-orbit hero-art-orbit-one"></div>
                    <div class="hero-art-orbit hero-art-orbit-two"></div>
                    <div class="hero-art-glow"></div>
                    <div class="hero-art-device">
                        <i class="bi bi-headphones"></i>
                    </div>
                    <div class="hero-art-badge">
                        <i class="bi bi-stars"></i>
                        <span>Find your next favorite</span>
                    </div>
                    <i class="bi bi-sparkle hero-art-sparkle"></i>
                </div>
            </section>

            <section
                id="categoriesSection"
                class="container-custom home-section home-categories"
                aria-labelledby="categoriesHeading"
                hidden
            >
                <div class="home-section-heading">
                    <div>
                        <span class="section-subtitle">BROWSE YOUR WAY</span>
                        <h2 id="categoriesHeading">Shop by category</h2>
                        <p>Explore the collections available in our catalog.</p>
                    </div>
                </div>
                <div id="categoryGrid" class="home-category-grid"></div>
            </section>

            <section
                id="featuredProducts"
                class="container-custom home-section home-featured"
                aria-labelledby="featuredHeading"
            >
                <div class="home-section-heading">
                    <div>
                        <span class="section-subtitle">A FEW GOOD FINDS</span>
                        <h2 id="featuredHeading">Featured products</h2>
                        <p>Standout picks from the ShopSphere collection.</p>
                    </div>
                    <a href="./pages/products.html" class="home-section-link">
                        View all products
                        <i class="bi bi-arrow-right" aria-hidden="true"></i>
                    </a>
                </div>

                <div
                    id="productsLoading"
                    class="products-loading home-products-loading"
                    role="status"
                    aria-live="polite"
                    hidden
                >
                    <div class="spinner-border text-primary"></div>
                    <p>Loading featured products...</p>
                </div>

                <div id="productsError" class="products-error home-products-error" role="alert" hidden>
                    <p id="productsErrorMessage">Unable to load products right now.</p>
                    <button id="retryProducts" class="btn btn-outline-secondary" type="button">
                        Try again
                    </button>
                </div>

                <div id="productGrid" class="product-grid"></div>
            </section>

            <section class="container-custom home-promo" aria-labelledby="promoHeading">
                <div class="home-promo-copy">
                    <span class="home-promo-eyebrow">A LITTLE INSPIRATION</span>
                    <h2 id="promoHeading">Your next favorite tech is waiting.</h2>
                    <p>Take a look around and find something made for your everyday.</p>
                </div>
                <a href="./pages/products.html" class="btn btn-light">
                    Explore the collection
                    <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
                </a>
            </section>

            <section
                class="container-custom home-newsletter"
                aria-labelledby="newsletterHeading"
            >
                <div class="home-newsletter-copy">
                    <span class="home-newsletter-eyebrow">STAY IN THE LOOP</span>
                    <h2 id="newsletterHeading">Discover new tech picks</h2>
                    <p>
                        Join the demo newsletter list for occasional ShopSphere updates.
                    </p>
                </div>

                <form id="newsletterForm" class="home-newsletter-form" novalidate>
                    <label for="newsletterEmail">Email address</label>
                    <div class="home-newsletter-controls">
                        <input
                            id="newsletterEmail"
                            name="email"
                            type="email"
                            autocomplete="email"
                            inputmode="email"
                            maxlength="254"
                            placeholder="you@example.com"
                            aria-describedby="newsletterFeedback"
                            required
                        >
                        <button class="btn btn-primary" type="submit">
                            Subscribe
                        </button>
                    </div>
                    <p
                        id="newsletterFeedback"
                        class="home-newsletter-feedback"
                        role="status"
                        aria-live="polite"
                    ></p>
                </form>
            </section>

            <section
                id="recentlyViewedSection"
                class="container-custom home-section recently-viewed-section"
                aria-labelledby="recentlyViewedHeading"
                hidden
            >
                <div class="home-section-heading">
                    <div>
                        <span class="section-subtitle">PICK UP WHERE YOU LEFT OFF</span>
                        <h2 id="recentlyViewedHeading">Recently viewed</h2>
                    </div>
                </div>
                <div id="recentlyViewedGrid" class="product-grid"></div>
            </section>

        </main>

        ${renderFooter()}
    `;

    initializeTheme();

    document
        .querySelector("#themeToggle")
        .addEventListener("click", toggleTheme);

    document
        .querySelector("#retryProducts")
        .addEventListener("click", initializeHomePage);

    const newsletterForm = document.querySelector("#newsletterForm");
    const newsletterEmail = document.querySelector("#newsletterEmail");
    const newsletterFeedback =
        document.querySelector("#newsletterFeedback");

    newsletterEmail.addEventListener("input", () => {
        newsletterEmail.removeAttribute("aria-invalid");
        newsletterFeedback.textContent = "";
        newsletterFeedback.className =
            "home-newsletter-feedback";
    });

    newsletterForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const validation = validateNewsletterEmail(
            newsletterEmail.value,
        );
        if (!validation.valid) {
            newsletterEmail.setAttribute("aria-invalid", "true");
            newsletterFeedback.textContent = validation.message;
            newsletterFeedback.className =
                "home-newsletter-feedback is-error";
            newsletterEmail.focus();
            showToast(validation.message, "error");
            return;
        }

        const result = subscribeToNewsletter(validation.normalizedEmail);
        if (!result.success) {
            newsletterEmail.setAttribute("aria-invalid", "true");
            newsletterFeedback.textContent = result.message;
            newsletterFeedback.className =
                "home-newsletter-feedback " +
                (result.duplicate ? "is-warning" : "is-error");
            showToast(
                result.message,
                result.duplicate ? "warning" : "error",
            );
            return;
        }

        newsletterEmail.removeAttribute("aria-invalid");
        newsletterEmail.value = "";
        newsletterFeedback.textContent = result.message;
        newsletterFeedback.className =
            "home-newsletter-feedback is-success";
        showToast(result.message, "success");
    });

    initializeHomePage();
}

renderApp();
initializeBackToTop();
