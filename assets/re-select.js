import { Component } from '@theme/component';

/**
 * @typedef {Object} SelectRefs
 * @property {HTMLSelectElement} native - Source of truth for the form value; hidden once upgraded
 * @property {HTMLButtonElement} trigger - role="combobox"
 * @property {HTMLElement} listbox - role="listbox"
 * @property {HTMLElement[]} options - role="option", same order as the native options
 * @property {HTMLElement} value - Text of the selected option inside the trigger
 */

const TYPEAHEAD_RESET_MS = 500;

/**
 * Select-only combobox (WAI-ARIA APG pattern) that replaces the native dropdown with a styled,
 * animated listbox. Focus stays on the trigger; the active option is exposed through
 * `aria-activedescendant`. The wrapped `<select>` keeps the value, so form submission and
 * no-JS fallback work unchanged.
 *
 * @extends {Component<SelectRefs>}
 */
class ReSelectComponent extends Component {
  requiredRefs = ['native', 'trigger', 'listbox', 'options', 'value'];

  #activeIndex = -1;
  #typeahead = '';
  /** @type {number | undefined} */
  #typeaheadTimer;
  /** @type {AbortController | null} */
  #openController = null;

  connectedCallback() {
    super.connectedCallback();
    this.refs.listbox.addEventListener('mousedown', this.#keepTriggerFocus);
    this.refs.listbox.addEventListener('pointermove', this.#onListPointerMove);
    // Browsers restore <select> values on back/forward navigation.
    window.addEventListener('pageshow', this.#syncFromNative);
    this.#syncFromNative();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.refs.listbox?.removeEventListener('mousedown', this.#keepTriggerFocus);
    this.refs.listbox?.removeEventListener('pointermove', this.#onListPointerMove);
    window.removeEventListener('pageshow', this.#syncFromNative);
    this.#close();
    clearTimeout(this.#typeaheadTimer);
  }

  get #isOpen() {
    return this.refs.trigger.getAttribute('aria-expanded') === 'true';
  }

  get #selectedIndex() {
    return Math.max(0, this.refs.native.selectedIndex);
  }

  toggle() {
    if (this.#isOpen) this.#close();
    else this.#open();
  }

  /** @param {Event} event */
  onOptionClick(event) {
    const option = /** @type {HTMLElement} */ (event.target);
    const index = this.refs.options.indexOf(option);
    if (index === -1) return;

    this.#select(index);
    this.#close();
    this.refs.trigger.focus();
  }

  onNativeChange() {
    this.#syncFromNative();
  }

  onBlur() {
    this.#close();
  }

  /** @param {KeyboardEvent} event */
  onKeydown(event) {
    const { options } = this.refs;
    const last = options.length - 1;

    if (!this.#isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        this.#open();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        this.#open(event.key === 'Home' ? 0 : last);
      } else if (this.#isPrintable(event)) {
        this.#runTypeahead(event.key, false);
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (event.altKey) break;
        this.#setActive(Math.min(this.#activeIndex + 1, last));
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (event.altKey) {
          this.#select(this.#activeIndex);
          this.#close();
          break;
        }
        this.#setActive(Math.max(this.#activeIndex - 1, 0));
        break;
      case 'Home':
      case 'PageUp':
        event.preventDefault();
        this.#setActive(0);
        break;
      case 'End':
      case 'PageDown':
        event.preventDefault();
        this.#setActive(last);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.#select(this.#activeIndex);
        this.#close();
        break;
      case 'Escape':
        event.preventDefault();
        this.#close();
        break;
      case 'Tab':
        this.#close();
        break;
      default:
        if (this.#isPrintable(event)) {
          event.preventDefault();
          this.#runTypeahead(event.key, true);
        }
    }
  }

  /** @param {number} [activeIndex] */
  #open(activeIndex = this.#selectedIndex) {
    if (this.#isOpen) return;

    this.#updatePlacement();
    this.refs.trigger.setAttribute('aria-expanded', 'true');
    this.toggleAttribute('data-open', true);
    this.#setActive(activeIndex);

    this.#openController = new AbortController();
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!event.composedPath().includes(this)) this.#close();
      },
      { signal: this.#openController.signal }
    );
  }

  #close() {
    this.#openController?.abort();
    this.#openController = null;
    if (!this.refs.trigger || !this.#isOpen) return;

    this.refs.trigger.setAttribute('aria-expanded', 'false');
    this.refs.trigger.removeAttribute('aria-activedescendant');
    this.removeAttribute('data-open');
  }

  /**
   * @param {number} index
   * @param {boolean} [scroll]
   */
  #setActive(index, scroll = true) {
    const { options, trigger } = this.refs;
    const option = options[index];
    if (!option) return;

    options[this.#activeIndex]?.removeAttribute('data-active');
    option.setAttribute('data-active', '');
    this.#activeIndex = index;
    trigger.setAttribute('aria-activedescendant', option.id);
    if (scroll) this.#scrollIntoList(option);
  }

  /**
   * Scrolls only the listbox; `scrollIntoView` would also scroll the page.
   * @param {HTMLElement} option
   */
  #scrollIntoList(option) {
    const { listbox } = this.refs;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;

    if (top < listbox.scrollTop) listbox.scrollTop = top;
    else if (bottom > listbox.scrollTop + listbox.clientHeight) listbox.scrollTop = bottom - listbox.clientHeight;
  }

  /** @param {number} index */
  #select(index) {
    const { native } = this.refs;
    if (index < 0 || index >= native.options.length || index === native.selectedIndex) return;

    native.selectedIndex = index;
    native.dispatchEvent(new Event('change', { bubbles: true }));
    this.#syncFromNative();
  }

  #syncFromNative = () => {
    const { options, value } = this.refs;
    const selected = this.#selectedIndex;

    options.forEach((option, i) => option.setAttribute('aria-selected', String(i === selected)));
    value.textContent = options[selected]?.dataset.label ?? '';
    this.toggleAttribute('data-has-value', this.refs.native.value !== '');
  };

