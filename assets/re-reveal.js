/**
 * Scroll reveal and count-up for elements marked with `data-re-reveal`.
 *
 * Opt-in only: `snippets/re-theme-styles.liquid` adds `re-js-reveal` to <html> when animations
 * are enabled and the visitor has no reduced-motion preference. Without that class nothing is
 * hidden, so content is always visible if this module never runs.
 */

const ROOT_CLASS = 're-js-reveal';
const REVEALED_CLASS = 'is-revealed';
const COUNT_DURATION = 1400;
const MAX_STAGGER_STEPS = 6;

const root = document.documentElement;
window.__reRevealReady = true;

/**
 * @param {HTMLElement} element
 */
function animateCount(element) {
  const target = Number(element.dataset.reCountTo);
  if (!Number.isFinite(target)) return;

  const decimals = Math.min(Math.max(Number(element.dataset.reCountDecimals) || 0, 0), 4);
  const formatter = new Intl.NumberFormat(root.lang || undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const start = performance.now();

  /** @param {number} now */
  const step = (now) => {
    const progress = Math.min((now - start) / COUNT_DURATION, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = formatter.format(target * eased);
    if (progress < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      const element = /** @type {HTMLElement} */ (entry.target);
      element.classList.add(REVEALED_CLASS);
      element.querySelectorAll('[data-re-count-to]').forEach((counter) => {
        if (counter instanceof HTMLElement) animateCount(counter);
      });
      observer.unobserve(element);
    }
  },
  { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
);

/**
 * @param {ParentNode} scope
 */
function observeWithin(scope) {
  scope.querySelectorAll(`[data-re-reveal]:not(.${REVEALED_CLASS})`).forEach((element) => {
    if (element instanceof HTMLElement && element.dataset.reReveal === 'stagger') {
      Array.from(element.children).forEach((child, index) => {
        if (child instanceof HTMLElement) child.style.setProperty('--re-i', String(Math.min(index, MAX_STAGGER_STEPS)));
      });
    }
    observer.observe(element);
  });
}

if (root.classList.contains(ROOT_CLASS)) {
  observeWithin(document);

  document.addEventListener('shopify:section:load', (event) => {
    if (event.target instanceof HTMLElement) observeWithin(event.target);
  });
}
