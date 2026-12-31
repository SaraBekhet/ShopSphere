function createSkeletonElement(className) {
  const element = document.createElement("div");
  element.className = `skeleton-block ${className}`;
  element.setAttribute("aria-hidden", "true");
  return element;
}

export function createProductGridSkeleton(count = 4) {
  const grid = document.createElement("div");
  grid.className = "product-grid skeleton-product-grid";
  grid.setAttribute("aria-hidden", "true");

  for (let index = 0; index < count; index++) {
    const card = document.createElement("article");
    card.className = "product-card skeleton-product-card";

    const image = createSkeletonElement("skeleton-product-image");
    const content = document.createElement("div");
    content.className = "product-card-content";

    content.append(
      createSkeletonElement("skeleton-line skeleton-category"),
      createSkeletonElement("skeleton-line skeleton-title"),
      createSkeletonElement("skeleton-line skeleton-rating"),
      createSkeletonElement("skeleton-line skeleton-price"),
      createSkeletonElement("skeleton-button"),
    );

    card.append(image, content);
    grid.append(card);
  }

  return grid;
}

export function createProductDetailsSkeleton() {
  const layout = document.createElement("div");
  layout.className = "product-details-layout skeleton-details-layout";
  layout.setAttribute("aria-hidden", "true");

  const gallery = document.createElement("div");
  gallery.append(
    createSkeletonElement("skeleton-detail-image"),
    createSkeletonElement("skeleton-detail-thumbnails"),
  );

  const information = document.createElement("div");
  information.className = "skeleton-detail-information";
  information.append(
    createSkeletonElement("skeleton-line skeleton-category"),
    createSkeletonElement("skeleton-line skeleton-detail-title"),
    createSkeletonElement("skeleton-line skeleton-detail-description"),
    createSkeletonElement("skeleton-line skeleton-detail-description"),
    createSkeletonElement("skeleton-line skeleton-detail-price"),
    createSkeletonElement("skeleton-detail-actions"),
  );

  layout.append(gallery, information);
  return layout;
}

export function createCartSkeleton(count = 3) {
  const layout = document.createElement("div");
  layout.className = "cart-layout skeleton-cart-layout";
  layout.setAttribute("aria-hidden", "true");

  const items = document.createElement("div");
  items.className = "cart-items";

  for (let index = 0; index < count; index++) {
    const item = document.createElement("article");
    item.className = "cart-item skeleton-cart-item";
    item.append(
      createSkeletonElement("skeleton-cart-image"),
      createSkeletonElement("skeleton-cart-info"),
      createSkeletonElement("skeleton-cart-total"),
    );
    items.append(item);
  }

  const summary = createSkeletonElement("skeleton-cart-summary");
  layout.append(items, summary);
  return layout;
}

export function createComparisonSkeleton(columnCount = 3) {
  const wrapper = document.createElement("div");
  wrapper.className = "comparison-table-wrapper skeleton-comparison-wrapper";
  wrapper.setAttribute("aria-hidden", "true");

  const table = document.createElement("div");
  table.className = "skeleton-comparison-table";

  for (let rowIndex = 0; rowIndex < 5; rowIndex++) {
    const row = document.createElement("div");
    row.className = "skeleton-comparison-row";
    row.style.gridTemplateColumns =
      `150px repeat(${columnCount}, minmax(180px, 1fr))`;

    for (let columnIndex = 0; columnIndex <= columnCount; columnIndex++) {
      row.append(
        createSkeletonElement(
          columnIndex === 0
            ? "skeleton-comparison-label"
            : "skeleton-comparison-cell",
        ),
      );
    }

    table.append(row);
  }

  wrapper.append(table);
  return wrapper;
}

export function createCheckoutSkeleton() {
  const layout = document.createElement("div");
  layout.className = "checkout-layout skeleton-checkout-layout";
  layout.setAttribute("aria-hidden", "true");

  const form = createSkeletonElement("skeleton-checkout-form");
  const summary = createSkeletonElement("skeleton-checkout-summary");
  layout.append(form, summary);
  return layout;
}
