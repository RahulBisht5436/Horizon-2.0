# Horizon 2.0 Real Estate — Stage-wise Implementation Plan

Companion to [`real-estate-implementation-plan.md`](./real-estate-implementation-plan.md), which holds the design analysis, data model, and the full section specs per page. Section codes such as **H1**, **L3**, and **P12** refer to that document.

This document says **in what order to build, which files to touch, and how each stage is accepted**.

---

## 0. Ground rules (apply to every stage)

### Branching and PRs

- `main` is always deployable. One branch per task, named `stage-N/<short-name>`, for example `stage-2/property-card`.
- One PR per task row below. Keep PRs under about 600 changed lines (excluding JSON templates and locales).
- Every PR must: pass `shopify theme check` with zero errors, include before/after screenshots on desktop and mobile, and be previewed on an **unpublished** theme.
- Never push straight to the live theme. Flow: local `shopify theme dev`, then a PR preview theme, then a staging theme, then publish.

### Environments

| Environment | Theme | Who |
| --- | --- | --- |
| Local | `shopify theme dev --store app-dev-rb.myshopify.com` | Developer |
| Preview | Unpublished theme per PR (`shopify theme push --unpublished --theme "PR-<n>"`) | Reviewer |
| Staging | Unpublished theme "Horizon 2.0 – Staging", synced from `main` | Client / QA |
| Production | Published theme | Released at Stage 7 |

### File conventions

- New files get the `re-` prefix: `sections/re-*.liquid`, `blocks/re-*.liquid` (public theme blocks), `blocks/_re-*.liquid` (section-private blocks), `snippets/re-*.liquid`, `assets/re-*.js` / `assets/re-*.css`.
- JS goes in web components built on `assets/component.js` and registered once with `customElements.define`, guarded with `if (!customElements.get(...))`.
- Strings go in `locales/en.default.json`, and schema labels in `locales/en.default.schema.json`.
- Every edit to a core Horizon file is logged in `docs/core-overrides.md` (file, reason, summary of the diff).

### Definition of Done (every task)

1. Works in the theme editor: add, remove, and reorder; settings update live; re-initialises on `shopify:section:load`.
2. Renders a sensible empty or placeholder state when content or metafields are missing, with no Liquid errors.
3. Responsive at 360, 768, 1024, and 1440 px.
4. Keyboard accessible, visible focus, colour contrast AA, respects `prefers-reduced-motion`.
5. No console errors, no layout shift from the component, images use `image_url` with `srcset` / `sizes`.
6. All output escaped (`| escape`, `| json` for JSON-LD); no secrets in any file.
7. Theme Check passes and screenshots are attached to the PR.

---

## Stage overview

| Stage | Name | Depends on | Effort (dev days) | Exit milestone |
| --- | --- | --- | --- | --- |
| 0 | Discovery & design | — | 3–5 | Signed-off Figma and data model |
| 1 | Project setup & tooling | 0 (can start in parallel) | 1–2 | CI, environments, conventions live |
| 2 | Data layer & store setup | 0 | 2–3 | Metafields, metaobjects, filters, sample data |
| 3 | Design system & global UI | 1, 2 | 6–8 | Branded header, footer, card, and primitives on every page |
| 4 | Home page | 3 | 6–8 | Home page complete on staging |
| 5 | PLP & PDP | 3 | 9–12 | Listing and property pages complete, leads arriving |
| 6 | Content & secondary pages | 3 | 6–8 | Blog, contact, about, agents, areas, FAQ, sell, 404, search |
| 7 | Enhancements, QA & launch | 4, 5, 6 | 6–9 | Live store |

Stages 4, 5, and 6 can run in parallel if more than one developer is available, because all three depend only on Stage 3.

**Total: about 39–55 dev days** for one developer. Re-estimate at the end of Stage 0.

```
Stage 0 ──┬── Stage 1 ──┐
          └── Stage 2 ──┴── Stage 3 ──┬── Stage 4 ──┐
                                       ├── Stage 5 ──┼── Stage 7 (launch)
                                       └── Stage 6 ──┘
```

---

## Stage 0 — Discovery & design (3–5 days)

**Goal:** Lock what we are building before writing code.

