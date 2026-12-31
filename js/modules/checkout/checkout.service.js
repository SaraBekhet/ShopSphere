import {
  getStorage,
  setStorage,
  removeStorage,
  STORAGE_KEYS,
} from "../../services/storage.service.js";

import { getProductById } from "../../services/product.service.js";

import { getCartItems, clearCart } from "../cart/cart.service.js";

const CURRENCY = "EGP";

export const SUPPORTED_PAYMENT_METHODS = [
  "Cash on Delivery",
  "Card (Demo)",
];

export const SUPPORTED_GOVERNORATES = [
  "Alexandria",
  "Cairo",
  "Giza",
  "Qalyubia",
  "Beheira",
  "Monufia",
  "Gharbia",
  "Dakahlia",
  "Damietta",
  "Port Said",
  "Ismailia",
  "Suez",
  "Sharqia",
  "Kafr El Sheikh",
  "Faiyum",
  "Beni Suef",
  "Minya",
  "Asyut",
  "Sohag",
  "Qena",
  "Luxor",
  "Aswan",
  "Red Sea",
  "New Valley",
  "Matrouh",
  "North Sinai",
  "South Sinai",
];

export const SUPPORTED_ORDER_STATUSES = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const COUPONS = {
  SHOP10: 10,
  SAVE15: 15,
  WELCOME5: 5,
};

export function validateCoupon(code) {
  const normalizedCode = String(code || "")
    .trim()
    .toUpperCase();

  if (!normalizedCode) {
    return {
      success: false,
      message: "Please enter a coupon code.",
    };
  }

  if (!Object.prototype.hasOwnProperty.call(COUPONS, normalizedCode)) {
    return {
      success: false,
      message: "Invalid coupon code.",
    };
  }

  return {
    success: true,
    code: normalizedCode,
    percentage: COUPONS[normalizedCode],
    message: `${COUPONS[normalizedCode]}% discount applied successfully!`,
  };
}

