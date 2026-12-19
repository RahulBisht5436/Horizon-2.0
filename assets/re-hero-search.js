import { Component } from '@theme/component';

/**
 * @typedef {Object} HeroSearchRefs
 * @property {HTMLFormElement} form
 * @property {HTMLInputElement[]} [tabs] - Radio inputs, one per listing tab
 * @property {HTMLInputElement} [location]
 */

const FILTER_FIELDS = ['filter.p.m.property.property_type', 'filter.v.price.lte'];

/**
 * Builds a clean listing URL from the hero search form.
 *
 * - No location: goes to the selected tab's collection with Search & Discovery filter params.
 * - With location: goes to /search (products only) and adds the tab's listing type as a filter.
 *
 * Without JS the form still submits to the first tab's collection.
 *
 * @extends {Component<HeroSearchRefs>}
 */
class ReHeroSearchComponent extends Component {
  requiredRefs = ['form'];

  /** @param {SubmitEvent} event */
  onSubmit(event) {
    const url = this.#buildUrl();
    if (!url) return;

    event.preventDefault();
    window.location.assign(url.toString());
  }

  onTabChange() {
    const tab = this.#selectedTab();
    if (tab?.dataset.action) this.refs.form.action = tab.dataset.action;
  }

  /** @returns {HTMLInputElement | undefined} */
  #selectedTab() {
    const tabs = this.refs.tabs ?? [];
    return tabs.find((tab) => tab.type === 'radio' && tab.checked) ?? tabs[0];
  }

  /** @returns {URL | null} */
  #buildUrl() {
    const { form, location } = this.refs;
    const tab = this.#selectedTab();
    const query = location?.value.trim() ?? '';
    const base = query ? this.dataset.searchUrl : tab?.dataset.action || form.getAttribute('action');
    if (!base) return null;

    let url;
    try {
      url = new URL(base, window.location.origin);
    } catch {
      return null;
    }

    // Merchant-provided links must stay on this storefront.
    if (url.origin !== window.location.origin) return null;

    if (query) {
      url.searchParams.set('q', query);
      url.searchParams.set('type', 'product');
      if (tab?.dataset.listingType) {
        url.searchParams.set('filter.p.m.property.listing_type', tab.dataset.listingType);
      }
    }

    for (const name of FILTER_FIELDS) {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLSelectElement && field.value) {
        url.searchParams.set(name, field.value);
      }
    }

    return url;
  }
}

if (!customElements.get('re-hero-search-component')) {
  customElements.define('re-hero-search-component', ReHeroSearchComponent);
}