| # | Task | Output |
| --- | --- | --- |
| 0.1 | Capture the Nuzzle demo by hand: full-page screenshots of every template on desktop and mobile, plus screen recordings of animations (hero, mega menu, scroll reveals, sticker motion) | `docs/reference/nuzzle/` (screenshots stay local or in a private drive if licensing is a concern) |
| 0.2 | Answer the open client questions (market, currency, units, MLS/CRM, paid products, languages, map provider, agent model) | `docs/decisions.md` |
| 0.3 | Content inventory: number of listings, property types, neighbourhoods, agents, blog categories, offices | Spreadsheet |
| 0.4 | Finalise the data model (metafield list, metaobject list, required/optional, validation rules) based on 0.2 | Updated section 2.1 of the main plan |
| 0.5 | Design system in Figma: fonts, 6 colour schemes, radius, buttons, badges, shape library, sticker styles, icon set (beds, baths, area, and so on) | Figma library |
| 0.6 | Page designs: home, PLP, PDP, blog listing, blog post, contact (desktop and mobile). Other pages are composed from these patterns | Figma pages |
| 0.7 | Asset plan: who produces cut-out (background-removed) images and in what format (WebP/PNG with transparency, at least 1600 px wide) | Asset checklist |

**Exit criteria:** Client sign-off on the Figma designs and `docs/decisions.md`; data model frozen (later changes go through change control).

---

## Stage 1 — Project setup & tooling (1–2 days)

**Goal:** A safe, repeatable workflow before any feature work.

| # | Task | Files |
| --- | --- | --- |
| 1.1 | Add `.gitignore` (`node_modules/`, `.env*`, `.shopify/`, OS files) | `.gitignore` |
| 1.2 | Add `.shopifyignore` so `config/settings_data.json` is **not** overwritten on push to production (merchant settings stay safe) | `.shopifyignore` |
| 1.3 | GitHub Action: run Theme Check on every PR | `.github/workflows/theme-check.yml` |
| 1.4 | Optional: Lighthouse CI against the staging preview URL on PRs that touch home/PLP/PDP | `.github/workflows/lighthouse.yml`, `lighthouserc.json` |
| 1.5 | PR template with the Definition of Done checklist | `.github/pull_request_template.md` |
| 1.6 | Create the staging theme and document the push and pull commands | `README.md` |
| 1.7 | Create `docs/core-overrides.md` and `docs/decisions.md` | `docs/` |
| 1.8 | Branch protection on `main`: PR plus a passing Theme Check required | GitHub settings |

**Exit criteria:** A dummy PR shows the Theme Check result, and the staging theme exists.

---

## Stage 2 — Data layer & store setup (2–3 days)

**Goal:** The content structure exists in Shopify admin, with realistic sample data to build against.

| # | Task | Where |
| --- | --- | --- |
| 2.1 | Create **product metafield definitions** in namespace `property` (full list in section 2.1 of the main plan). Use choice lists for `listing_type`, `status`, `property_type`, and `furnishing`, and set min/max validation on integers | Admin → Settings → Custom data |
| 2.2 | Create **metaobject definitions**: `agent`, `neighbourhood`, `amenity`, `testimonial`, `faq_item`, `stat`. Turn on *web pages* for `agent` and `neighbourhood` (needed for Stage 6 templates) | Custom data → Metaobjects |
| 2.3 | Create article metafield `custom.properties` (list of products) and collection metafield `custom.cutout_image` (file) | Custom data |
| 2.4 | Install **Search & Discovery**. Add filters for price, `listing_type`, `property_type`, `bedrooms`, `bathrooms`, `area_sqft`, `furnishing`, `neighbourhood`, `amenities`, and availability off | Search & Discovery app |
| 2.5 | Collections: For sale, For rent, New projects, Commercial, one per property type, one per neighbourhood. Use **automated collections** driven by metafield or tag conditions so listings sort themselves | Products → Collections |
| 2.6 | Product settings for properties: inventory not tracked, no shipping, product type "Property", a vendor per agency | Products |
| 2.7 | **Sample data:** 24–30 properties covering every edge case (sale, rent, sold, price on request, no images, 40 images, long title, missing optional metafields), 4 agents, 6 neighbourhoods, 15 amenities, 8 testimonials, 12 FAQs, 9 blog posts | Admin (CSV import plus the Matrixify app or manual entry) |
| 2.8 | Navigation menus: main menu (Buy / Rent / New projects / Sell / Agents / Journal / Contact), footer menus | Online Store → Navigation |
| 2.9 | Pages: About, Contact, Sell, FAQ, Agents, Shortlist, Compare (empty bodies; templates come later) | Online Store → Pages |
| 2.10 | Document every definition (key, type, validation, which component uses it) | `docs/data-model.md` |

