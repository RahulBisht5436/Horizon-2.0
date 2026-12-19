# Horizon 2.0 — Real Estate Theme Implementation Plan

Goal: turn this Horizon 4.5.1 base into a real estate storefront with the visual language of the Lotio "Nuzzle" preset (by Xotiny), without buying or copying Lotio code.

> Lotio is a paid, licensed theme. We reproduce the *design direction* (shapes, type treatment, bento layouts) with our own code on top of Horizon. No Lotio Liquid, CSS, JS, or images may be copied into this repo.

---

## 1. Design analysis — what makes Nuzzle look like Nuzzle

Sources: the Theme Store listing, the Xotiny Lotio docs, and the v2.0.0 changelog. The live demo was not reachable for automated inspection, so take screenshots of the demo by hand (desktop and mobile, every page) before design sign-off.

| Nuzzle signature | What it means visually | Real estate translation |
| --- | --- | --- |
| Colorful cut-out shape accents | Cut-out (background-removed) images sitting on soft colored geometric shapes (blobs, arches, circles, pills) | Cut-out house / building / interior-furniture images on pastel arch and blob shapes. Arches double as "doorway" motifs. |
| Expressive type and stickers | Contrasting font pairs (bold sans + italic serif), small inline images inside headlines, rotated "sticker" badges | "Find your [image of house] *dream* home". Stickers: "New listing", "Just sold", "Virtual tour", "0% brokerage". |
| Bento-style category showcase | Asymmetric card grid, mixed card sizes, soft background shapes behind cut-outs | Property-type bento: Villas (large), Apartments, Plots, Commercial, Rentals, New projects. |
| Warm, playful palette | Light, warm backgrounds, saturated accent colors, rounded corners everywhere | Keep the warmth but tone it down for trust: cream base, deep navy or forest text, one warm accent (coral or terracotta), one calm accent (sage or sky). |
| Motion | Entrance and scroll animations, text-rise headings, morphing mega menu; static when reduced motion is on | Same, gated by Horizon's animation settings and `prefers-reduced-motion`. |
| Commerce features | Quick view, recently viewed, mega menu with promos, filters, infinite scroll, breadcrumbs, sticky header, hotspots, before/after, countdown, trust strip, press marquee, testimonials, FAQ | Quick view becomes a property preview, recently viewed becomes recently viewed properties, hotspots become floor-plan or neighbourhood hotspots, before/after becomes renovation or staging comparisons, countdown becomes open-house or launch countdown. |

### Design tokens to define (Figma first, then `config/settings_data.json`)

- **Typography:** Headings in a geometric sans (for example Manrope or Plus Jakarta Sans) at weight 700–800. Accent words in an italic serif (for example Source Serif 4 Italic or Fraunces Italic). Body in the same sans at 400. All fonts must come from the Shopify font library so they load from Shopify's CDN.
- **Color schemes:** Use Horizon's scheme system. Plan for 6 schemes: 1 cream base, 2 white card, 3 accent warm, 4 accent calm, 5 dark (footer and CTA band), 6 inverse/overlay. Keep light schemes first and dark schemes after.
- **Shape tokens:** A shape library as inline SVG snippets: `arch`, `blob-1`, `blob-2`, `circle`, `pill`, `squiggle`, `star-sticker`. Each takes a color variable.
- **Radius:** Large radius (24–32px) on cards and media, full pill on buttons and badges.
- **Spacing scale:** Reuse Horizon's section padding settings; don't add a parallel system.

---

## 2. Architecture decisions

### 2.1 Data model (most important decision)

Shopify has no native "property" object. Options:

| Option | Pros | Cons |
| --- | --- | --- |
| **A. Property = Product, attributes = metafields (recommended)** | PLP filtering and sorting, search, predictive search, recommendations, recently viewed, collections, and the theme editor all work natively. Search & Discovery app can filter on metafields. | Product "price" and "add to cart" semantics have to be adapted; inventory needs care. |
| B. Property = Metaobject with its own page template | Clean data model | No native filtering, search, or collection pages. We would have to rebuild PLP and search. |
| C. External IDX/MLS feed rendered via app proxy | Live MLS data | Heavy integration, licensing, SEO and performance cost. Phase 3 at most. |

**Decision: Option A**, with metaobjects for supporting entities.

#### Product (property) metafields — namespace `property`

