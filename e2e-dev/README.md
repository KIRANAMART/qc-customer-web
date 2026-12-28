# Dev end-to-end tests: customer login (KAN-174), delivery location (KAN-270), shop pages (KAN-384), search (KAN-385)

`pnpm test:e2e:dev` runs `e2e-dev/*.spec.ts` with Playwright against the **real dev stack**:
browser -> https://shop.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend `/customer/v1/auth`.
Not part of CI: it reads OTP codes (SMS_DRIVER=log, API pod) and email links (MAIL_MAILER=log, worker pod)
from the backend logs with kubectl. Every run makes new test customers
(mobile `6xxxxxxxxx`, email `e2e-...@kiranamart.test`).

## `customer-auth.spec.ts`
No accounts or passwords needed. Covers: OTP sign-up with the code from the log, complete profile, httpOnly cookies, silent refresh, logout;
wrong OTP; forgot password gives the OTP account a password and **email login opens the same account**, then
OTP again = same account; email register + confirm link + login; Google: backend's real token check answers
401 for a made-up token and Google's button loads with our client id (skipped while `GOOGLE_CLIENT_ID` is empty).
A real Google account login is checked by hand (qc-gitops `docs/google-sign-in.md`); CI covers the Google flow
with a fake Google (`e2e/support/fake-google.ts`), the backend tests the real token check against fake Google keys.

## `location.spec.ts`
Needs the E2E staff user, because it sets up its own store through the admin API: city `Test City Shop` and store
`Test Shop Minicoy` (1 km around a point on the island of Minicoy, open all day). They are made once and used
again; the store is **closed after every run**. If a run is killed halfway, close it by hand in the admin web.

Covers: first visit, detect inside the area shows the ETA and the place is kept; a place outside (Androth) shows
the not-serviceable page; login, save an address, edit it, and the next visit uses it again; the last test searches a
real street with Google and is **skipped while the page still says "Test list"** (no Google server key on dev).
Each run leaves one test customer with two addresses.

## `shop.spec.ts`
Needs the E2E staff user (super admin) and the starter categories (`php artisan catalog:seed-categories`). It uses the
store `Test Shop Minicoy` and two products, `Test Shop Atta` and `Test Shop Rice`, which it makes once with a photo.
The products are **hidden and the store is closed after every run**. If a run is killed halfway, do both by hand.

Covers: a product page with its photo and label, 404 and 308; pick the location, open the category, open the product;
only goods of the store that delivers; the sitemap; four pages opened at once after 15 minutes stay logged in.

The atta gets a price in `Test Shop Minicoy` through the admin API (KAN-449, `test-goods.ts`), the rice gets none.
Two tests are **skipped until stock (KAN-84) exists**: the way from location to product, and the sitemap. That ticket must
give the SKUs `E2E-SHOP-ATTA-1KG` and `E2E-SHOP-ATTA-5KG` stock in the test store (in `test-goods.ts`, too).
The main store (`STORES_MAIN_STORE` of the backend) must not be the test store.

## `search.spec.ts`
Needs the same as `shop.spec.ts`, and the Hindi word list in the database: `php artisan catalog:refresh-search`, once after
the first deploy of the search (then it runs every night). It uses the same store and seven products (`SEARCH_GOODS` in
`test-goods.ts`), made once and **hidden after every run**.

Covers: "chawal" is known where nobody sells rice, and nonsense finds nothing; "aloo", "pyaaz" and "doodh" show potato, onion and
milk first; "tomoto" and "dooodh" are corrected; "atta 5 kg" shows that size, "atta 10 kg" says that nobody has it; suggestions.

Every product but the rice gets a price in `Test Shop Minicoy` (KAN-449). Only the first test runs **until stock (KAN-84)
exists**, the other four are skipped. That ticket must give every SKU of `SEARCH_GOODS` stock there, except
`E2E-SHOP-RICE-1KG`.

## Run (needs the SSH tunnel + KUBECONFIG of qc-infra-terraform docs/k3s.md)
```bash
export E2E_STAFF_IDENTIFIER=e2e@kiranamart.test
read -rsp 'E2E staff password: ' E2E_STAFF_PASSWORD; echo; export E2E_STAFF_PASSWORD
pnpm test:e2e:dev            # report: playwright-report-dev/index.html
pnpm test:e2e:dev location   # one file; customer-auth needs no staff password
```
| Variable | Default | Meaning |
|---|---|---|
| `E2E_BASE_URL` | `https://shop.130-210-93-66.sslip.io` | customer web to test |
| `E2E_STAFF_IDENTIFIER`, `E2E_STAFF_PASSWORD` | none | staff who may create, open and close stores (`location`, `shop`, `search`) |
| `E2E_API_URL` | `https://api.130-210-93-66.sslip.io` | backend for the admin API calls (`location`, `shop`, `search`) |
| `E2E_SMS_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=10m --tail=5000` | prints the SMS log |
| `E2E_MAIL_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=10m --tail=5000` | prints the mail log |

Limits: one run of all files sends 7 OTPs from your IP (backend allows 20 per IP per hour), so at most 2 runs an hour.

Locally against `php artisan serve --port=8001` (`SMS_DRIVER=log`, `LOG_CHANNEL=single`, `QUEUE_CONNECTION=sync`,
`MAIL_MAILER=log`, `CUSTOMER_*_URL=http://localhost:3000/...`) and the customer web started with
`AUTH_MODE=laravel CUSTOMER_API_URL=http://127.0.0.1:8001`:
`E2E_BASE_URL=http://localhost:3000 E2E_API_URL=http://127.0.0.1:8001 E2E_SMS_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' E2E_MAIL_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' pnpm test:e2e:dev`