**Exit criteria:** Filters on the Horizon PLP filter by bedrooms, type, and price using sample data; every metafield definition is documented.

> Security: no customer PII in sample data; use fake names and the `555` phone range.

---

## Stage 3 — Design system & global UI (6–8 days)

**Goal:** Every existing page already looks like Nuzzle-for-real-estate before page-specific sections are built. Build in the order below; later tasks depend on earlier ones.

### 3A. Theme settings & tokens (1 day)

| # | Task | Files |
| --- | --- | --- |
| 3.1 | Set fonts (`type_heading_font`, `type_body_font`, `type_accent_font` as the italic serif), the type scale, and `type_preset` | `config/settings_data.json` |
| 3.2 | Define 6 colour schemes (cream base, white card, warm accent, calm accent, dark, overlay), light schemes first | `config/settings_data.json` |
| 3.3 | Radius, button (`button_border_radius_primary/secondary` as a pill), badge, input, and card settings | `config/settings_data.json` |
| 3.4 | Real estate tokens not covered by Horizon: shape colours, sticker rotation, card spec icon size | `assets/re-tokens.css` (custom properties only), loaded in `layout/theme.liquid` |
| 3.5 | New theme settings group **"Real estate"**: enable cart (bool), price per sqft display (bool), area unit (sqft/m²), currency format style (standard/lakh-crore), WhatsApp number, phone number, map provider (none/OpenStreetMap/Google embed), sold listing behaviour | `config/settings_schema.json`, schema locales |

### 3B. Primitives (2 days)

| # | Task | Files |
| --- | --- | --- |
| 3.6 | Shape library: arch, blob-1, blob-2, circle, pill, squiggle, star (inline SVG, `aria-hidden`, colour through `currentColor`) | `snippets/re-shape.liquid` |
| 3.7 | Sticker: text, style (pill/star/circle), scheme, rotation, optional slow spin | `snippets/re-sticker.liquid`, `blocks/re-sticker.liquid` |
| 3.8 | Expressive heading block: rich text where `[img1]`–`[img3]` tokens become inline rounded images and `<em>` renders in the accent serif; text-rise animation | `blocks/re-expressive-heading.liquid` |
| 3.9 | Cut-out media block: image plus shape behind it (shape, colour, scale, offset, rotation) | `blocks/re-cutout-media.liquid` |
| 3.10 | Icon set for property specs (beds, baths, area, plot, parking, furnishing, calendar, map pin, phone, WhatsApp, heart, share) | `snippets/re-icon.liquid` |
| 3.11 | Reveal animation: one shared IntersectionObserver, `data-re-reveal` attribute, off when Horizon animations are disabled or reduced motion is set | `assets/re-reveal.js` |
| 3.12 | Price helper: price, price on request, `/month` or `/year`, price per sqft, optional lakh/crore formatting | `snippets/re-property-price.liquid` |
| 3.13 | Specs helper: beds, baths, and area row, rendering only the metafields present | `snippets/re-property-specs.liquid` |
| 3.14 | Breadcrumbs with `BreadcrumbList` JSON-LD | `snippets/re-breadcrumbs.liquid` |
| 3.15 | Safe link helpers: phone/WhatsApp number sanitising (digits and `+` only), iframe host allow-list check | `snippets/re-tel-link.liquid`, `snippets/re-embed-allowed.liquid` |

### 3C. Global components (3–4 days)

