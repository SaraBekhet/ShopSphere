const currencyFormatter = new Intl.NumberFormat("en-EG", {
  style: "currency",
  currency: "EGP",
  maximumFractionDigits: 2,
});

export function formatCurrency(value) {
  const numericValue = Number(value);
  return currencyFormatter.format(
    Number.isFinite(numericValue) ? Math.max(0, numericValue) : 0,
  );
}

export function getDiscountedPrice(product) {
  const price = Number(product?.price);
  const discountPercentage = Number(product?.discountPercentage) || 0;

  if (!Number.isFinite(price) || price < 0) return 0;

  const safeDiscount = Math.min(100, Math.max(0, discountPercentage));
  return price * (1 - safeDiscount / 100);
}

export function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatFullDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-EG");
}

export function getOrderStatusMeta(status) {
  const normalizedStatus =
    typeof status === "string" ? status.trim().toLowerCase() : "";

  const statuses = {
    pending: {
      label: "Pending",
      className: "status-pending",
    },
    processing: {
      label: "Processing",
      className: "status-processing",
    },
    shipped: {
      label: "Shipped",
      className: "status-shipped",
    },
    delivered: {
      label: "Delivered",
      className: "status-delivered",
    },
    cancelled: {
      label: "Cancelled",
      className: "status-cancelled",
    },
  };

  return statuses[normalizedStatus] || {
    label: "Unknown",
    className: "status-default",
  };
}
