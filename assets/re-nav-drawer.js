import { Component } from '@theme/component';
import { trapFocus, removeTrapFocus } from '@theme/focus';

/**
 * 3-step navigation drawer.
 *
 * The overlay is portaled to document.body so header contain/opacity/view-transition
 * cannot clip the fixed panels.
 *
 * @typedef {object} Refs
 * @property {HTMLButtonElement} toggle
 *
 * @extends {Component<Refs>}
 */
class ReNavDrawer extends Component {
  requiredRefs = ['toggle'];

  /** @type {HTMLElement | null} */
  #layer = null;

  /** @type {HTMLElement | null} */
  #dialog = null;

  /** @type {HTMLButtonElement | null} */
  #closeButton = null;

  /** @type {HTMLElement | null} */
  #activePanel = null;

  /** @type {HTMLElement | null} */
  #lastTrigger = null;

  /** @type {number} */
  #scrollY = 0;

  connectedCallback() {
    super.connectedCallback();
    this.#cacheLayer();
    this.#portalLayer();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeydown);
    this.#layer?.addEventListener('click', this.#onClick);
    this.#layer?.addEventListener('keydown', this.#onKeydown);
    document.addEventListener('shopify:section:unload', this.#onSectionUnload);
    this.#bindDesktopMenu();
  }

  updatedCallback() {
    super.updatedCallback();
    this.#cacheLayer();
    this.#portalLayer();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKeydown);
    this.#layer?.removeEventListener('click', this.#onClick);
    this.#layer?.removeEventListener('keydown', this.#onKeydown);
    document.removeEventListener('shopify:section:unload', this.#onSectionUnload);
    if (this.isOpen) this.close();
    this.#layer?.remove();
  }

  get isOpen() {
    return this.classList.contains('is-open');
  }

  toggle() {
    return this.isOpen ? this.close() : this.open();
  }

  /**
   * @param {string} [panelId]
   * @param {HTMLElement} [trigger]
   */
  open(panelId, trigger) {
    if (!this.#layer || !this.#dialog || !this.#closeButton) return;

    this.#lastTrigger = trigger || this.refs.toggle;
    this.#scrollY = window.scrollY;
    this.#layer.hidden = false;
    this.classList.add('is-open');
    this.#layer.classList.add('is-open');
    this.refs.toggle.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('re-nav-open');

    const root = this.#layer.querySelector('.re-nav__panel--root');
    this.#activePanel = root instanceof HTMLElement ? root : null;

    if (panelId) {
      this.openPanel(panelId);
    } else {
      requestAnimationFrame(() => {
        trapFocus(this.#dialog, { preventFocus: true });
        this.#closeButton?.focus();
      });
    }
  }

  close() {
    if (!this.isOpen || !this.#layer) return;

    this.#resetPanels();
    this.classList.remove('is-open', 'has-child-open', 'has-grandchild-open');
    this.#layer.classList.remove('is-open', 'has-child-open', 'has-grandchild-open');
    this.refs.toggle.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('re-nav-open');
    removeTrapFocus();

    const hide = () => {
      if (this.#layer) this.#layer.hidden = true;
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      hide();
    } else {
      window.setTimeout(hide, 360);
    }

    window.scrollTo(0, this.#scrollY);
    this.#lastTrigger?.focus();
    this.#activePanel = null;
  }

  back() {
    const panel = this.#activePanel;
    if (!panel || panel.dataset.level === '1') {
      this.close();
      return;
    }

    const parentId = panel.dataset.parentPanel;
    const parent = parentId ? this.#layer?.querySelector(`#${CSS.escape(parentId)}`) : null;
    this.#deactivatePanel(panel);

    if (parent instanceof HTMLElement) {
      this.#activatePanel(parent, false);
    }
  }

  /**
   * @param {string} panelId
   */
  openPanel(panelId) {
    const panel = this.#layer?.querySelector(`#${CSS.escape(panelId)}`);
    if (!(panel instanceof HTMLElement)) return;

    if (!this.isOpen) this.open();

    const level = Number(panel.dataset.level || '2');
    this.#layer?.querySelectorAll('.re-nav__panel--nested.is-active').forEach((openPanel) => {
      if (!(openPanel instanceof HTMLElement)) return;
      if (Number(openPanel.dataset.level || '0') >= level) this.#deactivatePanel(openPanel);
    });

    this.#activatePanel(panel, true);
  }

  #cacheLayer() {
    const layer = this.querySelector('.re-nav__layer');
    if (!(layer instanceof HTMLElement)) return;

    this.#layer = layer;
    this.#dialog = layer.querySelector('.re-nav__dialog');
    const closeButton = layer.querySelector('[data-re-nav-close]');
    this.#closeButton = closeButton instanceof HTMLButtonElement ? closeButton : null;
  }

  #portalLayer() {
    if (!this.#layer) return;

    this.#layer.style.setProperty('--re-nav-panel-width', this.style.getPropertyValue('--re-nav-panel-width'));
    this.#layer.style.setProperty('--re-nav-blur', this.style.getPropertyValue('--re-nav-blur'));
    this.#layer.style.setProperty('--re-nav-overlay-alpha', this.style.getPropertyValue('--re-nav-overlay-alpha'));

    document.querySelectorAll('.re-nav__layer').forEach((layer) => {
      if (layer !== this.#layer) layer.remove();
    });

    if (this.#layer.parentElement !== document.body) {
      document.body.appendChild(this.#layer);
    }
  }

  /** @param {MouseEvent} event */
  #onClick = (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const openTrigger = target.closest('[data-re-nav-open]');
    if (openTrigger instanceof HTMLElement && this.#layer?.contains(openTrigger)) {
      event.preventDefault();
      const panelId = openTrigger.getAttribute('data-re-nav-open');
      if (panelId) this.openPanel(panelId);
      return;
    }

    if (target.closest('[data-re-nav-back]')) {
      event.preventDefault();
      this.back();
      return;
    }

    if (target.closest('[data-re-nav-close]') || target.closest('.re-nav__overlay')) {
      event.preventDefault();
      this.close();
    }
  };

  /** @param {KeyboardEvent} event */
  #onKeydown = (event) => {
    if (!this.isOpen || event.key !== 'Escape') return;
    event.preventDefault();
    this.back();
  };

  #onSectionUnload = () => {
    if (this.isOpen) this.close();
  };

  #bindDesktopMenu() {
    const header = this.closest('#header-component') || document.querySelector('#header-component');
    if (!(header instanceof HTMLElement) || header.dataset.reNav !== 'steps') return;

    header.querySelectorAll('[data-re-nav-open]').forEach((trigger) => {
      if (!(trigger instanceof HTMLElement) || this.contains(trigger)) return;
      trigger.addEventListener('click', (event) => {
        const panelId = trigger.getAttribute('data-re-nav-open');
        if (!panelId) return;
        event.preventDefault();
        this.open(panelId, trigger);
      });
    });
  }

  /**
   * @param {HTMLElement} panel
   * @param {boolean} focusHeading
   */
  #activatePanel(panel, focusHeading) {
    const level = panel.dataset.level || '1';
    panel.hidden = false;
    panel.inert = false;
    panel.classList.add('is-active');
    this.#activePanel = panel;

    const hasChild = level !== '1';
    const hasGrandchild = level === '3';
    this.classList.toggle('has-child-open', hasChild);
    this.classList.toggle('has-grandchild-open', hasGrandchild);
    this.#layer?.classList.toggle('has-child-open', hasChild);
    this.#layer?.classList.toggle('has-grandchild-open', hasGrandchild);

    this.#layer?.querySelectorAll('[data-re-nav-open]').forEach((trigger) => {
      if (!(trigger instanceof HTMLElement)) return;
      const isActive = trigger.getAttribute('data-re-nav-open') === panel.id;
      trigger.setAttribute('aria-expanded', isActive ? 'true' : 'false');
      trigger.closest('.re-nav__item')?.classList.toggle('is-active', isActive);
    });

    if (this.#dialog) trapFocus(this.#dialog, { preventFocus: true });

    if (focusHeading) {
      const heading = panel.querySelector('[data-re-nav-heading]');
      if (heading instanceof HTMLElement) heading.focus();
    }
  }

  /** @param {HTMLElement} panel */
  #deactivatePanel(panel) {
    panel.classList.remove('is-active');
    panel.hidden = true;
    panel.inert = true;
  }

  #resetPanels() {
    this.#layer?.querySelectorAll('.re-nav__panel--nested').forEach((panel) => {
      if (panel instanceof HTMLElement) this.#deactivatePanel(panel);
    });
    this.#layer?.querySelectorAll('.re-nav__item.is-active').forEach((item) => item.classList.remove('is-active'));
    this.#layer?.querySelectorAll('[data-re-nav-open]').forEach((trigger) => {
      trigger.setAttribute('aria-expanded', 'false');
    });
  }
}

if (!customElements.get('re-nav-drawer')) {
  customElements.define('re-nav-drawer', ReNavDrawer);
}