| # | Task | Files |
| --- | --- | --- |
| 3.16 | **Property card**: gallery dots, status and type badges, favourite heart, price helper, title, location, specs row. Falls back to the normal product card for non-property products (`product.type != 'Property'`) | Edit `blocks/_product-card.liquid` (minimal hook), new `blocks/_re-property-card-details.liquid`; log in `core-overrides.md` |
| 3.17 | **Header**: transparent-over-hero option, pill menu style, "List your property" and phone buttons, cart icon hidden when the cart is disabled | Edit `sections/header.liquid`, `blocks/_header-menu.liquid`; log overrides |
| 3.18 | **Mega menu promo**: featured property card inside the mega menu | New `blocks/_re-menu-promo.liquid` |
| 3.19 | **Announcement bar**: optional countdown (open house / launch) | New `blocks/_re-announcement-countdown.liquid`, `assets/re-countdown.js` |
| 3.20 | **Footer**: dark scheme, expressive heading, offices, menus, newsletter, socials, licence line | `sections/footer-group.json`, new `blocks/re-office.liquid` |
| 3.21 | **Floating contact** (call / WhatsApp / enquire), sticky on mobile, hidden on PDP where the enquiry bar takes over | `sections/re-floating-contact.liquid`, add to the footer group |
| 3.22 | **Favourites store**: localStorage handles, a `re:favourites:change` event, a heart button web component | `assets/re-favourites.js`, `snippets/re-favourite-button.liquid` |

**Exit criteria:** Every existing template (home, PLP, PDP, blog, contact) shows the new branding, header, footer, and property cards, with Theme Check clean. Client signs off the global look on staging.

---

## Stage 4 — Home page (6–8 days)

**Goal:** A complete `templates/index.json`. Build in priority order so a shippable home page exists early.

| # | Section | Files | Priority | Est. |
| --- | --- | --- | --- | --- |
| 4.1 | **H1** Hero with property search (tabs, location, type, budget selects that build Shopify filter query params) | `sections/re-hero-search.liquid`, `blocks/_re-search-form.liquid`, `assets/re-search-form.js` | Must | 1.5 d |
| 4.2 | **H2** Trust strip | `sections/re-trust-strip.liquid` | Must | 0.25 d |
| 4.3 | **H3** Bento property categories (3 grid layouts, card sizes) | `sections/re-bento-categories.liquid`, `blocks/_re-bento-card.liquid` | Must | 1 d |
| 4.4 | **H4** Featured property tabs (lazy tab loading through the Section Rendering API) | `sections/re-featured-tabs.liquid`, `assets/re-tabs.js` | Must | 1 d |
| 4.5 | **H5** About with animated stats | `sections/re-about-stats.liquid`, `blocks/_re-stat.liquid`, `assets/re-counter.js` | Must | 0.5 d |
| 4.6 | **H8** How it works | `sections/re-process-steps.liquid`, `blocks/_re-step.liquid` | Must | 0.5 d |
| 4.7 | **H14** CTA band | `sections/re-cta-band.liquid` | Must | 0.25 d |
| 4.8 | **H6** Neighbourhoods carousel (metaobjects or manual) | `sections/re-neighbourhoods.liquid` | Should | 0.5 d |
| 4.9 | **H10** Featured agents | `sections/re-agents.liquid`, `snippets/re-agent-card.liquid` | Should | 0.5 d |
| 4.10 | **H11** Testimonials bento | `sections/re-testimonials.liquid` | Should | 0.5 d |
| 4.11 | **H7 / H9 / H12 / H13 / H15** Restyle existing Horizon sections (hotspots, comparison slider, marquee, blog posts, email signup) using the schemes and shapes | CSS in `assets/re-overrides.css`, presets in `index.json` | Should | 1 d |
| 4.12 | Compose `index.json` in the final order with real content; add section **presets** so the merchant can re-add each one | `templates/index.json` | Must | 0.25 d |

**Acceptance:**

- The hero search lands on the right collection with the right filters applied (test every tab and filter combination).
- The LCP element is the hero image, at most 2.5 s on simulated mobile 4G; CLS under 0.05.
- Every section has a preset and an empty state; disabling animations shows the static layout.

---

## Stage 5 — PLP & PDP (9–12 days)

### 5A. PLP — `templates/collection*.json` (4–5 days)

