# Data model — store setup (Stage 2)

The theme reads these definitions. Create them in **Shopify admin → Settings → Custom data** before adding listings. Everything is optional at render time: when a field is empty, the theme hides that piece of UI instead of erroring.

## Product metafields (namespace `property`)

| Key | Type | Validation | Read by |
| --- | --- | --- | --- |
| `listing_type` | Single line text | Choices: `Sale`, `Rent`, `Lease` | `re-property-price`, property card badge, hero search |
| `status` | Single line text | Choices: `Available`, `Under offer`, `Sold`, `Rented` | Property card badge |
| `property_type` | Single line text | Choices: `Villa`, `Apartment`, `Townhouse`, `Plot`, `Commercial` | Property card, hero search filter |
| `bedrooms` | Integer | 0–50 | `re-property-specs`, filters |
| `bathrooms` | Decimal | 0–50 | `re-property-specs`, filters |
| `area` | Integer | 1–1,000,000 (unit set in *Theme settings → Real estate*) | `re-property-specs`, price per area |
| `location` | Single line text | Max 120 chars, e.g. "Andheri West, Mumbai" | Property card |
| `price_on_request` | True or false | — | `re-property-price` |
| `rent_period` | Single line text | Choices: `month`, `year` | `re-property-price` |

Planned for the PDP stage (not read yet): `plot_area`, `year_built`, `furnishing`, `parking`, `address`, `latitude`, `longitude`, `neighbourhood` (metaobject ref), `agent` (metaobject ref), `amenities` (list of metaobject refs), `floor_plans` (list of files), `virtual_tour_url` (URL), `brochure` (file), `possession_date` (date), `maintenance_fee` (money).

> Turn on **Storefront access** for every definition so Liquid and Search & Discovery filters can read it.

## Product setup per listing

- Product type: `Property` (used for filtering and reporting). The property details block on cards hides any field whose metafield is empty, so partially filled listings still render cleanly.
- Inventory: **Don't track quantity** so listings never show "Sold out"; availability comes from `property.status`.
- Shipping: physical product off.
- Price: the sale price, or the monthly/yearly rent for rentals.

## Collections (automated)

| Collection | Condition |
| --- | --- |
| For sale | Metafield `property.listing_type` = `Sale` |
| For rent | Metafield `property.listing_type` = `Rent` |
| Villas / Apartments / Plots / Commercial | Metafield `property.property_type` = value |
| New listings | Product tag = `new` |

The hero search tabs and bento cards point at these collections.

## Search & Discovery filters

Install the **Search & Discovery** app and add filters, in this order: Price, `property.property_type`, `property.bedrooms`, `property.bathrooms`, `property.area`, `property.listing_type`. Hide the Availability filter.

The hero search builds URLs with these parameters:

- `filter.p.m.property.property_type=<value>`
- `filter.v.price.gte=<number>` / `filter.v.price.lte=<number>`
- `filter.p.m.property.listing_type=<value>` (search results page only)

Parameters for filters that are not enabled are ignored by Shopify, so the search degrades gracefully.

## Sample data checklist

Create at least: 12 sale and 8 rent listings, 2 with `price_on_request`, 2 sold, 1 with no images, 1 with a very long title, and listings missing optional fields. Use fake names and `555` phone numbers — no real customer data.
