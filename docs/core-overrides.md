# Core Horizon overrides

Every edit to a stock Horizon file is listed here so Horizon upgrades can be re-applied deliberately. New `re-*` files are not listed.

| File | Change | Reason |
| --- | --- | --- |
| `layout/theme.liquid` | Renders `re-theme-styles` in `<head>` | Loads real estate tokens, serif accent font, base CSS, and the reveal script on every page |
| `blocks/_product-card.liquid` | Adds `_re-property-details` to the allowed child blocks | Lets the product card show property price, location, badges and specs |
| `config/settings_schema.json` | Appends a "Real estate" settings group | Brand accent colours, serif font, area unit, price format, contact details |
| `config/settings_data.json` | Fonts, palette, radii, button style, footer colours | Nuzzle-inspired design tokens |
| `locales/en.default.json` | Adds the `real_estate` key | Storefront strings for new components |
| `sections/footer-group.json` | Footer copy, dark background, floating contact section | Real estate footer |
| `templates/index.json` | Replaced with the real estate home page | Stage 4 |
| `sections/header.liquid` | 3-step nav setting, CTA, transparent defaults stay in header-group | Hehku-style header |
| `blocks/_header-menu.liquid` | Renders `re-nav-drawer` unless menu style is Horizon; desktop parent links open step 2 | 3-step menu |
| `sections/header-group.json` | Transparent header, centred logo, 3-step nav settings | Hehku-style header |
| `sections/footer.liquid` | Allows office, wordmark, back-to-top blocks and a licence line | Hehku-style footer |
| `sections/footer-group.json` | Cream footer, menus, office, wordmark, utilities | Hehku-style footer |
| `snippets/re-theme-styles.liquid` | Loads `re-header.css` and `re-footer.css` | Global chrome styles |
