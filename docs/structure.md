# Customer web: structure and rules (KAN-61)

## Folders
```
src/
  app/                       routes only: thin pages that compose feature components
    (shop)/                  public shopping pages, shared header + footer
      layout.tsx
      page.tsx               home (KAN-378)
      category/[slug]/       category page, all three levels
      search/                results for ?q= (noindex, KAN-379)
      product/[handle]/      product page, e.g. toned-milk-pr-000482
      cart/                  cart with coupon (KAN-447) and bill (KAN-448), noindex; items are finished by KAN-85
      (later) checkout/
      not-serviceable/       "we don't deliver here yet" + Notify me (noindex, KAN-266)
    (account)/               account/addresses (KAN-266), login, complete profile, account, reset password, verify email (noindex, KAN-168)
    api/health/route.ts      probe for Docker HEALTHCHECK and Kubernetes
    layout.tsx               <html lang="en-IN">, fonts, globals.css, site metadata
    not-found.tsx
    robots.ts  sitemap.ts  manifest.ts
  features/<module>/         one folder per module (home, catalog, cart, checkout, orders, account)
    components/              one component per file
    api/                     one TanStack Query hook per operation:
                             use-<x>-list.ts, use-<x>.ts, use-create-<x>.ts, use-update-<x>.ts, use-delete-<x>.ts
    schemas/                 zod schema per entity (forms)
  config/site.ts             site settings from env (runtime)
  lib/
    seo/build-metadata.ts    canonical URL, Open Graph, robots for every page
    security/headers.ts      security headers + request id (used by proxy.ts)
    api/backend.ts           @kiranamart/api-customer client (server side, CUSTOMER_API_URL)
    auth/                    customer session: adapters (mock | laravel), cookies, route helper, proxy guard
    location/                chosen delivery location: cookies, delivery check (mock | laravel), texts
    shop/                    home, category and product data: adapters (mock | laravel), list query, texts, sitemap
    search/                  search data: adapters (mock | laravel), words, recent searches of this device
    coupons/                 coupons: adapters (mock | laravel), texts, one message for each reason
    prices/                  prices of the shop pages, price block texts (KAN-448)
    bill/                    the quote of the backend and the views of the bill (KAN-448)
    cart/                    cart (mock only, KAN-85), its coupon, changed prices
    places/  addresses/  service-requests/   place search, address book, Notify me: one adapter folder each
  proxy.ts                   X-Request-Id + security headers on every response
  styles/globals.css         Tailwind + design system CSS only
e2e/                         Playwright smoke tests on the production build
```

## SOLID in practice
- **One reason to change per file:** a page file only composes components, a component only renders, a hook only talks to the API for one operation, `buildMetadata` only builds SEO tags.
- **Create and edit share one form component** (e.g. `address-form.tsx`), fed by `use-create-address.ts` or `use-update-address.ts`. Validation lives once in `schemas/`.
- **Depend on the contract, not on fetch:** data comes from the typed `@kiranamart/api-customer` client, so a backend change shows up as a type error, not a runtime bug.
- **Small shared pieces stay shared** (`config/`, `lib/`): no copy per module.

## Delivery location (KAN-266)
- `LocationShell` (in each layout) reads the chosen location on the server from the httpOnly cookie `qc_cust_loc` and gives it to the page. Server code: `getChosenLocation()` from `lib/location/current-location.ts`; the store is `location?.delivery.store?.id`. Client code: `useLocation()` gives `location` and `openPicker()`.
- The delivery answer in the cookie is only for showing pages (checked again after 10 minutes or when the store should open). **Cart and checkout must ask the backend again.**
- `/` sends a place we do not serve to `/not-serviceable`, unless the person chose "Look around the shop anyway" (session cookie).
- Address fields live in one form (`features/addresses/components/address-form.tsx`); `AddressEditor` adds the map step and is shared by the account page, the picker and later checkout.
- Maps sit behind `features/maps/types.ts` and place search behind `lib/places/types.ts`. `MAP_PROVIDER=google` uses Google Maps and Google Places (KAN-270, below); `fake` is a drawn test map with a fixed test list of areas; neither test version works with `APP_ENV=production`.