| # | Task | Files | Est. |
| --- | --- | --- | --- |
| 5.1 | **L1** Collection hero (breadcrumbs, expressive title plus count, cut-out from `collection.metafields.custom.cutout_image`, sibling chips) | `sections/re-collection-hero.liquid` | 0.75 d |
| 5.2 | **L2** Search strip reusing `_re-search-form`, pre-filled from current filter params | Reuse 4.1 block | 0.5 d |
| 5.3 | **L3** Filter UI: bedrooms/bathrooms as pill toggles, price and area as range sliders, neighbourhood with search; restyle the drawer and the active-filter chips | Edit `blocks/filters.liquid` (presentation only), `assets/re-overrides.css`; log overrides | 1.5 d |
| 5.4 | Sort options (newest, price, area), result count, grid/list toggle restyled | `sections/main-collection.liquid` settings plus CSS | 0.25 d |
| 5.5 | **L5** Promo tile inserted at position N | `blocks/_re-grid-promo.liquid` | 0.5 d |
| 5.6 | **L6** Empty state (clear filters, saved-search signup, contact agent) | Edit the empty state in `main-collection` | 0.25 d |
| 5.7 | **L7** SEO intro and area-guide content | Reuse `section` + `text` in the template | 0.25 d |
| 5.8 | Alternate templates: `collection.rent.json`, `collection.new-projects.json` | `templates/` | 0.25 d |

**Acceptance:** Filtering, sorting, and pagination/infinite scroll keep URLs shareable and the browser back button works. 50+ products filter in under 1 s (server-rendered facets). Property cards show correct prices for sale, rent, and price on request.

### 5B. PDP — `templates/product*.json` (5–7 days)

| # | Task | Files | Est. |
| --- | --- | --- | --- |
| 5.9 | **P1** Breadcrumbs and actions bar (share through the Web Share API with copy-link fallback, favourite, print) | `blocks/_re-pdp-actions.liquid`, `assets/re-share.js` | 0.5 d |
| 5.10 | **P2** Bento gallery plus fullscreen lightbox plus tabs (Photos / Video / Floor plans / Tour); first image `fetchpriority="high"` | `sections/re-property-gallery.liquid`, reuse `zoom-dialog.js`, `media-gallery.js` | 1.5 d |
| 5.11 | **P3** Property header (badges, title, address link, price helper, possession date) | `blocks/_re-property-header.liquid` | 0.5 d |
| 5.12 | **P4** Key specs bar and **P6** specs table (`<dl>`, grouped) | `blocks/_re-property-specs.liquid`, `blocks/_re-specs-table.liquid` | 0.75 d |
| 5.13 | **P7** Amenities grid with show-all | `blocks/_re-amenities.liquid` | 0.5 d |
| 5.14 | **P8** Floor plans tabs | `blocks/_re-floor-plans.liquid` | 0.5 d |
| 5.15 | **P9** Virtual tour/video facade with the host allow-list | `blocks/_re-virtual-tour.liquid`, `assets/re-embed-facade.js` | 0.5 d |
| 5.16 | **P10** Location with map facade and neighbourhood highlights | `blocks/_re-location.liquid`, `snippets/re-map.liquid`, `assets/re-map.js` | 0.75 d |
| 5.17 | **P11** Mortgage/EMI calculator (clamped inputs, shop currency, hidden for rentals) | `blocks/_re-mortgage-calculator.liquid`, `assets/re-mortgage-calculator.js` | 0.75 d |
| 5.18 | **P12** Sticky enquiry card plus mobile bottom bar plus drawer form; hidden fields `contact[property]`, `contact[property_url]`, `contact[listing_type]`, `contact[agent]`; success and error states | `blocks/_re-enquiry-card.liquid`, `snippets/re-enquiry-form.liquid`, `assets/re-enquiry.js` (reuse `dialog.js`) | 1 d |
| 5.19 | **P13** FAQ from metaobjects plus **P14** similar properties plus **P15** recently viewed (restyle existing) | Reuse `accordion`, `product-recommendations`, `recently-viewed-products.js` | 0.5 d |
| 5.20 | **P16** JSON-LD (`RealEstateListing`, `Offer`, `Place`, `GeoCoordinates`) | `snippets/re-property-jsonld.liquid` | 0.25 d |
| 5.21 | Sold/rented behaviour (ribbon, alert form instead of enquiry, optional `noindex` from settings) | `layout/theme.liquid` meta hook, enquiry card | 0.25 d |
| 5.22 | Compose `product.json`, `product.rent.json`, `product.project.json`; remove `buy-buttons` from property templates | `templates/` | 0.25 d |

