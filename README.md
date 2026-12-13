# qc-customer-web

Customer shopping website (Next.js, SEO-friendly public pages).

Part of the **KiranaMart** quick commerce platform. Work is tracked in Jira project **KAN**.

## Run locally
1. Node 22 + pnpm 10, and a classic GitHub token with `read:packages` in `~/.npmrc` (`//npm.pkg.github.com/:_authToken=...`) for the `@kiranamart/*` design system packages.
2. `pnpm install`, `cp .env.example .env.local`, then `pnpm dev`. Open http://localhost:3000.
3. Tests: `pnpm test` (unit), `pnpm test:e2e` (Playwright smoke).
4. Docker: `DOCKER_BUILDKIT=1 docker build --secret id=npmrc,src=$HOME/.npmrc -t qc-customer-web:local .` then `docker run --rm -p 3200:3000 -e SITE_URL=http://localhost:3200 qc-customer-web:local`.

Structure and rules: [docs/structure.md](docs/structure.md).

## How we work
- Branch from a Jira ticket: `KAN-123-short-name`
- PR title: `KAN-123: Short title`
- Every PR must pass the automatic checks: Jira link, Jira acceptance criteria ticked, Definition of Done ticked, secret scan, quality, Playwright smoke, Docker image.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first PR, and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

> This repository is **public**. Never commit secrets, keys, passwords or customer data.