  /** Opens upwards when there is not enough room below the trigger. */
  #updatePlacement() {
    const { listbox } = this.refs;
    const rect = this.getBoundingClientRect();
    const listHeight = listbox.scrollHeight + 16;
    const spaceBelow = window.innerHeight - rect.bottom;
    const placement = spaceBelow < listHeight && rect.top > spaceBelow ? 'top' : 'bottom';
    this.dataset.placement = placement;
  }

  /**
   * @param {string} key
   * @param {boolean} isOpen
   */
  #runTypeahead(key, isOpen) {
    clearTimeout(this.#typeaheadTimer);
    this.#typeahead += key.toLowerCase();
    this.#typeaheadTimer = window.setTimeout(() => (this.#typeahead = ''), TYPEAHEAD_RESET_MS);

    const { options } = this.refs;
    const start = isOpen ? this.#activeIndex : this.#selectedIndex;
    // A repeated single character cycles through matches; longer strings refine from the current item.
    const offset = this.#typeahead.length === 1 ? 1 : 0;
    const ordered = [...options.slice(start + offset), ...options.slice(0, start + offset)];
    const match = ordered.find((option) =>
      (option.dataset.label ?? '').toLowerCase().startsWith(this.#typeahead)
    );
    if (!match) return;

    const index = options.indexOf(match);
    if (isOpen) this.#setActive(index);
    else this.#select(index);
  }

  /** @param {KeyboardEvent} event */
  #isPrintable(event) {
    return event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey;
  }

  /** @param {MouseEvent} event */
  #keepTriggerFocus = (event) => event.preventDefault();

  /** @param {PointerEvent} event */
  #onListPointerMove = (event) => {
    const target = /** @type {Element} */ (event.target).closest('[role="option"]');
    if (!(target instanceof HTMLElement)) return;

    const index = this.refs.options.indexOf(target);
    if (index !== -1 && index !== this.#activeIndex) this.#setActive(index, false);
  };
}

if (!customElements.get('re-select-component')) {
  customElements.define('re-select-component', ReSelectComponent);
}