| Key | Type | Used for |
| --- | --- | --- |
| `listing_type` | single line text, choices: Sale / Rent / Lease | Filter, badge, price label |
| `status` | choices: Available / Under offer / Sold / Rented | Badge, CTA state |
| `property_type` | choices: Villa / Apartment / Plot / Commercial / Townhouse | Filter, bento |
| `bedrooms` | integer | Filter, card spec |
| `bathrooms` | decimal | Filter, card spec |
| `area_sqft` | integer | Filter, card spec |
| `plot_area_sqft` | integer | Spec table |
| `year_built` | integer | Spec table |
| `furnishing` | choices: Furnished / Semi / Unfurnished | Filter |
| `parking` | integer | Spec table |
| `address` | multi-line text | PDP, map caption |
| `latitude`, `longitude` | decimal | Map |
| `neighbourhood` | metaobject reference → `neighbourhood` | PDP, PLP filter |
| `agent` | metaobject reference → `agent` | PDP agent card |
| `amenities` | list of metaobject references → `amenity` | Amenity grid with icons |
| `floor_plans` | list of file references (images/PDF) | Floor plan tabs |
| `virtual_tour_url` | URL | Tour embed (allow-listed hosts only) |
| `video` | file reference (video) | Media gallery |
| `brochure` | file reference (PDF) | Download CTA |
| `price_on_request` | boolean | Hides price |
| `rent_period` | choices: month / year | Price suffix |
| `maintenance_fee` | money | Spec table |
| `possession_date` | date | Badge / spec |
| `rera_or_license_id` | single line text | Compliance line (market-dependent) |

#### Metaobjects

- **`agent`**: name, photo, title, phone, email, WhatsApp, bio (rich text), languages, license number, socials.
- **`neighbourhood`**: name, hero image, cut-out image, description, highlights (list), linked collection, lat/long.
- **`amenity`**: name, icon (file or icon name), category.
- **`testimonial`**: quote, author, role/location, photo, rating.
- **`faq_item`**: question, answer (rich text), category.
- **`stat`**: value, label (for "1,200+ homes sold" blocks).

### 2.2 Commerce model: lead generation, not checkout

Properties are not added to the cart. Every PDP primary CTA becomes an **enquiry / schedule-a-visit** action.

- Use Shopify's native `{% form 'contact' %}`. It gets built-in spam protection (hCaptcha), lands in the store inbox, and needs no backend and no secrets in the theme.
- Pass `contact[property]`, `contact[property_url]`, `contact[listing_type]`, and `contact[agent]` as hidden fields so each lead says which listing it is about.
- Optional paid products stay possible (for example a "Booking deposit" or "Valuation report" product). Keep the cart drawer, but hide cart UI when the store setting `enable_cart` is off.
- Inventory: set properties to "don't track inventory" so they never show as sold out; drive availability from `property.status`.
- Phase 2: send leads to a CRM (HubSpot, Zoho, Salesforce) through a Shopify Flow / app webhook, **never** with a CRM API key in theme JS.

### 2.3 Code organization (follow Horizon conventions)

- Sections go in `sections/`. Reusable theme blocks go in `blocks/`. Section-private blocks are prefixed `_` in `blocks/`.
- Each section and block owns its CSS through `{% stylesheet %}` and its JS through a web component in `assets/` built on `assets/component.js`, registered with `customElements.define`.
- Prefix new files with `re-` (real estate), for example `sections/re-bento-categories.liquid`, `blocks/_re-property-specs.liquid`, `assets/re-mortgage-calculator.js`, so they are easy to find and easy to rebase when upgrading Horizon.
- Shared Liquid helpers go in `snippets/re-*.liquid`, for example `re-property-price`, `re-property-specs`, `re-shape`, `re-sticker`, `re-icon`.
- All user-facing strings go in `locales/en.default.json` and schema strings in `locales/en.default.schema.json`. No hard-coded copy.
- Avoid editing core Horizon files when possible. When an edit is unavoidable (product card, price, header), keep it small and log it in `docs/core-overrides.md` so Horizon upgrades stay manageable.

---

## 3. Global components (build first, used everywhere)

