# Dev end-to-end test: customer login (KAN-174)

`pnpm test:e2e:dev` runs `e2e-dev/*.spec.ts` with Playwright against the **real dev stack**:
browser -> https://shop.<domain> (AUTH_MODE=laravel) -> Kong -> qc-backend `/customer/v1/auth`.
Not part of CI: it reads OTP codes (SMS_DRIVER=log, API pod) and email links (MAIL_MAILER=log, worker pod)
from the backend logs with kubectl. No accounts or passwords needed: every run makes new test customers
(mobile `6xxxxxxxxx`, email `e2e-...@kiranamart.test`).

Covers: OTP sign-up with the code from the log, complete profile, httpOnly cookies, silent refresh, logout;
wrong OTP; forgot password gives the OTP account a password and **email login opens the same account**, then
OTP again = same account; email register + confirm link + login; Google: backend's real token check answers
401 for a made-up token and Google's button loads with our client id (skipped while `GOOGLE_CLIENT_ID` is empty).
A real Google account login is checked by hand (qc-gitops `docs/google-sign-in.md`); CI covers the Google flow
with a fake Google (`e2e/support/fake-google.ts`), the backend tests the real token check against fake Google keys.

## Run (needs the SSH tunnel + KUBECONFIG of qc-infra-terraform docs/k3s.md)
```bash
pnpm test:e2e:dev            # report: playwright-report-dev/index.html
```
| Variable | Default | Meaning |
|---|---|---|
| `E2E_BASE_URL` | `https://shop.130-210-93-66.sslip.io` | customer web to test |
| `E2E_SMS_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=10m --tail=5000` | prints the SMS log |
| `E2E_MAIL_LOG_CMD` | `kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=10m --tail=5000` | prints the mail log |

Limits: one run sends 4 OTPs from your IP (backend allows 20 per IP per hour), so at most ~4 runs an hour.

Locally against `php artisan serve --port=8001` (`SMS_DRIVER=log`, `LOG_CHANNEL=single`, `QUEUE_CONNECTION=sync`,
`MAIL_MAILER=log`, `CUSTOMER_*_URL=http://localhost:3000/...`) and the customer web started with
`AUTH_MODE=laravel CUSTOMER_API_URL=http://127.0.0.1:8001`:
`E2E_BASE_URL=http://localhost:3000 E2E_SMS_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' E2E_MAIL_LOG_CMD='cat ../qc-backend/storage/logs/laravel.log' pnpm test:e2e:dev`
