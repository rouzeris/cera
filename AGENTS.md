# Cera development

- Use Bun (`bunx`, not `npx`). Run `hk check --all` and relevant tests; Playwright covers complete user flows.
- Keep routine, shelf and journal local-first and preserve data on upgrades. Maintain PL/UA/EN and accessible light/dark UI.
- UI PR descriptions must show before/after screenshots of the actual UI at the same representative state and viewport, including mobile changes; new UI needs an after screenshot. Label platform/device, use demo data only, and prefer inline PR attachments over committed images.
- Keep the existing logo and Inter typography. See [DESIGN.md](DESIGN.md) for visual guidance.
- Use Impeccable (skill, context, reviews, detector) only when explicitly requested or to address CI findings. Keep automatic hooks disabled; CI detection remains enabled.
- Never deploy the third-party `www/public/shadows-loop.mp4` test asset.

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->
