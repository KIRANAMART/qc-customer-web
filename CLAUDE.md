# qc-customer-web

Customer shopping website (like Blinkit web): browse, cart, pay, track. Public product and category pages must be SEO-friendly. Same account and cart as the mobile app.

## Status
KAN-61 (APP-1) added the skeleton: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, design system `@kiranamart/tokens` + `@kiranamart/ui-web`, placeholder home, SEO basics, `/api/health`, Dockerfile and CI. The dev deploy (GHCR push, Helm values, Argo CD, HTTPS) is KAN-73.

## Commands (pnpm 10, Node 22)
| Task | Command |
|---|---|
| Install | `pnpm install` (needs a classic GitHub token with `read:packages` in `~/.npmrc`) |
| Run (dev) | `pnpm dev` then open http://localhost:3000 |
| Build | `pnpm build` (Next `standalone` output) |
| Type check | `pnpm typecheck` |
| Lint / format | `pnpm lint` (oxlint), `pnpm format` (oxfmt) |
| **Unit tests** | `pnpm test` (Vitest + Testing Library, files `src/**/*.test.ts(x)`) |
| **Smoke tests** | `pnpm test:e2e` (Playwright, `e2e/`; builds and starts the app on 127.0.0.1:3200 with `SITE_URL=https://shop.example.test`) |
| Dev e2e (not CI) | `pnpm test:e2e:dev` (customer login, delivery location, addresses, shop pages and search against dev, reads OTP/mail from backend logs via kubectl; `e2e-dev/README.md`) |
| Docker image | `DOCKER_BUILDKIT=1 docker build --secret id=npmrc,src=$HOME/.npmrc -t qc-customer-web:local .` then `docker run --rm -p 3200:3000 -e SITE_URL=http://localhost:3200 qc-customer-web:local` |

CI (`.github/workflows/pr-checks.yml`): governance, `quality / Node quality (lint, typecheck, test, build)` (shared `node-quality.yml@v1` with GitHub Packages), "Playwright smoke" and "Docker image (build + health check)". All four are required on `main`.

Images (KAN-28): the PR job `image / Image (build, scan, sign)` builds the image and fails on CRITICAL vulnerabilities; `.github/workflows/image.yml` pushes to `ghcr.io/kiranamart/qc-customer-web` on main and `v*` tags (tag = commit SHA), signs it with cosign keyless and attaches the SBOM. Shared workflow: qc-ci-templates `container-image.yml`.

## Structure
- Customer login (KAN-168, wireframe IAM-W5): `src/features/auth` (one hook per operation in `api/`, zod in `schemas/`), pages in the `(account)` route group (`/login`, `/complete-profile`, `/account`, `/reset-password`, `/verify-email`, `/logged-out`, all noindex). Route handlers `src/app/api/auth/*` talk to the backend through `src/lib/auth/adapters` (`AUTH_MODE=mock|laravel`) and keep tokens in httpOnly cookies (`qc_cust_at` 15 min, `qc_cust_rt` path `/api/auth`, flag `qc_cust_s`). `src/proxy.ts` sends signed-out visitors of `/account*` and `/complete-profile` to `/login?next=` and refreshes an expired access token via `GET /api/auth/refresh?next=` (requests at the same time share one renewal, one replica only; KAN-384). Header: Login opens a bottom sheet (phone) or dialog (desktop); signed in shows the account menu. Google (KAN-174): Google Identity Services button (`src/lib/google/identity-services.ts`), client id from `GOOGLE_CLIENT_ID` at runtime via `GET /api/auth/google/config` (empty = off); the backend checks the ID token. The laravel adapter passes the browser IP (`X-Forwarded-For`, last hop) and `X-Request-Id` to the backend (`src/lib/auth/forwarded-headers.ts`). Smoke tests swap Google's script for `e2e/support/fake-google.ts`; `pnpm test:e2e:dev` runs `e2e-dev/` against the real dev stack (README there).
- Delivery location (KAN-266, wireframe STR-W4): `src/features/location` (picker, not-serviceable page), `src/features/addresses` (address book, one add/edit form), `src/features/maps` (adapter, `MAP_PROVIDER=google|fake|empty`), server side in `src/lib/{location,places,addresses,service-requests}`. Location is in httpOnly cookie `qc_cust_loc`; pages use `getChosenLocation()`, client `useLocation()`. Checkout must check delivery with the backend again. Smoke tests start with `e2e/support/returning-visitor.ts`, otherwise the picker opens by itself. Google (KAN-270): Places + Geocoding only on the server in `src/lib/places/google` with the secret `GOOGLE_MAPS_SERVER_KEY`, map in the browser with the public `GOOGLE_MAPS_BROWSER_KEY`; one session token per search. Details: docs/structure.md, keys: qc-gitops docs/google-maps.md.
- Shop pages (KAN-378, wireframe CAT-W5): `/`, `/category/[slug]`, `/product/[handle]` in `src/features/catalog`, data in `src/lib/shop` (`getShop()`, mock or laravel), browser routes `/api/shop/*`. No `loading.tsx` (real 404/308 for search engines): link with `ShopLink`, it shows the skeletons. Every Add button goes through `use-add-to-cart.ts` (no cart yet, KAN-85). A page may cost two backend calls, catalog and prices; what is the same for all visitors comes from `getServerShop()` (KAN-384). Rules: docs/structure.md.
- Search (KAN-379, wireframe CAT-W6): `src/features/search` (`field/` box on desktop and screen on phone, `panel/` suggestions, `results/`), page `/search?q=` (noindex), data in `src/lib/search` (`loadSearch()`, mock or laravel), browser routes `/api/shop/search*`. Results use the list parts of `features/catalog/list`. Links to a search come from `searchPath(words)`. Recent searches stay on the device (localStorage) and go away on logout. Rules: docs/structure.md.
- Coupons in the cart (KAN-447, wireframe PRC-W3.4): `src/features/coupons` (row, sheet `/cart?coupons=1`, one hook per operation), texts and adapters in `src/lib/coupons`, browser routes `/api/cart/coupon` and `/api/cart/coupons`. The code is in the httpOnly cookie `qc_cust_coupon` and is checked again with every load of `/cart`; the item total is always read on the server. Until KAN-85 the cart is empty with `AUTH_MODE=laravel`. Rules: docs/structure.md.
- Prices and bill (KAN-448, wireframe PRC-W4): prices of cards and product page in `src/lib/prices` (joined to the catalog on our server, `price: null` = could not be loaded), bill in `src/lib/bill` + `src/features/bill`, changed prices in `src/lib/cart` + `src/features/cart`. No price math in the browser: every amount comes from the quote of the backend. Rules: docs/structure.md.
- Backend calls only through `@kiranamart/api-customer` (`src/lib/api/backend.ts`, server side, `CUSTOMER_API_URL`).
- Routes in `src/app`: shopping pages in the `(shop)` route group (shared header/footer layout); later `(account)` for login/orders. `robots.ts`, `sitemap.ts`, `manifest.ts`, `api/health/route.ts` at the top.
- Feature code in `src/features/<module>/` (catalog, search, location, addresses, auth, home for header and footer; cart, checkout, orders later): `components/` one component per file, `api/` one hook per operation (`use-create-x.ts`, `use-update-x.ts`, `use-delete-x.ts`, `use-x-list.ts`), `schemas/` zod per entity. Create and edit share one form component.
- Shared code: `src/config/site.ts` (site settings from env), `src/lib/seo/build-metadata.ts`, `src/lib/security/headers.ts`. `src/proxy.ts` adds `X-Request-Id` and security headers.
- Full rules: [docs/structure.md](docs/structure.md).