| # | Component | Type | Notes |
| --- | --- | --- | --- |
| G1 | Theme settings: fonts, 6 color schemes, radius, buttons, badges | `config/settings_data.json` | Applies Nuzzle look across existing Horizon sections immediately. |
| G2 | `re-shape` snippet | snippet + SVG | `{% render 're-shape', shape: 'arch', color: 'accent-1', class: '' %}`. Inline SVG, `aria-hidden="true"`. |
| G3 | `re-sticker` snippet | snippet | Rotated pill or star badge with text. Optional slow spin, disabled with reduced motion. |
| G4 | Expressive heading block `_re-expressive-heading` | block | Rich text plus inline images: the merchant writes `Find your [img1] dream home`, and the token is replaced with a small rounded image. Italic serif applied to `<em>`. Text-rise animation on scroll. |
| G5 | Cut-out media block `_re-cutout-media` | block | Transparent PNG/WebP over a `re-shape` background, with shape, color, offset, and rotation settings. |
| G6 | Header | edit `sections/header.liquid` | Sticky, transparent-on-hero option, pill menu style, mega menu with promo tile (featured property card), "List your property" and "Call" buttons. Hide the cart icon when the cart is disabled. |
| G7 | Mega menu promo | block in header menu | "Buy / Rent / New projects" columns plus one featured property card. |
| G8 | Footer | edit footer group | Dark scheme, big expressive heading, office addresses, quick links, newsletter, socials, license or registration line, legal links. |
| G9 | Announcement bar | existing | "Open house this Sunday", with an optional countdown. |
| G10 | Floating contact | `sections/re-floating-contact.liquid` (footer group) | WhatsApp, call, and enquire buttons. Sticky on mobile. Uses `tel:` and `https://wa.me/` links only, with numbers validated in schema. |
| G11 | Property card | modify `blocks/_product-card.liquid` + new `snippets/re-property-card-specs.liquid` | Gallery with dots, status and type badges, price (or "Price on request" / "/month"), title, location, specs row (beds, baths, sqft), favourite heart. Used on PLP, homepage, recommendations, and search. |
| G12 | Favourites / shortlist | `assets/re-favourites.js` | localStorage list of product handles, a heart on cards and PDP, a `/pages/shortlist` page that renders the list through the Section Rendering API. No PII stored. |
| G13 | Breadcrumbs | `snippets/re-breadcrumbs.liquid` | With `BreadcrumbList` JSON-LD. |
| G14 | Animation system | `assets/re-reveal.js` | One IntersectionObserver for the whole page, adds `.is-revealed`. Off when Horizon animations are disabled or `prefers-reduced-motion` is set. |
| G15 | Map facade | `snippets/re-map.liquid` + `assets/re-map.js` | Shows a static placeholder image with "Load map". Loads an iframe (Google Maps embed or OpenStreetMap) only on click. See the security section. |

---

## 4. Page-by-page plan

### 4.1 Home page (`templates/index.json`)

Order follows Nuzzle's storytelling rhythm: hero, categories, products, proof, story, content, signup.

