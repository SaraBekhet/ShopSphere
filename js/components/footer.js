
export function renderFooter() {
    const insidePages = window.location.pathname.includes("/pages/");
    const homePath = insidePages ? "../index.html" : "./index.html";
    const productsPath = insidePages ? "./products.html" : "./pages/products.html";
    const comparisonPath = insidePages ? "./comparison.html" : "./pages/comparison.html";
    const wishlistPath = insidePages ? "./wishlist.html" : "./pages/wishlist.html";
    const cartPath = insidePages ? "./cart.html" : "./pages/cart.html";
    const ordersPath = insidePages ? "./orders.html" : "./pages/orders.html";

    return `
        <footer class="shopsphere-footer">
            <div class="container-custom">

                <div class="row g-4">

                    <div class="col-lg-4">
                        <h4 class="footer-brand">
                            <i class="bi bi-bag-check-fill"></i>
                            ShopSphere
                        </h4>

                        <p class="footer-description">
                            Discover the latest electronics and
                            technology products at ShopSphere.
                        </p>
                    </div>

                    <div class="col-lg-2 col-6">
                        <h6>Explore</h6>
                        <ul>
                            <li><a href="${homePath}">Home</a></li>
                            <li><a href="${productsPath}">Products</a></li>
                            <li><a href="${comparisonPath}">Compare</a></li>
                        </ul>
                    </div>

                    <div class="col-lg-2 col-6">
                        <h6>My Account</h6>
                        <ul>
                            <li><a href="${wishlistPath}">Wishlist</a></li>
                            <li><a href="${cartPath}">Cart</a></li>
                            <li><a href="${ordersPath}">Orders</a></li>
                        </ul>
                    </div>

                    <div class="col-lg-4">
                        <h6>Stay Connected</h6>
                        <p class="footer-description">
                            Technology and innovation, all in one place.
                        </p>

                        <div class="footer-socials" aria-hidden="true">
                            <span>
                                <i class="bi bi-facebook" aria-hidden="true"></i>
                            </span>
                            <span>
                                <i class="bi bi-instagram" aria-hidden="true"></i>
                            </span>
                            <span>
                                <i class="bi bi-linkedin" aria-hidden="true"></i>
                            </span>
                        </div>
                    </div>

                </div>

                <div class="footer-bottom">
                    <p>
                        &copy; ${new Date().getFullYear()}
                        ShopSphere. All rights reserved.
                    </p>
                </div>

            </div>
        </footer>
    `;
}