## How we work (all KiranaMart repos)
- Every change starts from a Jira ticket in project **KAN** (kiranamartshop.atlassian.net).
- Branch: `KAN-123-short-name` from `main`. PR title (= squash commit) is a conventional commit with the key as scope: `feat(KAN-123): ...`, `fix(KAN-123): ...` (KAN-21).
- Releases (KAN-21): after a feat/fix merge, release-please opens `chore(main): release X.Y.Z`; merging it tags `vX.Y.Z` and updates `CHANGELOG.md`. Never edit versions or tags by hand.
- Never push to `main`. Open a PR and fill the template: paste the Jira acceptance criteria the bot posts, tick only what is really done, tick the Definition of Done.
- PR checks that must be green: Jira key in branch/title, Jira acceptance criteria ticked, Definition of Done ticked, secret scan (gitleaks), plus this repo's own quality job.
- Rules: [CONTRIBUTING.md](CONTRIBUTING.md) and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

## Design docs (source of truth for requirements)
| Doc | Link |
|---|---|
| 01 BRD | https://claude.ai/artifact/JTCgwKczSLmZze9zcMJ43w |
| 02 Questionnaire and decision register | https://claude.ai/artifact/R8cbQzzZYrVgCoAWe9CrpC |
| 03 SRS | https://claude.ai/artifact/6rgPpw854w5VnDjYR7HTc4 |
| 04 Solution architecture HLD/LLD | https://claude.ai/artifact/1MQMzWm4Z4xTzq8EPTjha4 |
| 05 App architecture web and mobile | https://claude.ai/artifact/HMGKFegPAH3rUNrb1WpBnM |
| 06 DB design and ERD | https://claude.ai/artifact/79VxMBMY1ZtptHvjjP1XgG |
| 07 API and integration contracts | https://claude.ai/artifact/SrZXjdhHknnDG26tfYYETu |
| 08 Business workflows and state machines | https://claude.ai/artifact/NW66Hq5jYQi6ZNrWCbZSsp |
| 09 Security and privacy | https://claude.ai/artifact/9VoP5hiviHzfj2SzLc8iim |
| 10 DevOps and deployment | https://claude.ai/artifact/Hf4o6Vg9S92mU7pN2972Nd |
| 11 Roadmap and milestones | https://claude.ai/artifact/PvrnXChC1ZoqnMXayCXooi |
| 12 Claude Code skills and plugins | https://claude.ai/artifact/Jgd5AU6LWepc7fUMK91z93 |
| 13 Admin web modules and theme | https://claude.ai/artifact/7Y8944sJj8UgRVEte1MGqF |
| 14 Sprint 0 kickoff plan | https://claude.ai/artifact/Bq1ZFCtqpp8H64za8uCxFi |

## Never do
- **This repo is public.** Never commit secrets, API keys, tokens, passwords, `.env` files or customer data. Secrets live in AWS Secrets Manager; local values go in `.env` (git-ignored).
- Never push to `main`, force-push shared branches, or merge without green checks and a review.
- Never edit generated code by hand (generated API clients, lockfiles except through the package manager).
- Never disable, skip or delete a test or check to make CI pass. Fix the cause.
- Never add a dependency without saying why in the PR.
