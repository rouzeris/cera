- Bun, not npm/pnpm/yarn. `bunx` not `npx`.
- E2E tests = whole user flows, not simple checks.

## Impeccable usage

Use Impeccable only when the user explicitly requests it or when addressing
design issues reported by Impeccable detection in GitHub Actions CI.
Do not automatically invoke its skill, context loader, reviews, or local detector
during routine frontend work. Keep automatic Impeccable hooks disabled;
CI detection remains enabled.

## Commands

`bun start-web`, `bun start`, `bun typecheck`, `bun lint`, `bun run test` (Playwright e2e).

`hk install` once → pre-commit hooks (prettier, eslint, typecheck; see `hk.pkl`).

## Convex

Backend = [Convex](https://convex.dev). Before Convex work, read
`convex/_generated/ai/guidelines.md` — rules there override training data.