| # | Section | New / Reuse | Blocks | Details |
| --- | --- | --- | --- | --- |
| H1 | **Hero with property search** `re-hero-search` | New | Expressive heading, subheading, search bar, stickers, cut-out media | Left: "Find your [img] *perfect* home" with Buy / Rent / Commercial tabs, then location, type, and budget selects. Submits a GET to `/collections/{tab collection}` with Shopify filter params (`filter.p.m.property.property_type=Villa`, `filter.v.price.lte=…`), so there is no custom backend. Right: a large house cut-out on an arch shape, with 2–3 floating stickers ("4.9★ rated", "1,200+ homes sold"). Mobile: stacked, search first. |
| H2 | **Trust strip** `re-trust-strip` | New | Icon + text items | "Verified listings · Zero hidden fees · Legal assistance · Home loans". A horizontal scroller on mobile. |
| H3 | **Bento property categories** `re-bento-categories` | New | `_re-bento-card` (collection, size: large / tall / wide / small, scheme, shape, cut-out image, count badge) | Asymmetric grid (CSS grid with named areas, 2–3 presets). Each card links to a collection and shows a live product count (`collection.products_count`). |
| H4 | **Featured properties tabs** `re-featured-tabs` | New, extends `product-list` | Tab per collection (For sale / For rent / New) | Tabs switch through the Section Rendering API (`?section_id=`) instead of loading every tab up front. Each tab is a carousel of property cards plus a "View all" link. |
| H5 | **About with stats** `re-about-stats` | New | Expressive heading, text, stat items, image collage, sticker | "We've helped *1,200+* families move in". Counters animate when they enter the viewport. |
| H6 | **Neighbourhoods carousel** `re-neighbourhoods` | New | Metaobject list or manual blocks | Circular or arch cut-out images with name and listing count. Links to the neighbourhood collection. |
| H7 | **Property hotspot / lifestyle** | Reuse `product-hotspots` | Hotspot → property or amenity | A lifestyle or interior image with hotspots for "Smart home", "Modular kitchen", and so on, or pins on an area map image linking to listings. |
| H8 | **How it works** `re-process-steps` | New | Step items (number, icon, title, text) | 3–4 steps: Search, Visit, Finalize, Move in. Connected with a squiggle SVG line. |
| H9 | **Before / after (staging or renovation)** | Reuse `comparison-slider` block inside a section | | Optional. Restyled with rounded corners and shape accents. |
| H10 | **Featured agents** `re-agents` | New | Reads `agent` metaobjects or manual blocks | Photo on a colored blob, name, title, phone and WhatsApp buttons. |
| H11 | **Testimonials grid** `re-testimonials` | New | Testimonial items or metaobjects | Masonry or bento cards with rating stars, plus `Review` / `AggregateRating` schema only if the reviews are genuine and visible on the page. |
| H12 | **Press marquee** | Reuse `marquee` | Logo blocks | "As seen in". |
| H13 | **Journal** | Reuse `featured-blog-posts` | | Restyled blog cards (see 4.4). |
| H14 | **CTA band** `re-cta-band` | New | Heading, text, 2 buttons, cut-out, shapes | "Thinking of selling? Get a free valuation" → valuation page. Dark scheme. |
| H15 | **Newsletter / alerts** | Reuse `email-signup` block in `section` | | "Get new listings in your inbox". Tag customers through native `{% form 'customer' %}` with `contact[tags]` set to the merchant's preferred areas. |

### 4.2 PLP — property listing (`templates/collection.json`, plus `collection.rent.json` and `collection.new-projects.json`)

| # | Section | New / Reuse | Details |
| --- | --- | --- | --- |
| L1 | **Collection hero** `re-collection-hero` | New | Breadcrumbs, expressive title (collection title plus count), description, cut-out image on shape (collection image or a metafield), quick chips linking to sibling collections. |
| L2 | **Search bar strip** | New block reused from H1 | Pre-filled from the current filter params, so users can refine without opening the filter drawer. |
| L3 | **Main collection** | Reuse `main-collection` + `filters` | Filters come from Search & Discovery: price range, listing type, property type, bedrooms, bathrooms, area, furnishing, neighbourhood, amenities. Show "Bedrooms" as pill buttons (1, 2, 3, 4+) rather than checkboxes; use a range slider for price and area. Sort: newest, price ascending/descending, area. Use Horizon's existing grid/list toggle and infinite scroll or paginated list. |
| L4 | **Map view toggle** `re-collection-map` | New (Phase 2) | Split list/map view. Pins from product lat/long metafields for the current page only (at most 24–48 items), loaded with the facade pattern. |
| L5 | **Promo tile** | New block in grid | An "Can't find it? Tell us what you need" card inserted at position N, linking to the contact page. |
| L6 | **Empty state** | Edit | Friendly illustration plus "Clear filters", "Save search" (newsletter with tags), and "Contact an agent". |
| L7 | **SEO content** | Reuse `section` + text | Collapsible area guide text under the grid for "Apartments for sale in X" pages. |

Performance: the grid stays server-rendered through Horizon's facets. Card images use `image_url: width:` with `srcset` and `loading="lazy"` except the first row. No client-side filtering of the full catalog.

### 4.3 PDP — property detail (`templates/product.json`, plus `product.rent.json` and `product.project.json`)

Layout: a full-width gallery on top, then two columns. The left column holds the content; the right column holds a sticky enquiry card.

