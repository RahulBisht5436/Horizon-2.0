# Header & Footer Implementation Plan

Companion to [`real-estate-implementation-plan.md`](./real-estate-implementation-plan.md) and [`implementation-stages.md`](./implementation-stages.md). This document replaces the short header/footer notes in Stage 3C (tasks 3.17–3.20) with a full build spec.

**Goal:** rebuild the global header and footer so navigation feels like the Taiga **Hehku** preset — a 3-step header, a sliding panel menu, and a blurred page behind it — while keeping this store’s real-estate content, Horizon architecture, and original code.

> Taiga / Hehku is a paid, licensed theme. Use it as a **motion and layout reference only**. Do not copy Taiga Liquid, CSS, JS, SVG, fonts, or images into this repo. Screenshots of the demo stay local.

Reference: [Hehku preset](https://themes.shopify.com/themes/taiga/presets/hehku) · live demo [taiga-demo-hehku.myshopify.com](https://taiga-demo-hehku.myshopify.com/)

---

## 1. What the reference actually does

Observed on the Hehku demo (desktop 1440 px and ~820 px) and on the Theme Store mobile preview.

### 1.1 Closed header (step 0 / rest state)

| Trait | Hehku behaviour | Real-estate translation |
| --- | --- | --- |
| Announcement | Thin marquee above the header | Keep Horizon announcement; optional open-house countdown |
| Overlay header | Transparent over the hero; solid after scroll | Enable transparent header on home, collection, product |
| Layout | Hamburger + a few top links on the left, logo centre, search / account / cart on the right | Same skeleton. Top links: Buy, Rent, New projects. Actions: search, shortlist, call / list-property |
| Sticky | Header hides on scroll down, returns on scroll up | Reuse Horizon `scroll-up` sticky |
| Desktop mega menu | Hovering a top link drops a mega panel and blurs the page under the header | Optional. The signature interaction is the drawer, not the mega menu |

### 1.2 The 3-step menu (the request)

The open menu is three visual steps, not a single drawer:

```
┌──────────────┬──────────────────┬─────────────────────────┐
│ STEP 1       │ STEP 2           │ STEP 3                  │
│ Primary      │ Nested panel     │ Blurred page            │
│ panel        │                  │                         │
│ logo     [x] │ Shop         [<] │  (hero / listing still  │
│              │                  │   visible, out of focus)│
│ Shop     [>] │ By category      │                         │
│ Bestsellers  │ Cleansers        │                         │
│ Bundles      │ Toners           │                         │
│ About        │ …                │                         │
└──────────────┴──────────────────┴─────────────────────────┘
```

**Step 1 — Primary panel**

- Slides in from the left.
- Header row: logo left, close (×) right.
- Top-level links with a trailing chevron when they have children.
- Hairline dividers between groups.
- Utility row pinned to the bottom: country / language, phone, WhatsApp.
- When a child panel is open on desktop, this panel shifts to a slightly darker wash, the active link becomes a white pill that visually joins step 2, the chevron flips, and the other links fade to ~35% opacity.

**Step 2 — Nested panel**

- Desktop (≥ 1024 px): sits **beside** step 1, same width, white surface. Title of the parent link, back chevron on the right.
- Mobile / tablet (< 1024 px): slides **over** step 1. Header becomes `[<]  Title  [×]`.
- Content is grouped: bold group label, then child links. Groups separated by a full-width rule.
- A third menu level opens as another nested panel (same motion), so Shopify’s 3-level menus still work.

**Step 3 — Blurred page**

- The rest of the viewport stays visible.
- Overlay: `backdrop-filter: blur(4px)` plus a 10% black wash (Hehku values).
- Clicking the blurred area closes the whole menu.
- The page does not scroll while the menu is open.

### 1.3 Motion (measured)

| Motion | Hehku value | Our target |
| --- | --- | --- |
| Panel slide | `transform` + `opacity`, `0.3s ease-in-out` | `0.36s` with `--re-ease-out` (`cubic-bezier(0.22, 1, 0.36, 1)`) so it feels slightly softer |
| Overlay fade | `0.2s ease-out` | `0.28s`, blur and wash animate together |
| Link hover | Underline grows left → right in `0.2s`; chevron opacity 0.35 → 1 | Same, using the store foreground colour |
| Active parent | Pill background, 8–12 px nudge toward the child panel, chevron rotate | Same, pill uses cream / white against the panel wash |
| Inactive siblings | Opacity `0.35` | Same |
| Open stagger | Links fade/slide in after the panel | 30 ms stagger, max 8 items, then no extra delay |
| Reduced motion | Transitions removed | Instant open/close, no stagger, no underline grow |

### 1.4 Footer

Hehku footer, top to bottom:

1. **Newsletter band** — large centred heading, one-line subcopy, single email field.
2. **Link columns** — 3–4 columns on desktop; accordion (`<details>`) on mobile, open on desktop.
3. **Brand close** — oversized wordmark spanning the footer width.
4. **Utility row** — country selector, payment icons, legal, back to top.

Background is a soft brand wash (blush on Hehku), not a heavy dark slab. Columns are quiet: bold heading, muted links, generous gap.

---

## 2. Current Horizon state (what we are changing)

| Surface | Today | Gap vs this plan |
| --- | --- | --- |
| Header bar | `sections/header.liquid`, sticky, optional transparent | No Hehku layout, no persistent hamburger on desktop, no blur-on-open |
| Desktop menu | `blocks/_header-menu.liquid` + `assets/header-menu.js` mega menu | Fine as a secondary path; not the 3-step experience |
| Mobile drawer | `snippets/header-drawer.liquid` + `assets/header-drawer.js` | Submenu covers the first panel at every width (`position: absolute; width: 100%`). Overlay is a dim, not a 4 px blur. No side-by-side step 2 |
| Footer | `sections/footer.liquid` block grid + `footer-utilities` | Already dark navy with newsletter. Missing oversized wordmark, accordion columns, office block, licence line |
| Floating contact | `sections/re-floating-contact.liquid` | Keep. Hide it while the menu is open |

Horizon already has focus trapping, Escape-to-close, and `details` drawers. Reuse those primitives. Do not keep fighting the current drawer CSS into a side-by-side layout — the 3-step menu is a new component.

---

## 3. Design decisions

1. **New `re-` files, not a rewrite of Horizon’s drawer.** The 3-step menu is `snippets/re-nav-drawer.liquid` + `assets/re-nav-drawer.js` + `assets/re-nav-drawer.css`. Horizon’s `header-drawer` stays in the codebase but is not rendered while the new menu is enabled.
2. **Hamburger stays visible on desktop**, matching Hehku. Desktop may also show 3–4 top-level text links. Those links can open the same 3-step menu at step 2, or a Horizon mega menu. Default: top links open the 3-step menu so there is one navigation system.
3. **Shopify menus remain the source of truth.** Step 1 = `main-menu` top level. Step 2 = children. Step 3 = grandchildren. Group labels are child links that themselves have children (`By category` → Cleansers, Toners…).
4. **Promo content is optional blocks**, not hard-coded. A featured property card can sit at the bottom of step 2, matching the existing mega-menu promo idea (G7).
5. **Real-estate palette, Hehku motion.** Cream panels, navy type, coral accent on the active pill / CTA. Do not import Hehku green or blush unless the merchant picks those colours.
6. **Cart stays hidden** when `enable_cart` is off (lead-gen store). Shortlist heart and “List your property” take that slot.
7. **Footer stays in the footer group**, composed from existing Horizon blocks plus two new `re-` blocks. No second footer framework.

---

## 4. Header — target UI

### 4.1 Bar layout

**Desktop (≥ 1024 px)**

```
[≡]  Buy   Rent   New projects          LOGO          [⌕] [♡] [List property]
```

**Mobile**

```
[≡]                    LOGO                    [⌕] [♡]
```

Settings:

- Logo position: left or centre (default centre, Hehku-like).
- Show hamburger on desktop: on by default.
- Transparent on home / collection / product.
- Sticky: always, or hide on scroll down.
- Header CTA: label + link, default “List your property” → `/pages/sell`.
- Phone button: uses `settings.re_phone`, sanitised.

### 4.2 Step 1 content

Render `section.settings.menu` (or the header-menu block’s menu):

- Link with children → `<button>` that opens step 2. `aria-expanded`, `aria-controls`.
- Link with no children → `<a>`.
- Current page: `aria-current="page"`.
- Bottom utilities: localization (if enabled), call, WhatsApp, optional secondary menu (About, Journal, Contact).

### 4.3 Step 2 content

For parent link `L`:

- Header: back button (mobile), title (`L.title`, links to `L.url` if it is a real URL), close.
- If children have no grandchildren: flat list.
- If children have grandchildren: each child is a **group**. Group title can link to the child URL. Grandchildren list underneath.
- Optional promo block: featured product (property card, compact) or image + heading + link.
- “View all {L.title}” text link at the bottom when `L.url` is not `#`.

### 4.4 Step 3 overlay

- Full-viewport button, `aria-label` = close menu.
- `backdrop-filter: blur(var(--re-nav-blur))`.
- Fallback when `backdrop-filter` is unsupported: stronger wash (`rgb(29 43 58 / 0.45)`), no blur.
- `prefers-reduced-transparency`: same fallback.

### 4.5 Open / close sequence

**Open**

1. Lock scroll (`overflow: hidden` on `html`, restore scroll position on close).
2. Fade overlay in.
3. Slide step 1 from `translateX(-100%)` to `0`.
4. Stagger step 1 links.
5. Move focus to the close button.
6. Trap focus inside the open panels.
7. Hide floating contact.

**Open step 2**

1. Desktop: slide step 2 from the right edge of step 1; wash step 1; fade siblings.
2. Mobile: slide step 2 over step 1.
3. Move focus to the step 2 heading.
4. `Escape` goes back one step; second `Escape` closes.

**Close**

1. Reverse slides.
2. Restore focus to the hamburger.
3. Unlock scroll.
4. Show floating contact.

Theme editor: `shopify:section:load` re-binds the component. Selecting the header in the editor must not leave the page scroll-locked.

---

## 5. Footer — target UI

```
┌──────────────────────────────────────────────────────────┐
│  Find your next home                                     │
│  New listings, first.            [ email          → ]    │
├────────────┬────────────┬────────────┬───────────────────┤
│ Buy        │ Rent       │ Company    │ Visit             │
│ Villas     │ Apartments │ About      │ Office address    │
│ Apartments │ Villas     │ Agents     │ Phone / WhatsApp  │
│ Plots      │ Commercial │ Journal    │ Hours             │
│ Commercial │            │ Sell       │                   │
├────────────┴────────────┴────────────┴───────────────────┤
│                                                          │
│                    WORDMARK                              │
│                                                          │
├──────────────────────────────────────────────────────────┤
│ ©  Store    Privacy  Terms     Licence no.     Back to top│
└──────────────────────────────────────────────────────────┘
```

Rules:

- Newsletter uses Shopify `{% form 'customer' %}` (already in the email-signup block).
- Menu columns use the existing `menu` block, accordion on mobile, open on desktop.
- New `blocks/re-office.liquid`: heading, address, hours, phone, WhatsApp. Phone through `re-sanitize-phone`.
- New `blocks/re-footer-wordmark.liquid`: store name or logo, large type, `aria-hidden` if the header already exposes the name. Optional slow fade-up on scroll via `re-reveal.js`.
- Utility row: copyright, policy list, socials, optional licence / RERA line from a setting, back-to-top button.
- Colour: merchant setting. Default **cream footer** (Hehku-like) with navy type. Dark navy remains available for the current look.
- Floating contact stays in the footer group and sits above the footer, not inside it.

---

## 6. Information architecture (menus to create in Admin)

Create these in **Online Store → Navigation** before UI work. Handles are suggestions.

**Main menu (`main-menu`)**

| Step 1 | Step 2 groups | Step 3 examples |
| --- | --- | --- |
| Buy | By type · By bedrooms · By neighbourhood | Villa, Apartment, Plot, Commercial · 1–4+ · area collections |
| Rent | Same shape as Buy | Rent collections |
| New projects | By city · By status | Launching, Under construction, Ready |
| Sell | — | Links to `/pages/sell` |
| Agents | — | `/pages/agents` |
| Journal | — | Blog |
| Contact | — | `/pages/contact` |

**Footer menus**

- `footer-buy`, `footer-rent`, `footer-company`

Empty menus must render a short empty state in the editor, not a Liquid error.

---

## 7. Files

### 7.1 New files

| File | Role |
| --- | --- |
| `snippets/re-nav-drawer.liquid` | Markup for overlay, step 1, step 2/3 panels, utilities |
| `snippets/re-nav-panel.liquid` | One nested panel; called recursively up to 3 levels |
| `snippets/re-nav-promo.liquid` | Optional featured property / image promo |
| `assets/re-nav-drawer.js` | Web component: open, close, step, focus trap, reduced motion |
| `assets/re-nav-drawer.css` | Panel layout, blur, stagger, pill active state |
| `blocks/re-office.liquid` | Footer office block |
| `blocks/re-footer-wordmark.liquid` | Oversized footer wordmark |
| `blocks/re-back-to-top.liquid` | Back to top control |
| `assets/re-header.css` | Header bar restyle: transparent, sticky, CTA |

### 7.2 Core edits (log each in `docs/core-overrides.md`)

| File | Change |
| --- | --- |
| `sections/header.liquid` | Render `re-nav-drawer` instead of the mobile drawer when the new setting is on; add CTA / phone; keep Horizon sticky + transparent logic |
| `blocks/_header-menu.liquid` | Setting: menu style `re_steps` (default) vs existing mega menu |
| `sections/header-group.json` | Transparent home header, hamburger on, announcement copy |
| `sections/footer.liquid` | Allow the new footer blocks |
| `sections/footer-group.json` | Newsletter, 3 menus, office, wordmark, utilities |
| `sections/footer-utilities.liquid` | Licence line + back to top if not done as blocks |
| `locales/en.default.json` | Menu, close, back, view all, back to top, licence |
| `locales/en.default.schema.json` | New setting labels |
| `layout/theme.liquid` | Load `re-header.css` / `re-nav-drawer.css` once (or load from the header section) |

Do not edit `assets/header-drawer.js` except if a bug appears while both drawers exist. Prefer leaving it unused.

### 7.3 Component contract (`re-nav-drawer`)

```text
<re-nav-drawer>
  overlay button
  panel step 1
  panel step 2 (one per top-level parent, hidden until opened)
  panel step 3 (one per second-level parent, hidden until opened)
</re-nav-drawer>
```

JS responsibilities only:

- open / close / goToStep / back
- focus trap and restore
- Escape handling
- scroll lock
- `prefers-reduced-motion` class
- editor re-init

No fetch, no Storefront API, no analytics payloads with PII.

---

## 8. Settings

Add to the header section (or a “Navigation” group):

| ID | Type | Default | Purpose |
| --- | --- | --- | --- |
| `re_nav_style` | select: `steps` / `horizon` | `steps` | Switch back to stock Horizon if needed |
| `re_show_desktop_hamburger` | checkbox | true | Hehku-style desktop menu button |
| `re_panel_width` | range 320–480 px | 400 | Step 1 and step 2 width |
| `re_overlay_blur` | range 0–16 px | 4 | Step 3 blur |
| `re_overlay_opacity` | range 0–40 % | 10 | Step 3 wash |
| `re_header_cta_label` | text | List your property | Header CTA |
| `re_header_cta_link` | url | `/pages/sell` | Header CTA |
| `re_show_header_phone` | checkbox | true | Phone action |

Footer section / blocks:

| ID | Purpose |
| --- | --- |
| `re_footer_scheme` | cream / dark |
| `re_licence_text` | Optional licence line |
| Wordmark block: text or logo, size | Brand close |
| Office block: address, hours, phone, WhatsApp | Visit column |

All colour still comes from Horizon schemes plus existing `--re-*` tokens.

---

## 9. Build order

Work in this order. Each row is one PR, under ~600 lines excluding JSON and locales.

| # | Task | Done when |
| --- | --- | --- |
| HF0 | Capture Hehku reference: closed header, step 1, step 2 desktop, step 2 mobile, footer, reduced-motion notes | Local screenshot folder, not committed if licensing is a concern |
| HF1 | Create Admin menus and footer pages listed in §6 | Menus exist; header still Horizon |
| HF2 | Tokens + `re-header.css`: transparent home header, sticky, CTA, phone, hide cart when disabled | Every template shows the new bar; drawer still Horizon |
| HF3 | `re-nav-drawer` markup + CSS, no JS: step 1 visible in a static open state in the editor | Panels match the 3-column desktop layout at 1440 px |
| HF4 | `re-nav-drawer.js`: open/close, overlay blur, scroll lock, focus, Escape | Keyboard and pointer both work; reduced motion is instant |
| HF5 | Step 2 / step 3: desktop side-by-side, mobile drill-down, group labels, view-all, promo | Buy → By type → Villa works at 360, 768, 1024, 1440 |
| HF6 | Desktop top links open the matching step 2 panel; optional Horizon mega menu setting | One active nav system at a time |
| HF7 | Footer compose: newsletter, menus, office, wordmark, utilities, licence, back to top | Footer matches §5 on desktop and mobile |
| HF8 | Wire floating contact to hide while the menu or search is open | No overlap with the drawer |
| HF9 | Locales, Theme Check, contrast, Lighthouse on home | Stage exit criteria below |

HF2 can ship before the drawer. HF3–HF5 are the critical path.

**Estimate:** 5–7 developer days after menus exist. HF4 + HF5 are most of the time.

---

## 10. Accessibility

- Menu button: `aria-expanded`, `aria-controls`, accessible name “Menu”.
- Open drawer: `role="dialog"` `aria-modal="true"` `aria-label` from locale.
- Step 2 / 3: heading focused on open; back button named “Back to {parent}”.
- Overlay is a real `<button>`, not a clickable `div`.
- Focus trap while open; restore to the control that opened the menu.
- Visible focus ring on every link and button, including the active pill.
- Contrast: cream panel + navy text; faded siblings at 0.35 opacity are **not** used as the only indicator — the active pill and `aria-expanded` carry the state. Faded links must still meet 3:1 against the panel, or fading is limited to 0.55.
- Accordion footer columns: native `<details>` / `<summary>`.
- `prefers-reduced-motion`: no slide, no stagger, no underline animation.
- `prefers-reduced-transparency`: solid overlay fallback.

---

## 11. Performance

- Drawer CSS/JS load with the header, deferred. No extra library.
- Promo images: `image_url` + `srcset` + `sizes`, `loading="lazy"`. Do not lazy-load the header logo.
- Blur is applied only while the menu is open (`backdrop-filter` on the overlay). Do not blur the whole page on scroll.
- Avoid `filter: blur()` on the page content itself; it is more expensive than blurring the overlay.
- Wordmark is text or one SVG/logo, not a large PNG.
- CLS: header height stays measured by existing `measure-header-heights`. Opening the menu must not shift layout.

Budget: header interaction INP under 200 ms; no long task over 50 ms on open.

---

## 12. Security & privacy

- Escape every menu title and URL attribute.
- CTA and promo links come from theme settings / Shopify URLs only.
- Phone and WhatsApp through `re-sanitize-phone`. WhatsApp links are `https://wa.me/` only.
- Newsletter is Shopify’s customer form. No third-party embed.
- No API keys. No PII in `localStorage`.
- Back-to-top is a button that calls `window.scrollTo`, not an external script.

---

## 13. Acceptance criteria

**Header bar**

- Transparent over the home hero; solid and readable after scroll.
- Sticky hide-on-scroll-down works, and the header returns on scroll up.
- Cart icon hidden when cart is disabled; shortlist and CTA still reachable.
- Works in the theme editor: settings update live.

**3-step menu**

- Desktop: step 1 and step 2 sit side by side; step 3 is the blurred page (the Theme Store screenshot).
- Mobile: step 2 covers step 1; back returns to step 1; close dismisses everything.
- Overlay click, ×, and Escape all close. Focus returns to the hamburger.
- 3-level menus reach step 3. 1-level items navigate immediately.
- `prefers-reduced-motion` opens and closes with no animation.
- No background scroll while open. No layout jump on open or close.

**Footer**

- Newsletter submit succeeds and tags the customer.
- Columns accordion on mobile, expanded on desktop.
- Office phone / WhatsApp links work and are sanitised.
- Wordmark, licence line, policies, and back to top render.
- Floating contact does not cover footer links on a 360 px screen, and hides while the menu is open.

**Quality bar**

- `shopify theme check`: 0 errors.
- Keyboard-only pass on header, menu, footer form.
- Home Lighthouse mobile: Performance ≥ 85, Accessibility ≥ 95.
- Screenshots at 360, 768, 1024, 1440 for closed header, step 1, step 2, footer.

---

## 14. Out of scope

- Copying Hehku assets, CSS class names, or JS.
- Rebuilding search, cart drawer, or predictive search (restyle only if the new header spacing requires it).
- Mega-menu redesign beyond the optional promo card.
- Account drawer, localisation modal internals.
- Page templates. This plan is global chrome only.

---

## 15. Open questions

1. Desktop top links: open the 3-step menu (recommended), or keep Horizon mega menus on hover?
2. Footer colour: cream / Hehku-like (recommended for this reference) or keep the current dark navy?
3. Should the oversized wordmark be the store name, the logo, or both?
4. Licence line: required at launch (RERA / brokerage number), or optional setting only?
5. Confirm header CTA label: “List your property”, “Sell”, or “Enquire”.
