const TOAST_CONTAINER_ID = "shopsphere-toast-container";

const TOAST_VARIANTS = {
  success: {
    icon: "bi-check-circle-fill",
    role: "status",
  },
  error: {
    icon: "bi-x-circle-fill",
    role: "alert",
  },
  warning: {
    icon: "bi-exclamation-triangle-fill",
    role: "status",
  },
  info: {
    icon: "bi-info-circle-fill",
    role: "status",
  },
};

function getToastContainer() {
  let container = document.getElementById(TOAST_CONTAINER_ID);

  if (container) return container;

  container = document.createElement("div");
  container.id = TOAST_CONTAINER_ID;
  container.className = "toast-container shopsphere-toast-container";
  container.setAttribute("aria-label", "Notifications");
  container.setAttribute("aria-live", "polite");
  container.setAttribute("aria-atomic", "false");

  document.body.append(container);
  return container;
}

export function showToast(message, type = "info", duration = 4000) {
  const normalizedType = TOAST_VARIANTS[type] ? type : "info";
  const variant = TOAST_VARIANTS[normalizedType];
  const container = getToastContainer();

  const toast = document.createElement("div");
  toast.className = `shopsphere-toast shopsphere-toast-${normalizedType}`;
  toast.setAttribute("role", variant.role);
  toast.setAttribute("aria-atomic", "true");

  const icon = document.createElement("i");
  icon.className = `bi ${variant.icon}`;
  icon.setAttribute("aria-hidden", "true");

  const text = document.createElement("p");
  text.className = "shopsphere-toast-message";
  text.textContent = String(message || "");

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "shopsphere-toast-close";
  closeButton.setAttribute("aria-label", "Dismiss notification");
  closeButton.innerHTML = '<i class="bi bi-x" aria-hidden="true"></i>';

  const dismiss = () => {
    if (!toast.isConnected) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      toast.remove();
      return;
    }

    toast.classList.add("shopsphere-toast-leaving");
    window.setTimeout(() => toast.remove(), 180);
  };

  closeButton.addEventListener("click", dismiss);
  toast.append(icon, text, closeButton);
  container.append(toast);

  if (typeof duration === "number" && duration > 0) {
    window.setTimeout(dismiss, duration);
  }

  return {
    dismiss,
    element: toast,
  };
}