| # | Section / block | New / Reuse | Details |
| --- | --- | --- | --- |
| P1 | **Breadcrumbs + actions bar** | New snippet | Breadcrumbs on the left. Share (Web Share API with copy-link fallback), favourite, and print on the right. |
| P2 | **Gallery** `re-property-gallery` | New, built on `_product-media-gallery` / `media-gallery.js` | Bento gallery on desktop: 1 large and 4 small tiles, plus a "View all N photos" button that opens a fullscreen lightbox (reuse `zoom-dialog`). Swipe carousel on mobile. Tabs: Photos / Video / Floor plans / Virtual tour. The first image is eager with `fetchpriority="high"`; the rest are lazy. |
| P3 | **Title block** | Reuse `product-title` + new `_re-property-header` | Status and type badges, title, address with a map-pin link that jumps to the map, price via `re-property-price` (handles price on request, `/month`, and price per sqft), and the possession date. |
| P4 | **Key specs bar** `_re-property-specs` | New block | Icon row: beds, baths, area, plot, parking, furnishing, year built. Each item renders only if the metafield exists. |
| P5 | **Description** | Reuse `product-description` | With the Horizon "show more" truncation. |
| P6 | **Detailed specs table** | New block | Two-column definition list (`<dl>`) of all property metafields, grouped as Overview / Building / Financial. |
| P7 | **Amenities grid** `_re-amenities` | New block | From the `amenities` metaobject list, with an icon per amenity. Show 8, then "Show all". |
| P8 | **Floor plans** `_re-floor-plans` | New block | Tabs per plan. Image opens in zoom; PDF opens as a download link. |
| P9 | **Virtual tour / video** `_re-virtual-tour` | New block | Facade with a poster and play button. Only allow-listed hosts (Matterport, YouTube, Vimeo, Kuula) are rendered into the iframe `src`; anything else is ignored. |
| P10 | **Location & neighbourhood** `_re-location` | New block | Map facade plus nearby highlights from the `neighbourhood` metaobject (schools, hospitals, metro, with distances). |
| P11 | **Mortgage / EMI calculator** `_re-mortgage-calculator` | New block + `assets/re-mortgage-calculator.js` | Inputs: price (prefilled), down payment %, rate, tenure. Standard amortization formula, computed client-side; no data leaves the browser. Inputs are clamped and validated, and the money format follows the shop currency. Hidden for rent listings. |
| P12 | **Sticky enquiry card** `_re-enquiry-card` | New block (replaces `buy-buttons` in the product template) | Agent mini-card (photo, name, call, WhatsApp), a "Schedule a visit" / "Request info" tab switch, and a contact form with name, phone, email, preferred date, message, and the hidden property fields. Sticky on desktop; a bottom bar on mobile with "Call" and "Enquire" that opens the form in a drawer (reuse `dialog.js`). Shows the success state after the form posts (`form.posted_successfully?`). |
| P13 | **FAQ** | Reuse `accordion` | Per-property or global FAQ from `faq_item` metaobjects. Plus `FAQPage` JSON-LD only when the FAQ is visible on the page. |
| P14 | **Similar properties** | Reuse `product-recommendations` | Related intent, with a fallback to the same `property_type` collection. Uses the property card. |
| P15 | **Recently viewed** | Reuse `recently-viewed-products.js` | Carousel. |
| P16 | **Structured data** | New snippet `re-property-jsonld` | `RealEstateListing` / `Offer` / `Place` / `GeoCoordinates`, only with real values. Escaped with `| json`. |

Sold or rented listings: keep the page live for SEO, show a "Sold" ribbon, replace the form with "Get alerts for similar homes", and add `noindex` only if the merchant chooses to in settings.

### 4.4 Blog listing (`templates/blog.json`)

| # | Section | Details |
| --- | --- | --- |
| B1 | **Blog hero** `re-blog-hero` | Expressive heading "The *Home* Journal", short intro, cut-out and shapes, and tag chips (Buying guide, Renting, Market news, Interiors, Legal) linking to `/blogs/{handle}/tagged/{tag}`. |
| B2 | **Featured post** | The first or a pinned article (by tag `featured`) as a large horizontal card. |
| B3 | **Posts grid** | Reuse `main-blog` with restyled `_blog-post-card`: rounded image on a colored shape, category sticker, title, excerpt, read time (word count ÷ 200, computed in Liquid), date, and author. Bento rhythm: every 5th card wide. Pagination or infinite scroll through the existing `blog-posts-list.js`. |
| B4 | **Newsletter CTA** | Reuse the email signup. |

### 4.5 Blog detail (`templates/article.json`)