### Google (KAN-270)
- Two keys: `GOOGLE_MAPS_BROWSER_KEY` is public and only draws the map (`mapConfig()` hands it to the page). `GOOGLE_MAPS_SERVER_KEY` is secret and used only in `lib/places/google/`; never send it to the browser or write it to a log. Without the browser key there is no map; without the server key the search uses the test list (nothing in production).
- The browser talks to our routes: `/api/places/search` while typing, `/api/places/details` for the tapped result, `/api/places/reverse` for a point on the map. Limits per IP are in `lib/security/rate-limit.ts` (per running instance).
- One search = one `session` token, sent with every search request and with the details request. Google bills the two together; a new search needs a new token. Details ask only for the cheap "Essentials" fields, check the price list before adding one.
- Google's rules we follow: results show "Google Maps", nothing covers the logo and terms on the map, answers are not stored except the place a customer confirms.
- `lib/api/json-route.ts` (route handlers), `call-backend.ts` (typed client + errors) and `client-fetch.ts` (browser, refreshes an expired session once) are shared by all new modules.

## Shop pages (KAN-378)
- Data: pages call `loadHome`, `loadCategory`, `loadProduct` (`lib/shop/load.ts`), the browser our routes `/api/shop/*`. Both use `getShop()`: `AUTH_MODE=mock` has a small shop, `laravel` asks the backend. The place goes to the backend in the header `X-Delivery-Location`, never in an address.
- Components are in `features/catalog`: `components/` (card, rail, grid, notices), `list/` (filter, sort, "Show more"), `category/`, `product/`, `home/`. The list parts take `path` and `api` as text, so search (KAN-379) uses them with its own.
- Filters, order, page, size and seller live in the address (`lib/shop/list-query.ts`). Unknown values are left out, never an error.
- **No `loading.tsx` in `(shop)`**: it would start every answer with status 200, and search engines need the real 404 and 308. Use `ShopLink` for links to categories and products: `ShopNavigation` and `ShopOutlet` show the skeleton after 300 ms.
- On the phone a page with `<PageBar>` hides the header and footer of the site.
- Every "Add" button ends in `features/catalog/hooks/use-add-to-cart.ts`. The cart (KAN-85) changes only that file and the buttons in `add-button.tsx` and `buy-button.tsx`.
- Product pictures are plain `<img>` through `ShopImage`: the storage has three ready sizes.
- "How we sort products" (`how-we-sort.tsx`) must say what `ShopSort` in the backend does. Change both together.

- **Backend calls (KAN-384):** guests have 60 a minute for each IP. A page costs one. Next prepares the "not found" page with every page, so its categories are kept for five minutes (`lib/shop/main-categories.ts`). What is kept for all visitors is asked with `getServerShop()`, so it does not count for the visitor who asked first.

## Session renewal (KAN-384)
- The access token ends after 15 minutes and a refresh token works once. Requests that come together share one renewal: `lib/auth/refresh-once.ts`. It is kept in memory, so **more than one replica needs a shared store** such as Redis.
- Only a refused token (401, 403) ends the session. When the backend is down or says "too many calls", the cookie `qc_cust_wait` stops new tries for 30 seconds: the shop shows itself as to a guest, account pages lead to the login page with a note.
- `requireCustomer()` throws when the backend can't tell who it is, and `(account)/error.tsx` says so.

## Search (KAN-379)
- Page `/search?q=` (`features/search/results/`), rendered on the server with `loadSearch` (`lib/search/load.ts`). It always answers 200, also when the search fails: the words and the categories stay. All its links come from `searchPath(words)` or `listUrl(path, query)`, so the words are never lost.
- One hook, `use-search-field.ts`, holds what is typed, the suggestions and the arrow keys. `SearchBox` (desktop panel) and `SearchScreen` (phone, full screen) only show it. The focus stays in the field; the chosen line is `aria-activedescendant`.
- Suggestions are asked 300 ms after the last key, from 2 letters. The browser asks our routes `/api/shop/search*`, never the backend.
- The filter `category` exists only here. Category pages drop it with `withoutCategory`, because they are one category already.
- Recent searches (`lib/search/recent-searches.ts`) stay in localStorage of this device: 10 searches, 90 days, only when something was found. Logging out deletes them. They are never sent to us.
- "How we sort results" (`how-we-sort-results.tsx`) must say what `SearchSort` in the backend does. Change both together.

## Prices (KAN-448)
- The catalog says what is sold, the price service says what it costs. `getShop()` and `getSearch()` join both on our server (`lib/prices/with-prices.ts`), with one more backend call for a page. `getCatalog()` has no prices: for the sitemap and for counts.
- Types keep them apart: only `CatalogOffer` has `price_paise`, the screens get `Offer` with `price: OfferPrice | null`. Never show a price of the catalog.
- `price: null` means that the prices could not be loaded. The page stays, nothing can be added.
- "% off MRP" and the lowest price of 30 days are decided by the backend. The words are in `lib/prices/price-text.ts`.
- Mock: the cookie `qc_mock_prices=fail` is a price service that is down.

