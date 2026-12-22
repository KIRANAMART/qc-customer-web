# Customer web: structure and rules (KAN-61)

## Folders
```
src/
  app/                       routes only: thin pages that compose feature components
    (shop)/                  public shopping pages, shared header + footer
      layout.tsx
      page.tsx               home
      (later) c/[slug]/      category  ·  p/[slug]/  product  ·  cart/  ·  checkout/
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

## SEO rules
- Every page exports `generateMetadata` (or `metadata`) built with `buildMetadata(getSiteConfig(), { title, description, path })`.
- Public catalog pages are server-rendered. They add their URLs to `sitemap.ts`.
- `SITE_INDEXING=true` only in production. Everywhere else, robots.txt says `Disallow: /` and pages send `noindex, nofollow`.

## Runtime config (one image for all environments)
`SITE_URL`, `SITE_INDEXING` and `APP_ENV` are read per request (`connection()`), not at build time. That is why the home page is rendered on demand: a CDN (Cloudflare) can cache it later.

## Docker
- Multi-stage build: `deps`, then `build`, then `run`. The run stage uses `node:22-alpine` with Next `standalone`, runs as the `node` user, listens on port 3000 and has a `HEALTHCHECK` on `/api/health`.
- The GitHub Packages token is passed only as a BuildKit secret: `--secret id=npmrc,src=$HOME/.npmrc`.