**Acceptance:**

- A test enquiry from the PDP arrives in the store inbox with the property title, URL, listing type, and agent.
- hCaptcha challenge appears on repeated submits; success state is announced to screen readers.
- The calculator matches a reference EMI calculator to within ±1 currency unit for 5 test cases.
- The map and tour load **no** third-party requests until clicked (verify in the DevTools Network tab).
- Rich Results Test validates the JSON-LD with no errors.
- PDP LCP at most 2.5 s and CLS under 0.05 on mobile.

---

## Stage 6 — Content & secondary pages (6–8 days)

| # | Page | Files | Est. |
| --- | --- | --- | --- |
| 6.1 | **Blog listing** (B1–B4): blog hero with tag chips, featured post, bento post grid with read time, newsletter | `sections/re-blog-hero.liquid`, edit `blocks/_blog-post-card.liquid` (log override), `templates/blog.json` | 1 d |
| 6.2 | **Blog detail** (A1–A8): article hero, reading typography, optional table of contents, share bar, "Properties in this article" from `article.metafields.custom.properties`, author box, related posts, comments, `BlogPosting` JSON-LD | `sections/re-article-hero.liquid`, `blocks/_re-article-properties.liquid`, `blocks/_re-author-box.liquid`, `assets/re-toc.js`, `templates/article.json` | 1.5 d |
| 6.3 | **Contact** (C1–C5): hero, contact method cards, extended form (enquiry type, budget, location, contact time, consent), offices with map facades, FAQ | `sections/re-contact-methods.liquid`, edit or extend `blocks/contact-form.liquid`, `templates/page.contact.json` | 1 d |
| 6.4 | **About** | `templates/page.about.json` (composed from Stage 3/4 sections) | 0.5 d |
| 6.5 | **Agents directory** plus **agent profile** metaobject page (profile, contact form preset to the agent, agent's listings) | `sections/re-agents-directory.liquid`, `sections/re-agent-profile.liquid`, `templates/page.agents.json`, `templates/metaobject/agent.json` | 1 d |
| 6.6 | **Neighbourhood guide** metaobject page | `sections/re-neighbourhood-hero.liquid`, `templates/metaobject/neighbourhood.json` | 0.75 d |
| 6.7 | **Sell / valuation** page with valuation form | `templates/page.sell.json` (reuse the contact form with valuation fields) | 0.5 d |
| 6.8 | **FAQ** page (category tabs, `FAQPage` JSON-LD) | `sections/re-faq.liquid`, `templates/page.faq.json` | 0.5 d |
| 6.9 | **Search results** (property cards plus articles, filters) | `templates/search.json`, CSS | 0.25 d |
| 6.10 | **404**, **list-collections** (bento), **password** | `templates/404.json`, `templates/list-collections.json`, `templates/password.json` | 0.5 d |

**Acceptance:** Every page is reachable from navigation, renders with real content, has a unique meta title/description, and passes the Definition of Done. Contact and valuation forms deliver every field.

---

## Stage 7 — Enhancements, QA & launch (6–9 days)

### 7A. Enhancements (can move after launch if time is short)

| # | Task | Files | Est. |
| --- | --- | --- | --- |
| 7.1 | Shortlist page: renders favourites through the Section Rendering API | `sections/re-shortlist.liquid`, `templates/page.shortlist.json` | 0.75 d |
| 7.2 | Compare (up to 3 properties side by side) | `sections/re-compare.liquid`, `assets/re-compare.js`, `templates/page.compare.json` | 1 d |
| 7.3 | **L4** PLP map view (current page only, facade, at most 48 pins) | `sections/re-collection-map.liquid`, `assets/re-map.js` | 1.5 d |
| 7.4 | CRM integration through Shopify Flow or a vetted app (no keys in the theme) | Admin / app config | 0.5–1 d |
| 7.5 | Translations for the additional launch languages; RTL check if needed | `locales/*.json` | 0.5 d |

### 7B. QA (3–4 days)

| # | Check | Tool / method | Pass criteria |
| --- | --- | --- | --- |
| 7.6 | Static analysis | `shopify theme check` | 0 errors |
| 7.7 | Cross-browser and device testing | iOS Safari, Android Chrome, Chrome, Firefox, Safari, Edge at 360/768/1024/1440/1920 | No layout or functional defects |
| 7.8 | Accessibility | axe DevTools, keyboard-only pass, VoiceOver and NVDA smoke test | WCAG 2.2 AA, 0 critical axe issues |
| 7.9 | Performance | Lighthouse (mobile) and WebPageTest on home, PLP, PDP, blog post | Perf ≥ 85, A11y ≥ 95, SEO ≥ 95, LCP ≤ 2.5 s, CLS < 0.05 |
| 7.10 | Data edge cases | Sample products from Stage 2.7 | No Liquid errors, sensible fallbacks |
| 7.11 | Forms end-to-end | Submit every form type | Every field arrives; spam protection works |
| 7.12 | SEO | Rich Results Test, meta audit, sitemap, canonical URLs | No errors; unique titles |
| 7.13 | Security review | Grep for keys/tokens, review iframe allow-list, escaping audit, third-party script audit | No secrets; all embeds allow-listed |
| 7.14 | Theme editor | Merchant walkthrough on staging | All sections editable without dev help |

### 7C. Launch (1 day)

| # | Task |
| --- | --- |
| 7.15 | Freeze `main`, tag the release `v1.0.0`, write the changelog |
| 7.16 | Duplicate the current live theme as a backup |
| 7.17 | Push to a new unpublished theme, copy merchant settings, run a final smoke test |
| 7.18 | URL redirects from any old site (Online Store → Navigation → URL redirects) |
| 7.19 | Analytics: GA4 / Meta pixel through Shopify Customer Events, plus a lead conversion event on form success |
| 7.20 | Publish; monitor for 48 h (forms, 404s, Core Web Vitals in Search Console) |
| 7.21 | Handover: merchant guide (adding a property, agents, areas, FAQs, using sections), `README` update |

**Rollback plan:** Republish the backup theme from 7.16 (takes under 1 minute). The data layer from Stage 2 is theme-independent, so rolling back loses no content.

---

## Risk register

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Data model changes after Stage 2 | Rework across card, PDP, filters | Freeze at the end of Stage 0; isolate metafield access in `re-property-*` snippets so a change touches one place |
| Horizon upgrade conflicts | Lost core edits | `re-` prefixed files, minimal core edits logged in `core-overrides.md` |
| Cut-out imagery not ready | Design looks flat | Asset plan in 0.7; shapes still render with regular photos as a fallback |
| Pastel colours fail contrast | Accessibility failure | Contrast check on every scheme in Stage 3A |
| Heavy third-party apps | Performance budget broken | App review before install; Lighthouse in CI |
| Map API costs or key leakage | Cost, abuse | Keyless embed or OpenStreetMap by default; a referrer-restricted key only if needed |
| Lead spam | Agent time wasted | Native hCaptcha; optional honeypot field |
| Lotio licence infringement | Legal | Design reference only; no code or asset copying; original illustrations |

---

## Weekly milestone view (single developer, about 9–10 weeks)

| Week | Milestone |
| --- | --- |
| 1 | Stage 0 sign-off, Stage 1 done, Stage 2 started |
| 2 | Stage 2 done, Stage 3A–3B done |
| 3 | Stage 3C done; global look live on staging (**client review 1**) |
| 4 | Stage 4 home page (Must items) |
| 5 | Stage 4 complete; Stage 5A PLP done (**client review 2**) |
| 6–7 | Stage 5B PDP done; leads flowing (**client review 3**) |
| 8 | Stage 6 content pages |
| 9 | Stage 7A enhancements and 7B QA |
| 10 | Stage 7C launch and handover |