function generateOrderId() {
  return `ORD-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function isValidNonNegativeNumber(value) {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0;
}

function totalsMatch(actual, expected) {
  return isValidNonNegativeNumber(actual) &&
    Math.abs(actual - expected) <= 0.02;
}

export function validateOrderSnapshot(order) {
  if (!order || typeof order !== "object" || Array.isArray(order)) {
    return { isValid: false, message: "Invalid order record." };
  }

  if (typeof order.id !== "string" ||
      !/^ORD-[A-Za-z0-9_-]+(?:-[A-Za-z0-9_-]+)*$/.test(order.id.trim())) {
    return { isValid: false, message: "Invalid order ID." };
  }

  const createdAt = new Date(order.createdAt);
  if (typeof order.createdAt !== "string" ||
      Number.isNaN(createdAt.getTime())) {
    return { isValid: false, message: "Invalid order date." };
  }

  if (!SUPPORTED_ORDER_STATUSES.includes(order.status)) {
    return { isValid: false, message: "Unsupported order status." };
  }

  if (order.currency !== CURRENCY) {
    return { isValid: false, message: "Unsupported order currency." };
  }

  if (!order.customer || typeof order.customer !== "object") {
    return { isValid: false, message: "Invalid customer snapshot." };
  }

  const customer = order.customer;
  const customerTextFields = [
    "fullName",
    "email",
    "phone",
    "address",
    "city",
    "governorate",
  ];

  for (const field of customerTextFields) {
    if (typeof customer[field] !== "string" ||
        !customer[field].trim()) {
      return {
        isValid: false,
        message: "Incomplete customer snapshot.",
      };
    }
  }

  const checkoutValidation = validateCheckoutData({
    fullName: customer.fullName,
    email: customer.email,
    phone: customer.phone,
    address: customer.address,
    city: customer.city,
    governorate: customer.governorate,
    paymentMethod: order.paymentMethod,
  });
  if (!checkoutValidation.isValid) {
    return {
      isValid: false,
      message: "Invalid checkout snapshot.",
    };
  }

  if (!Array.isArray(order.items) || order.items.length === 0) {
    return { isValid: false, message: "Invalid order items." };
  }

  let expectedSubtotal = 0;
  let expectedDiscount = 0;

  for (const item of order.items) {
    if (!item || typeof item !== "object") {
      return { isValid: false, message: "Invalid order item." };
    }

    const productId = Number(item.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return { isValid: false, message: "Invalid item product ID." };
    }

    if (typeof item.title !== "string" || !item.title.trim()) {
      return { isValid: false, message: "Invalid item title." };
    }

    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      return { isValid: false, message: "Invalid item quantity." };
    }

    if (!isValidNonNegativeNumber(item.originalPrice) ||
        !isValidNonNegativeNumber(item.unitPrice) ||
        !isValidNonNegativeNumber(item.total) ||
        !isValidNonNegativeNumber(item.discountPercentage) ||
        item.discountPercentage > 100) {
      return { isValid: false, message: "Invalid item pricing." };
    }

    const itemSubtotal =
      item.originalPrice * item.quantity;
    const itemDiscount =
      (item.originalPrice - item.unitPrice) * item.quantity;
    const itemTotal =
      itemSubtotal - itemDiscount;

    if (!totalsMatch(item.unitPrice,
      item.originalPrice * (1 - item.discountPercentage / 100)) ||
        !totalsMatch(item.total, itemTotal)) {
      return { isValid: false, message: "Inconsistent item pricing." };
    }

    expectedSubtotal += itemSubtotal;
    expectedDiscount += itemDiscount;
  }

  if (!order.summary || typeof order.summary !== "object") {
    return { isValid: false, message: "Invalid order summary." };
  }

  const summary = order.summary;
  if (!isValidNonNegativeNumber(summary.subtotal) ||
      !isValidNonNegativeNumber(summary.discount) ||
      !isValidNonNegativeNumber(summary.couponDiscount) ||
      !isValidNonNegativeNumber(summary.shipping) ||
      !isValidNonNegativeNumber(summary.total)) {
    return { isValid: false, message: "Invalid order totals." };
  }

  if (!totalsMatch(summary.subtotal, expectedSubtotal) ||
      !totalsMatch(summary.discount, expectedDiscount)) {
    return { isValid: false, message: "Incorrect order totals." };
  }

  let expectedCouponDiscount = 0;
  if (order.coupon !== null && order.coupon !== undefined) {
    if (!order.coupon ||
        typeof order.coupon !== "object") {
      return { isValid: false, message: "Invalid coupon snapshot." };
    }

    const couponResult = validateCoupon(order.coupon.code);
    if (!couponResult.success ||
        couponResult.percentage !== order.coupon.percentage) {
      return { isValid: false, message: "Invalid coupon snapshot." };
    }

    expectedCouponDiscount =
      (expectedSubtotal - expectedDiscount) *
      (couponResult.percentage / 100);
  }

  if (!totalsMatch(summary.couponDiscount, expectedCouponDiscount)) {
    return { isValid: false, message: "Incorrect coupon discount." };
  }

  if (summary.shipping !== 0) {
    return { isValid: false, message: "Unsupported shipping charge." };
  }

  const expectedTotal =
    Math.max(
      0,
      expectedSubtotal - expectedDiscount - expectedCouponDiscount,
    );

  if (!totalsMatch(summary.total, expectedTotal)) {
    return { isValid: false, message: "Incorrect order total." };
  }

  return { isValid: true, message: "" };
}

export function getOrders() {
  const orders = getStorage(STORAGE_KEYS.ORDERS, []);
  if (!Array.isArray(orders)) return [];

  return orders.filter((order) => validateOrderSnapshot(order).isValid);
}

export function getOrderById(orderId) {
  if (typeof orderId !== "string" || !orderId.trim()) return null;
  return getOrders().find((order) => order.id === orderId.trim()) || null;
}

export function cancelOrder(orderId) {
  if (typeof orderId !== "string" || !orderId.trim()) {
    return {
      success: false,
      message: "Invalid order ID.",
    };
  }

  const orders = getStorage(STORAGE_KEYS.ORDERS, []);
  if (!Array.isArray(orders)) {
    return { success: false, message: "Order history is unavailable." };
  }

  const normalizedOrderId = orderId.trim();
  const orderIndex = orders.findIndex(
    (order) =>
      order &&
      typeof order === "object" &&
      order.id === normalizedOrderId,
  );

  if (orderIndex === -1) {
    return {
      success: false,
      message: "Order not found.",
    };
  }

  const order = orders[orderIndex];

  const validation = validateOrderSnapshot(order);
  if (!validation.isValid) {
    return {
      success: false,
      message: "This order contains invalid data.",
    };
  }

  if (order.status !== "Pending") {
    return {
      success: false,
      message: "Only pending orders can be cancelled.",
    };
  }

  const updatedOrders = [...orders];

  updatedOrders[orderIndex] = {
    ...order,
    status: "Cancelled",
    cancelledAt: new Date().toISOString(),
  };

  const saved = setStorage(STORAGE_KEYS.ORDERS, updatedOrders);

  if (!saved) {
    return {
      success: false,
      message: "Unable to cancel this order. Please try again.",
    };
  }

  return {
    success: true,
    message: "Your order has been cancelled successfully.",
    order: updatedOrders[orderIndex],
  };
}

export function validateCheckoutData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {
      isValid: false,
      errors: { fullName: "Invalid checkout data." },
    };
  }

  const errors = {};

  // Full Name
  const fullName =
    typeof data.fullName === "string" ? data.fullName.trim() : "";

  if (!fullName) {
    errors.fullName = "Please enter your full name.";
  } else if (fullName.length < 3) {
    errors.fullName = "Your name must contain at least 3 characters.";
  }

  // Email
  const email =
    typeof data.email === "string" ? data.email.trim() : "";
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!emailPattern.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  // Phone
  const phone =
    typeof data.phone === "string"
      ? data.phone.replace(/[\s()-]/g, "")
      : "";

  if (!phone) {
    errors.phone = "Please enter your phone number.";
  } else if (!/^\+?\d{10,15}$/.test(phone)) {
    errors.phone = "Please enter a valid phone number (10–15 digits).";
  }

  // Address
  const address =
    typeof data.address === "string" ? data.address.trim() : "";

  if (!address) {
    errors.address = "Please enter your delivery address.";
  } else if (address.length < 8) {
    errors.address = "Address must contain at least 8 characters.";
  }

  // City
  const city =
    typeof data.city === "string" ? data.city.trim() : "";
  if (!city) {
    errors.city = "Please enter your city.";
  }

  // Governorate
  const governorate =
    typeof data.governorate === "string"
      ? data.governorate.trim()
      : "";
  if (!governorate) {
    errors.governorate = "Please select your governorate.";
  } else if (!SUPPORTED_GOVERNORATES.includes(governorate)) {
    errors.governorate = "Please select a supported governorate.";
  }

  // Payment Method
  const paymentMethod =
    typeof data.paymentMethod === "string"
      ? data.paymentMethod.trim()
      : "";
  if (!paymentMethod) {
    errors.paymentMethod = "Please choose a payment method.";
  } else if (!SUPPORTED_PAYMENT_METHODS.includes(paymentMethod)) {
    errors.paymentMethod = "Please choose a supported payment method.";
  }

  if (
    data.couponCode !== undefined &&
    typeof data.couponCode !== "string"
  ) {
    errors.couponCode = "Invalid coupon code.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCheckoutDraft(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return null;
  }

  const textFields = [
    "fullName",
    "email",
    "phone",
    "address",
    "city",
  ];

  const draft = {};

  textFields.forEach((field) => {
    if (typeof data[field] === "string") {
      draft[field] = data[field].trim().slice(0, 500);
    }
  });

  if (typeof data.governorate === "string") {
    const governorate = data.governorate.trim();
    if (!governorate || SUPPORTED_GOVERNORATES.includes(governorate)) {
      draft.governorate = governorate;
    }
  }

  if (typeof data.paymentMethod === "string") {
    const paymentMethod = data.paymentMethod.trim();
    if (!paymentMethod || SUPPORTED_PAYMENT_METHODS.includes(paymentMethod)) {
      draft.paymentMethod = paymentMethod;
    }
  }

  if (typeof data.couponCode === "string") {
    const couponResult = validateCoupon(data.couponCode);
    draft.couponCode = couponResult.success ? couponResult.code : "";
  }

  return draft;
}

export function saveCheckoutDraft(data) {
  const draft = validateCheckoutDraft(data);
  if (!draft) return false;
  return setStorage(STORAGE_KEYS.CHECKOUT, draft);
}

export function getCheckoutDraft() {
  return validateCheckoutDraft(
    getStorage(STORAGE_KEYS.CHECKOUT, null),
  );
}

export function clearCheckoutDraft() {
  return removeStorage(STORAGE_KEYS.CHECKOUT);
}

export async function createOrder(checkoutData) {
  const validation = validateCheckoutData(checkoutData);

  if (!validation.isValid) {
    return {
      success: false,
      message: "Please correct the checkout information.",
      errors: validation.errors,
    };
  }

  const cartItems = getCartItems();

  if (cartItems.length === 0) {
    return {
      success: false,
      message: "Your cart is empty.",
    };
  }

  try {
    const products = await Promise.all(
      cartItems.map((item) => getProductById(item.productId)),
    );

    const orderItems = [];
    let subtotal = 0;
    let discount = 0;

    for (let i = 0; i < cartItems.length; i++) {
      const product = products[i];
      const cartItem = cartItems[i];

      if (!product) {
        return {
          success: false,
          message: "A product in your cart is unavailable.",
        };
      }

      if (!Number.isInteger(cartItem.quantity) || cartItem.quantity <= 0) {
        return {
          success: false,
          message: `Invalid quantity for ${product.title}.`,
        };
      }

      if (product.stock < cartItem.quantity) {
        return {
          success: false,
          message: `Insufficient stock for ${product.title}.`,
        };
      }

      const originalPrice = Number(product.price);
      const discountPercentage = Number(product.discountPercentage) || 0;

      if (
        !Number.isFinite(originalPrice) ||
        originalPrice < 0 ||
        !Number.isFinite(discountPercentage) ||
        discountPercentage < 0 ||
        discountPercentage > 100
      ) {
        return {
          success: false,
          message: `Invalid pricing information for ${product.title}.`,
        };
      }

      const unitDiscountedPrice =
        originalPrice * (1 - discountPercentage / 100);

      const itemSubtotal = originalPrice * cartItem.quantity;

      const itemDiscount =
        (originalPrice - unitDiscountedPrice) * cartItem.quantity;

      const itemTotal = itemSubtotal - itemDiscount;

      subtotal += itemSubtotal;
      discount += itemDiscount;

      orderItems.push({
        productId: product.id,
        title: product.title,
        thumbnail: product.thumbnail,
        quantity: cartItem.quantity,
        originalPrice,
        discountPercentage,
        unitPrice: unitDiscountedPrice,
        total: itemTotal,
      });
    }
    let coupon = null;
    let couponDiscount = 0;

    if (checkoutData.couponCode) {
      const couponResult = validateCoupon(checkoutData.couponCode);

      if (!couponResult.success) {
        return {
          success: false,
          message: couponResult.message,
        };
      }

      coupon = {
        code: couponResult.code,
        percentage: couponResult.percentage,
      };

      const discountedSubtotal = subtotal - discount;

      couponDiscount = discountedSubtotal * (coupon.percentage / 100);
    }
    const order = {
      id: generateOrderId(),
      createdAt: new Date().toISOString(),
      status: "Pending",
      currency: CURRENCY,

      customer: {
        fullName: checkoutData.fullName.trim(),
        email: checkoutData.email.trim(),
        phone: checkoutData.phone.trim(),
        address: checkoutData.address.trim(),
        city: checkoutData.city.trim(),
        governorate: checkoutData.governorate.trim(),
      },

      paymentMethod: checkoutData.paymentMethod,
      coupon,

      items: orderItems,

      summary: {
        subtotal,
        discount,
        couponDiscount,
        shipping: 0,
        total: Math.max(0, subtotal - discount - couponDiscount),
      },
    };

    const storedOrders = getStorage(STORAGE_KEYS.ORDERS, []);
    const orders = Array.isArray(storedOrders) ? storedOrders : [];

    const saved = setStorage(STORAGE_KEYS.ORDERS, [order, ...orders]);

    if (!saved) {
      return {
        success: false,
        message: "Unable to save your order. Please try again.",
      };
    }

    clearCart();
    clearCheckoutDraft();

    return {
      success: true,
      message: "Your order has been placed successfully.",
      order,
    };
  } catch (error) {
    console.error("Order Creation Error:", error);

    return {
      success: false,
      message: "Something went wrong while placing your order.",
    };
  }
}
