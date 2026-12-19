import { Component } from '@theme/component';

/**
 * @typedef {Object} ScrollerRefs
 * @property {HTMLElement} track - The scrollable element
 * @property {HTMLButtonElement} [previous] - Scroll back button
 * @property {HTMLButtonElement} [next] - Scroll forward button
 */

/**
 * Native scroll-snap carousel with previous / next buttons. Works without JS (swipe / shift+wheel);
 * the buttons only enhance it.
 *
 * @extends {Component<ScrollerRefs>}
 */
class ReScrollerComponent extends Component {
  requiredRefs = ['track'];

  /** @type {number | null} */
  #frame = null;

  connectedCallback() {
    super.connectedCallback();
    this.refs.track.addEventListener('scroll', this.#scheduleUpdate, { passive: true });
    window.addEventListener('resize', this.#scheduleUpdate, { passive: true });
    this.#updateButtons();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.refs.track?.removeEventListener('scroll', this.#scheduleUpdate);
    window.removeEventListener('resize', this.#scheduleUpdate);
    if (this.#frame) cancelAnimationFrame(this.#frame);
  }

  previous() {
    this.#scrollByPage(-1);
  }

  next() {
    this.#scrollByPage(1);
  }

  /** @param {1 | -1} direction */
  #scrollByPage(direction) {
    const { track } = this.refs;
    const isRtl = getComputedStyle(track).direction === 'rtl';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    track.scrollBy({
      left: track.clientWidth * 0.85 * direction * (isRtl ? -1 : 1),
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }

  #scheduleUpdate = () => {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = null;
      this.#updateButtons();
    });
  };

  #updateButtons() {
    const { track, previous, next } = this.refs;
    if (!previous || !next) return;

    const maxScroll = track.scrollWidth - track.clientWidth;
    const position = Math.abs(track.scrollLeft);
    const scrollable = maxScroll > 1;

    previous.hidden = !scrollable;
    next.hidden = !scrollable;
    previous.disabled = position <= 1;
    next.disabled = position >= maxScroll - 1;
  }
}

if (!customElements.get('re-scroller-component')) {
  customElements.define('re-scroller-component', ReScrollerComponent);
}
