import { Component } from '@theme/component';

/**
 * @typedef {Object} TabsRefs
 * @property {HTMLButtonElement[]} tabs - Elements with role="tab"
 * @property {HTMLElement[]} panels - Elements with role="tabpanel", same order as tabs
 */

/**
 * WAI-ARIA tabs with automatic activation. Arrow keys move between tabs, Home / End jump to the
 * first / last tab. Panels are server-rendered; inactive ones carry the `hidden` attribute.
 *
 * @extends {Component<TabsRefs>}
 */
class ReTabsComponent extends Component {
  requiredRefs = ['tabs', 'panels'];

  /** @param {Event} event */
  select(event) {
    const tab = event.target;
    if (!(tab instanceof HTMLButtonElement)) return;
    this.#activate(this.refs.tabs.indexOf(tab));
  }

  /** @param {KeyboardEvent} event */
  onKeydown(event) {
    const { tabs } = this.refs;
    const current = tabs.findIndex((tab) => tab === document.activeElement);
    if (current === -1) return;

    const isRtl = getComputedStyle(this).direction === 'rtl';
    const forward = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = isRtl ? 'ArrowRight' : 'ArrowLeft';

    /** @type {number | null} */
    let target = null;
    if (event.key === forward) target = (current + 1) % tabs.length;
    else if (event.key === backward) target = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = tabs.length - 1;

    if (target === null) return;

    event.preventDefault();
    this.#activate(target);
    tabs[target]?.focus();
  }

  /** @param {number} index */
  #activate(index) {
    const { tabs, panels } = this.refs;
    if (index < 0 || index >= tabs.length) return;

    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
    });
  }
}

if (!customElements.get('re-tabs-component')) {
  customElements.define('re-tabs-component', ReTabsComponent);
}