| # | Section | Details |
| --- | --- | --- |
| A1 | **Article hero** | Breadcrumbs, category sticker, title, author avatar and name, date, read time, and a featured image with rounded corners on a shape. |
| A2 | **Content** | Reuse `main-blog-post` with a 680–720px reading width. Typography styles for h2/h3, blockquote (big italic serif), lists, tables, and images. Optional sticky table of contents generated client-side from h2s, with no layout shift. |
| A3 | **Share bar** | Sticky on the side on desktop, inline on mobile. Plain share URLs; no third-party share scripts. |
| A4 | **Inline property CTA** | Block: "Properties mentioned in this article", from an article metafield `article.properties` (product list). |
| A5 | **Author box** | Avatar, bio, and a link to the agent. |
| A6 | **Related posts** | Same tag, excluding the current article; fallback to the latest. |
| A7 | **Comments** | Reuse the native comments when the blog has them enabled. |
| A8 | **JSON-LD** | `BlogPosting`. |

### 4.6 Contact page (`templates/page.contact.json`)

| # | Section | Details |
| --- | --- | --- |
| C1 | **Contact hero** | "Let's find your *place*", with an agent cut-out on a shape. |
| C2 | **Contact methods cards** | Call / WhatsApp / Email / Visit office: bento cards with icons and `tel:` / `mailto:` / `wa.me` links. |
| C3 | **Contact form** | Reuse the `contact-form` block, extended with fields: enquiry type (Buy / Rent / Sell / Other), budget range, preferred location, preferred contact time, and a consent checkbox (required where the law asks for it). Server-side validation comes from Shopify; client-side uses HTML5 attributes (`required`, `type="email"`, `pattern` for phone). |
| C4 | **Offices** | Office blocks with address, hours, and a map facade per office. |
| C5 | **FAQ** | Accordion. |

### 4.7 Other pages

| Template | Purpose | Key sections |
| --- | --- | --- |
| `page.about.json` | About us | Expressive hero, story with image collage, stats, values (bento), team (agents), awards marquee, CTA band |
| `page.agents.json` | Agent directory | Grid from `agent` metaobjects |
| `metaobject/agent.json` | Agent profile (metaobject web page) | Profile header, bio, contact form preset to the agent, the agent's listings (collection filtered by agent metafield) |
| `metaobject/neighbourhood.json` | Area guide | Hero, highlights, map facade, listings in the area, related articles |
| `page.sell.json` | Sell / free valuation | Hero, process steps, valuation form (contact form with property detail fields), testimonials |
| `page.faq.json` | FAQ | Category tabs plus accordion from `faq_item` metaobjects, with `FAQPage` JSON-LD |
| `page.shortlist.json` | Saved properties | Renders favourites from localStorage through the Section Rendering API |
| `page.compare.json` | Compare (Phase 2) | Up to 3 properties side by side |
| `search.json` | Search results | Property cards plus articles and pages, with filters |
| `404.json` | Not found | Playful "This door's locked" with arch shape art, search, and popular links |
| `list-collections.json` | All categories | Bento grid of collections |
| `password.json` | Coming soon | Expressive heading and signup |
| Cart drawer | Optional | Only if deposit or report products exist |

---

## 5. Security considerations

- **No secrets in the theme.** Theme files are public. No CRM, maps, or analytics *secret* keys. If the Google Maps Embed API is used, use a browser key restricted by HTTP referrer to the store domains and restricted to the Maps Embed API only. Preferred: the keyless Google `output=embed` iframe or OpenStreetMap.
- **Output escaping.** Escape every metafield or setting printed into HTML attributes (`| escape`). Build JSON-LD with `| json`. Rich text is printed only from trusted merchant fields.
- **Iframe allow-list.** Virtual tour and video URLs are checked against an allow-list of hosts in Liquid before rendering, with `sandbox` / `allow` attributes kept to the minimum, `loading="lazy"`, and `referrerpolicy="strict-origin-when-cross-origin"`.
- **Forms.** Native Shopify contact and customer forms only (CSRF handling and hCaptcha come built in). No custom endpoints. Don't send PII to third-party scripts or analytics.
- **Links.** `tel:` / `wa.me` numbers are sanitized to digits and `+`. External links get `rel="noopener noreferrer"`.
- **localStorage** holds only product handles (favourites, recently viewed), never PII.
- **Third-party apps** (reviews, CRM, chat) are reviewed for script weight and data handling before install.

## 6. Performance budget

