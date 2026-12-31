const BUTTON_ID = "shopsphere-back-to-top";
const SCROLL_THRESHOLD = 400;

let cleanupBackToTop = null;

export function initializeBackToTop() {
  if (cleanupBackToTop) {
    cleanupBackToTop();
  }

  let button = document.getElementById(BUTTON_ID);

  if (!button) {
    button = document.createElement("button");
    button.id = BUTTON_ID;
    button.type = "button";
    button.className = "shopsphere-back-to-top";
    button.setAttribute("aria-label", "Back to top");
    button.title = "Back to top";

    const icon = document.createElement("i");
    icon.className = "bi bi-arrow-up";
    icon.setAttribute("aria-hidden", "true");
    button.append(icon);

    document.body.append(button);
  }

  const updateVisibility = () => {
    const shouldShow = window.scrollY > SCROLL_THRESHOLD;
    button.hidden = !shouldShow;
  };

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduceMotion) {
      const root = document.documentElement;
      const previousScrollBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });
      window.requestAnimationFrame(() => {
        root.style.scrollBehavior = previousScrollBehavior;
      });
      return;
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  button.addEventListener("click", scrollToTop);
  window.addEventListener("scroll", updateVisibility, { passive: true });
  updateVisibility();

  cleanupBackToTop = () => {
    button.removeEventListener("click", scrollToTop);
    window.removeEventListener("scroll", updateVisibility);
  };
}