## Bill and changed prices (KAN-448)
- **No price math in the browser.** `lib/bill/view.ts` and `lib/cart/page-view.ts` turn the quote of the backend into views with ready amounts, on our server. Components only format paise.
- `features/bill`: `Bill` (the lines) is for the cart, the checkout and the order page. `BillSection` adds loading, failure and "About the fees". The fee table comes from the settings of the place.
- `loadCartPage` (`lib/cart/load.ts`) asks for the quote with the coupon and with what the customer saw last (price of each line, fees). The answer has the changes and says if they need a yes.
- The yes names the prices by a stamp (`lib/cart/seen-prices.ts`). `POST /api/cart/prices` asks for the quote again and refuses an old stamp with 409 `PRICES_CHANGED`. Only lower prices are saved without a question (`useSeenOnce`).
- Every change of the cart calls `useCartReload().reload()`: the server works out the new bill, until then no old amount is shown and all buttons are locked.
- "Continue" goes through `use-continue.ts` (KAN-452). `POST /api/cart/checkout {toPayPaise}` lets the backend keep the bill for 10 minutes and answers `{quoteId, expiresAt}`. It refuses with 409 `PRICES_CHANGED` when the customer would pay more than the button said, and `CART_NOT_READY` when something can't be ordered any more; then the page loads again and says what it is.
- **The checkout (KAN-558) opens in `openCheckout` with the `quoteId`.** It shows the bill of `GET /customer/v1/pricing/quotes/{id}` and sends the order with this id, never with amounts. 409 `PRICE_QUOTE_EXPIRED` means a new bill is needed: after 10 minutes, and after a guest logged in.
- For KAN-85: a real cart adapter needs `setQuantity` and `saveSeen` (`lib/cart/types.ts`), and it must keep the price that `useAddToCart` gets (`pricePaise`) as the first `seenPricePaise`. Without it a price that changed before the first visit to the cart shows no notice. Test carts: `lib/cart/adapters/mock-carts.ts`, chosen by the cookie `qc_mock_cart`.

## Coupons in the cart (KAN-447)
- `CartCoupon` (`features/coupons/components/cart-coupon.tsx`) is everything about coupons: the row, the sheet and the bar "taken off". It gets the coupon of the cart from the server (`loadCartPage`, `lib/cart/load.ts`) as one of five states: none, used, waiting, taken off, unknown.
- After Use or Remove the page is loaded again (`router.refresh()`), so row and bill always show what the server says. **The browser never works out a discount.**
- The browser sends only a code. Item total, place and customer are added by our routes (`lib/cart/coupon-context.ts`).
- Only the minimum missing: the coupon waits and comes back by itself. Any other reason: a bar says it once and the cart forgets the code.
- Texts for the reasons are in `lib/coupons/problem-text.ts`, one for each code of the backend. A new code there is a type error here.
- The code is in the cookie `qc_cust_coupon` until the backend keeps the cart (KAN-554). Then `lib/cart/coupon-cookie.ts` and the empty cart in `lib/cart/adapters/index.ts` go away.
- Test codes and carts of the mock: top of `lib/coupons/adapters/mock.ts` and `lib/cart/adapters/mock-carts.ts`.

## SEO rules
- Every page exports `generateMetadata` (or `metadata`) built with `buildMetadata(getSiteConfig(), { title, description, path })`.
- Public catalog pages are server-rendered. They add their URLs to `sitemap.ts`. `SitemapReader` reads the products category by category in the background and keeps them for an hour.
- Filtered or sorted lists and empty categories send `noindex, follow`. The canonical address never has filters, size or seller.
- `/search` always sends `noindex`: its words are endless, the category pages are for search engines.
- Structured data goes through `<JsonLd>` (it escapes `<`); its content is in `lib/seo/shop-data.ts`.
- `SITE_INDEXING=true` only in production. Everywhere else, robots.txt says `Disallow: /` and pages send `noindex, nofollow`.

## Runtime config (one image for all environments)
`SITE_URL`, `SITE_INDEXING` and `APP_ENV` are read per request (`connection()`), not at build time. That is why the home page is rendered on demand: a CDN (Cloudflare) can cache it later.

## Docker
- Multi-stage build: `deps`, then `build`, then `run`. The run stage uses `node:22-alpine` with Next `standalone`, runs as the `node` user, listens on port 3000 and has a `HEALTHCHECK` on `/api/health`.
- The GitHub Packages token is passed only as a BuildKit secret: `--secret id=npmrc,src=$HOME/.npmrc`.