- Lighthouse mobile at least 85 performance, at least 95 accessibility, at least 95 SEO on the home page, PLP, and PDP.
- LCP under 2.5s on 4G: the hero/PDP main image is eager, `fetchpriority="high"`, with correct `sizes`.
- CLS under 0.05: explicit aspect ratios on all media, shapes absolutely positioned, fonts with `font-display: swap`.
- JS: no jQuery, no slider or map libraries on initial load. Each new component is under about 5 KB gzipped and loaded with `type="module"` only on pages that use it.
- Maps, tours, and videos are click-to-load facades.
- SVG shapes are inline and tiny; no shape PNGs.
- Featured tabs, favourites, and the compare page use the Section Rendering API, not the Storefront API (no token needed).

## 7. Accessibility

- WCAG 2.2 AA: contrast checks on every color scheme (pastel accents behind text are the main risk).
- Shapes and stickers that are decoration get `aria-hidden="true"`; inline heading images get empty `alt` when decorative.
- Tabs follow the ARIA tabs pattern with arrow-key support. Dialogs and drawers trap and return focus (reuse `dialog.js`).
- Reduced motion turns off spinning stickers, text-rise, and counters.
- Form fields have visible labels, errors linked through `aria-describedby`, and an announced success message.

## 8. SEO

- Collection pages for every high-intent combination (type × area × listing type), each with a unique title, description, and intro copy.
- JSON-LD: `RealEstateListing`, `BreadcrumbList`, `BlogPosting`, `FAQPage`, `Organization` / `RealEstateAgent`.
- Clean handles, for example `/products/3bhk-apartment-andheri-west-1234`.
- Sold listings stay indexable by default with a status badge.

---

## 9. Phased delivery

| Phase | Scope | Rough effort |
| --- | --- | --- |
| **0. Discovery** | Manual screenshots of the Nuzzle demo, market and legal requirements, content inventory, Figma design system plus key page designs | 3–5 days |
| **1. Foundation** | Metafield and metaobject definitions, Search & Discovery filters, theme settings (fonts, schemes, radius), shape, sticker, and heading primitives, reveal animation, header, footer, property card | 5–7 days |
| **2. Core pages** | Home H1–H15, PLP L1–L3 and L5–L7, PDP P1–P16 (without the map view toggle) | 10–14 days |
| **3. Content pages** | Blog listing, blog detail, contact, about, sell, FAQ, agent and neighbourhood metaobject pages, 404, search | 6–8 days |
| **4. Enhancements** | Favourites/shortlist, compare, PLP map view, CRM integration via Flow/app, multi-language | 5–8 days |
| **5. QA & launch** | Cross-browser and device testing, accessibility audit, Lighthouse, Theme Check, content load, redirects, analytics | 3–5 days |

Estimates assume one developer familiar with Horizon and a ready design. Adjust after Phase 0.

## 10. Testing & QA

- **Static:** `shopify theme check` must pass with zero errors (run it in a CI GitHub Action on every PR).
- **Theme editor:** every new section must work in the editor (add, remove, reorder blocks, `shopify:section:load` re-initialisation) and render a sensible empty state when metafields are missing.
- **Data edge cases:** no images, a single image, 40+ images, missing price, price on request, rent versus sale, sold status, very long titles and addresses, zero filter results, RTL locale, multiple currencies.
- **Forms:** submit, validation errors, success state, hidden property fields present in the received email, hCaptcha challenge.
- **Devices:** iOS Safari, Android Chrome, desktop Chrome, Firefox, Safari, Edge; widths 360, 768, 1024, 1440, 1920.
- **Accessibility:** axe DevTools, keyboard-only pass, screen reader smoke test (VoiceOver and NVDA).
- **Performance:** Lighthouse and WebPageTest on the home page, PLP, and PDP using real content, before and after each phase.
- **Unit tests (optional):** pure JS logic such as the EMI formula and the favourites store can be tested with Vitest without a browser.

## 11. Open questions for the client

1. Market and currency (India / UAE / US …)? This affects legal fields (RERA, DLD permit, MLS), units (sqft vs m²), and the price format (lakh/crore).
2. Is there an MLS/IDX or CRM feed, or will listings be entered by hand in Shopify?
3. Pure lead generation, or any paid products (deposits, reports, consultations)?
4. How many listings at launch, and how many in 12 months? This affects the filter and collection strategy.
5. Languages required at launch?
6. Which map provider is acceptable (keyless embed vs a Google API key)?
7. Brand assets: logo, palette, photography, and cut-out images (who produces the background removal)?
8. Agent model: a single agency or multiple agents per listing?
