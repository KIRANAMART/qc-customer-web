# Dev end-to-end tests: customer login (KAN-174), delivery location (KAN-270)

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
| `E2E_STAFF_IDENTIFIER`, `E2E_STAFF_PASSWORD` | none | staff who may create, open and close stores (`location` only) |
| `E2E_API_URL` | `https://api.130-210-93-66.sslip.io` | backend for the admin API calls (`location` only) |
| `E2E_SMS_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=10m --tail=5000` | prints the SMS log |
| `E2E_MAIL_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=10m --tail=5000` | prints the mail log |

Limits: one run of both files sends 6 OTPs from your IP (backend allows 20 per IP per hour), so at most 3 runs an hour.

Locally against `php artisan serve --port=8001` (`SMS_DRIVER=log`, `LOG_CHANNEL=single`, `QUEUE_CONNECTION=sync`,
`MAIL_MAILER=log`, `CUSTOMER_*_URL=http://localhost:3000/...`) and the customer web started with
`AUTH_MODE=laravel CUSTOMER_API_URL=http://127.0.0.1:8001`:
`E2E_BASE_URL=http://localhost:3000 E2E_API_URL=http://127.0.0.1:8001 E2E_SMS_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' E2E_MAIL_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' pnpm test:e2e:dev`
