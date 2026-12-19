# Horizon 2.0

A Shopify Online Store 2.0 theme based on Shopify's [Horizon](https://github.com/Shopify/horizon) theme (v4.5.1), being customised into a real estate storefront inspired by the Lotio "Nuzzle" preset. Properties are Shopify products described by `property.*` metafields, and the site is enquiry-led rather than checkout-led.

## Real estate customisation

- Plans: [`docs/real-estate-implementation-plan.md`](docs/real-estate-implementation-plan.md) and [`docs/implementation-stages.md`](docs/implementation-stages.md).
- Admin setup (metafields, collections, filters): [`docs/data-model.md`](docs/data-model.md).
- Edits to stock Horizon files: [`docs/core-overrides.md`](docs/core-overrides.md).
- Custom code uses the `re-` prefix (`sections/re-*.liquid`, `blocks/_re-*.liquid`, `snippets/re-*.liquid`, `assets/re-*`), brand settings live under **Theme settings > Real estate**, and storefront strings live under the `real_estate` key in `locales/`.

Status: global design system and home page done (Stages 1, 3 and 4). Property listing, property detail, blog, contact and other pages are next.

## Overview

| Item | Value |
| --- | --- |
| Base theme | Horizon by Shopify |
| Theme version | 4.5.1 |
| Architecture | Online Store 2.0 (JSON templates, sections, theme blocks) |
| Source | Theme export from `app-dev-rb.myshopify.com` (19 Dec 2026) |

## Project structure

```
.
├── assets/      # JavaScript, CSS, and static files (~125 files)
├── blocks/      # Reusable theme blocks (~95 files)
├── config/      # settings_schema.json and settings_data.json (global theme settings)
├── layout/      # Top-level layouts (theme.liquid, password.liquid)
├── locales/     # Storefront and schema translation files
├── sections/    # Section files (~43 files)
├── snippets/    # Reusable Liquid snippets (~146 files)
└── templates/   # JSON templates (index, product, collection, cart, blog, article, search, page, 404, ...)
```

## Prerequisites

- A [Shopify store](https://www.shopify.com/) (a development store is recommended)
- [Shopify CLI](https://shopify.dev/docs/api/shopify-cli) 3.x
- [Node.js](https://nodejs.org/) (LTS) and Git

```bash
npm install -g @shopify/cli@latest
```

## Getting started

```bash
# Clone the repository
git clone https://github.com/RahulBisht5436/Horizon-2.0.git
cd Horizon-2.0

# Start a local development server with hot reload
shopify theme dev --store <your-store>.myshopify.com
```

Useful commands:

```bash
shopify theme check                                      # Lint the theme with Theme Check
shopify theme push --unpublished --theme "Horizon 2.0"   # Upload as a new unpublished theme
shopify theme pull                                       # Pull the latest changes from a store theme
shopify theme publish                                    # Publish a theme
```

## Development guidelines

- Prefer editing via sections and blocks so merchants can still customize in the theme editor.
- Keep user-facing strings in `locales/` rather than hardcoding them in Liquid.
- Run `shopify theme check` before every commit.
- `config/settings_data.json` holds store-specific settings; review it carefully before pushing to a production store, as it can overwrite merchant configuration.
- Never commit API keys, access tokens, or other secrets.

## Contributing

1. Create a feature branch from `main`.
2. Make your changes and run `shopify theme check`.
3. Open a pull request describing the change and how you tested it.

## Credits and license

Horizon is created by [Shopify](https://www.shopify.com/). Refer to the upstream [Horizon repository](https://github.com/Shopify/horizon) for its license and terms. Customizations in this repository are maintained by [RahulBisht5436](https://github.com/RahulBisht5436).
