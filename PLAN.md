# Cera — Plan

## Now

- Local-first Expo app (PL/UA/EN): morning/evening routine, cosmetic shelf with PAO and expiry, private skin journal with separate cycle and new-product observations.
- Convex powers optional catalog search and the landing waitlist. AsyncStorage is the source of truth for personal routine, shelf and diary; offline use must remain possible.
- Astro landing at cera.love; keep legal pages and localized product imagery up to date.

## Next

- Complete the beta on physical iOS and Android and validate accessibility (contrast, text size, VoiceOver/TalkBack).
- Optional, discreet life-stage markers in the private journal (pregnancy, postpartum, perimenopause and menopause); never attribute observations to hormones or products.
- Catalog: known products plus “save for myself” and separate proposed submissions with moderation. Preserve attribution and licensing rules in [catalog-seeding.md](docs/catalog-seeding.md).
- Ingredient-photo OCR, editable label text, contextual ingredient explanations; do not score products as universally good/bad.
- Backup/sync and auth through Convex, while preserving local-first behavior. Later: contextual reviews/ratings and purchase locations, clearly marked paid links; non-diagnostic product comparison/assistant with serious symptoms referred to a clinician.
- Optional tips, onboarding, weekly insights and themes/customization. Monetization and analytics remain undecided.

## Release checklist

- Finalize store identity, scheme and bundle/package IDs **before first store upload**; do not change identifiers of existing installs casually.
- Finish support/contact, data export/import and confirmed delete flow. Verify privacy and terms; set waitlist endpoint only when releasing.
- Prepare signing and build profiles, TestFlight/Play beta, store listing and screenshots; consider error reporting after launch.
- Replace the local-only Lefos leaf-shadow trial asset `www/public/shadows-loop.mp4` with an original/licensed clip before deploying it; preserve its gitignore rule.

## Technical backlog

Track remaining mobile-audit work in issues [#17](https://github.com/rouzeris/cera/issues/17), [#18](https://github.com/rouzeris/cera/issues/18), [#20](https://github.com/rouzeris/cera/issues/20), [#22](https://github.com/rouzeris/cera/issues/22), [#24](https://github.com/rouzeris/cera/issues/24). Recheck against current code before implementation (some may already be resolved). Review rapid-tap writes and IDs before sync, consider list virtualization only for substantial catalog lists.
