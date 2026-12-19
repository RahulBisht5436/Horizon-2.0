import { Component } from '@theme/component';

/**
 * @typedef {Object} ScrollerRefs
 * @property {HTMLElement} track - The scrollable element
 * @property {HTMLButtonElement} [previous] - Scroll back button
 * @property {HTMLButtonElement} [next] - Scroll forward button
 * @property {HTMLElement} [progress] - Progress bar fill element
 */

/** Pixels the pointer must move before a press becomes a drag (keeps clicks on links working). */
const DRAG_THRESHOLD = 6;
/** Fallback for browsers without the `scrollend` event. */
const SNAP_RESTORE_DELAY = 700;

/**
 * Native scroll-snap carousel. Touch swipe and trackpads use native scrolling; this component adds
 * previous / next buttons, mouse drag-to-scroll with a smooth settle onto the nearest item, and an
 * optional progress bar. Without JS the track still scrolls.
 *
 * @extends {Component<ScrollerRefs>}
 */
class ReScrollerComponent extends Component {
  requiredRefs = ['track'];

  /** @type {number | null} */
  #frame = null;

  /** @type {{ pointerId: number, startX: number, startScroll: number, dragging: boolean } | null} */
  #drag = null;

  /** Set after a drag so the click that ends it does not follow a link. */
  #suppressClick = false;

  /** @type {ReturnType<typeof setTimeout> | null} */
  #snapTimer = null;

  connectedCallback() {
    super.connectedCallback();
    const { track } = this.refs;

    track.addEventListener('scroll', this.#scheduleUpdate, { passive: true });
    track.addEventListener('pointerdown', this.#onPointerDown);
    track.addEventListener('click', this.#onClickCapture, true);
    track.addEventListener('dragstart', this.#preventNativeDrag);
    window.addEventListener('resize', this.#scheduleUpdate, { passive: true });

    this.#update();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    const { track } = this.refs;

    track?.removeEventListener('scroll', this.#scheduleUpdate);
    track?.removeEventListener('pointerdown', this.#onPointerDown);
    track?.removeEventListener('click', this.#onClickCapture, true);
    track?.removeEventListener('dragstart', this.#preventNativeDrag);
    window.removeEventListener('resize', this.#scheduleUpdate);
    this.#endDrag();

    if (this.#frame) cancelAnimationFrame(this.#frame);
    if (this.#snapTimer) clearTimeout(this.#snapTimer);
  }

  previous() {
    this.#scrollByPage(-1);
  }

  next() {
    this.#scrollByPage(1);
  }

  get #isRtl() {
    return getComputedStyle(this.refs.track).direction === 'rtl';
  }

  get #scrollBehavior() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  }

  /** @param {1 | -1} direction */
  #scrollByPage(direction) {
    const { track } = this.refs;
    track.scrollBy({
      left: track.clientWidth * 0.85 * direction * (this.#isRtl ? -1 : 1),
      behavior: this.#scrollBehavior,
    });
  }

  /** @param {PointerEvent} event */
  #onPointerDown = (event) => {
    // Touch and pen already get smooth native scrolling with momentum.
    if (event.pointerType !== 'mouse' || event.button !== 0) return;

    const { track } = this.refs;
    if (track.scrollWidth <= track.clientWidth) return;

    this.#drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: track.scrollLeft,
      dragging: false,
    };

    track.addEventListener('pointermove', this.#onPointerMove);
    track.addEventListener('pointerup', this.#onPointerUp);
    track.addEventListener('pointercancel', this.#onPointerUp);
  };

  /** @param {PointerEvent} event */
  #onPointerMove = (event) => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) return;

    const { track } = this.refs;
    const delta = event.clientX - drag.startX;

    if (!drag.dragging) {
      if (Math.abs(delta) < DRAG_THRESHOLD) return;
      drag.dragging = true;
      track.setPointerCapture(drag.pointerId);
      track.classList.add('is-dragging');
    }

    track.scrollLeft = drag.startScroll - delta;
  };

  /** @param {PointerEvent} event */
  #onPointerUp = (event) => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) return;

    const wasDragging = drag.dragging;
    this.#endDrag();

    if (wasDragging) {
      this.#suppressClick = true;
      this.#settle();
    }
  };

  #endDrag() {
    const { track } = this.refs;
    const drag = this.#drag;
    if (!track || !drag) return;

    if (track.hasPointerCapture(drag.pointerId)) track.releasePointerCapture(drag.pointerId);
    track.removeEventListener('pointermove', this.#onPointerMove);
    track.removeEventListener('pointerup', this.#onPointerUp);
    track.removeEventListener('pointercancel', this.#onPointerUp);
    this.#drag = null;
  }

  /** Glide to the nearest item, then hand control back to CSS scroll snapping. */
  #settle() {
    const { track } = this.refs;
    const items = /** @type {HTMLElement[]} */ (Array.from(track.children));
    if (items.length === 0) return this.#restoreSnap();

    const trackRect = track.getBoundingClientRect();
    const isRtl = this.#isRtl;

    let target = track.scrollLeft;
    let closest = Infinity;
    for (const item of items) {
      const rect = item.getBoundingClientRect();
      const offset = isRtl ? rect.right - trackRect.right : rect.left - trackRect.left;
      if (Math.abs(offset) < closest) {
        closest = Math.abs(offset);
        target = track.scrollLeft + offset;
      }
    }

    track.scrollTo({ left: target, behavior: this.#scrollBehavior });

    if ('onscrollend' in window) {
      track.addEventListener('scrollend', () => this.#restoreSnap(), { once: true });
    }
    // Always arm the fallback: `scrollend` does not fire if the track is already in place.
    this.#snapTimer = setTimeout(() => this.#restoreSnap(), SNAP_RESTORE_DELAY);
  }

  #restoreSnap() {
    if (this.#snapTimer) clearTimeout(this.#snapTimer);
    this.#snapTimer = null;
    this.refs.track?.classList.remove('is-dragging');
  }

  /** @param {MouseEvent} event */
  #onClickCapture = (event) => {
    if (!this.#suppressClick) return;
    this.#suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  /** @param {DragEvent} event */
  #preventNativeDrag = (event) => {
    if (event.target instanceof HTMLImageElement || event.target instanceof HTMLAnchorElement) {
      event.preventDefault();
    }
  };

  #scheduleUpdate = () => {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = null;
      this.#update();
    });
  };

  #update() {
    const { track, previous, next, progress } = this.refs;

    const maxScroll = track.scrollWidth - track.clientWidth;
    const position = Math.abs(track.scrollLeft);
    const scrollable = maxScroll > 1;

    this.classList.toggle('is-scrollable', scrollable);

    if (previous && next) {
      previous.hidden = !scrollable;
      next.hidden = !scrollable;
      previous.disabled = position <= 1;
      next.disabled = position >= maxScroll - 1;
    }

    if (progress) {
      const visible = scrollable ? track.clientWidth / track.scrollWidth : 1;
      const ratio = scrollable ? position / maxScroll : 0;
      progress.style.setProperty('--re-progress-size', visible.toFixed(4));
      progress.style.setProperty('--re-progress-offset', (ratio * (1 - visible)).toFixed(4));
    }
  }
}

if (!customElements.get('re-scroller-component')) {
  customElements.define('re-scroller-component', ReScrollerComponent);
}
