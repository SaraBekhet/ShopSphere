<div align="center">

# ShopSphere

A static, responsive electronics storefront built with vanilla HTML, CSS, Bootstrap 5, JavaScript ES modules, DummyJSON, and browser LocalStorage.

</div>

## Overview

ShopSphere is a portfolio-ready multi-page storefront for browsing electronics and everyday technology products. It includes product discovery, product details, Quick View, cart, wishlist, comparison, checkout, coupon, order history, and recently viewed features.

The project is entirely frontend-based. It has no backend, database, real authentication, or real payment processing.

## Main Features

- Responsive homepage with hero, category cards, featured products, promotional content, newsletter, and recently viewed products
- Product search, category, price, rating, popularity, and name sorting
- Product details, related products, recently viewed tracking, and a reusable Quick View modal
- Cart quantity controls and stock validation
- Wishlist with add, remove, clear, and move-to-cart behavior
- Comparison with a five-product limit and differences-only mode
- Checkout drafts, form validation, coupon support, and demo order creation
- Order history, order details, order confirmation, and Pending-order cancellation
- Persistent dark/light themes
- Loading, empty, error, unavailable-product, toast, and back-to-top states
- Responsive layouts from mobile through large desktop widths

## Technologies

- HTML5
- CSS3 with custom properties
- Bootstrap 5
- Bootstrap Icons
- Vanilla JavaScript ES6+
- JavaScript ES modules
- DummyJSON
- Browser LocalStorage

## Screenshots

### Homepage

![ShopSphere homepage - dark mode](./screenshots/01-homepage-dark.png)

![ShopSphere homepage - light mode](./screenshots/02-homepage-light.png)

### Products and Product Details

![Products page](./screenshots/03-products-page.png)

![Product details](./screenshots/04-product-details.png)

![Product Quick View](./screenshots/05-product-quick-view.png)

### Cart and Wishlist

![Cart with products](./screenshots/06-cart-products.png)

![Wishlist with products](./screenshots/07-wishlist-products.png)

### Comparison and Checkout

![Product comparison](./screenshots/08-comparison-products.png)

![Checkout page](./screenshots/09-checkout-page.png)

### Orders

![Orders history](./screenshots/10-orders-history.png)

![Order details](./screenshots/11-order-details.png)

![Order confirmation](./screenshots/12-order-confirmation.png)

## Project Structure

```text
index.html
pages/
  products.html
  product-details.html
  cart.html
  wishlist.html
  comparison.html
  checkout.html
  orders.html
  order-details.html
  order-confirmation.html
css/
  main.css
  layout.css
  components.css
  variables.css
  components/
  pages/
  themes/
js/
  components/
  config/
  modules/
  pages/
  services/
  state/
  utils/
screenshots/
assets/
README.md
```

## Installation and Local Run

No build system or package installation is required.

1. Clone or download the project.
2. Open a terminal in the project root.
3. Start a local HTTP server:

```bash
python -m http.server 5500
```

4. Open `http://localhost:5500/`.

Serve the project through HTTP; `file://` is not supported for ES-module routes.

## API Integration and Fallback

ShopSphere gets product data from DummyJSON:

- API base: `https://dummyjson.com`
- Product list: `/products?limit=0`
- Product details: `/products/{id}`
- Related products: `/products/category/{category}?limit=5`

API access is centralized in `js/services/api.service.js` and `js/services/product.service.js`. Product records are normalized and validated before route rendering.

The product cache:

- Stores normalized product snapshots in `shopsphere_product_cache`
- Uses a short-lived in-memory cache
- Deduplicates simultaneous product requests
- Falls back to valid cached product records after API failure
- Expires persistent cache entries after 24 hours
- Limits the persistent cache to 100 valid products

Corrupted cache JSON is handled safely and does not remove unrelated LocalStorage data.

## LocalStorage Persistence

ShopSphere uses these existing keys:

| Key | Data |
| --- | --- |
| `shopsphere_cart` | Cart product IDs and quantities |
| `shopsphere_wishlist` | Wishlist product IDs |
| `shopsphere_comparison` | Comparison product IDs |
| `shopsphere_theme` | Selected dark/light theme |
| `shopsphere_orders` | Demo order history |
| `shopsphere_checkout` | Checkout draft and coupon |
| `shopsphere_product_cache` | Cached product snapshots |
| `shopsphere_recently_viewed` | Recently viewed product IDs |
| `shopsphere_newsletter_subscriptions` | Demo newsletter email addresses |
| `shopsphere_version` | Storage version marker |

LocalStorage is browser-local and user-editable. Stored values are validated before use where supported. Invalid values do not affect unrelated storage keys.

## Themes

Dark mode is the default theme. Theme preference is stored in `shopsphere_theme` and applied across routes using shared CSS variables.

## Cart, Wishlist, Comparison, Checkout, and Orders

### Cart

- Quantity changes are restricted by available stock.
- Unavailable products remain in the cart as an explicit unavailable item.
- Checkout is blocked while unavailable products remain.

### Wishlist

- Duplicate wishlist entries are prevented.
- Products can be removed or moved to the cart.

### Comparison

- Maximum of five products.
- Duplicate entries are prevented.
- Differences-only mode hides matching specification rows.
- The mobile table uses horizontal scrolling and a sticky specification column.

### Checkout

- Customer name, email, phone, address, city, governorate, and payment method are validated.
- Checkout drafts persist locally.
- Coupon codes are normalized and revalidated.
- Order submission is guarded against duplicate submission.

### Orders

- Orders retain product snapshots and totals.
- Pending orders can be cancelled.
- Cancelled orders cannot be cancelled again.
- Order history, details, and confirmation use the browser-local order record.

## Demo Coupons

- `SHOP10`: 10%
- `SAVE15`: 15%
- `WELCOME5`: 5%

Coupon values are applied after product discounts. Coupons are frontend demo rules; they do not represent real promotions or external coupon services.

## Accessibility and Responsive Design

- Semantic page structure and route headings
- Accessible labels and form feedback
- Quick View dialog semantics, focus trapping, Escape closing, and focus restoration
- Comparison table column and row headers
- Keyboard-operable controls and visible focus styles
- 44px preferred touch sizing for small interactive controls
- Responsive layouts at 375px, 430px, 768px, 1024px, 1440px, and 1920px
- Dark/light theme support

These are implementation improvements, not a claim of complete WCAG conformance or automated accessibility certification.

## Known Limitations

- No backend or database.
- No real authentication or customer accounts.
- No real payment processing.
- Checkout and orders are browser-local demonstrations.
- Newsletter subscriptions are stored locally and do not send email.
- DummyJSON availability and network connectivity affect live product data.
- External Bootstrap, Bootstrap Icons, and product image URLs require network access.
- LocalStorage can be inspected or modified by the user.
- No automated test, lint, or CI setup is included.

## Future Improvements

- Optional backend/API integration
- Real authentication and account persistence
- Real payment-provider integration
- Actual newsletter provider integration
- Server-side inventory validation
- Automated unit, integration, and browser testing
- Additional image optimization and local assets
