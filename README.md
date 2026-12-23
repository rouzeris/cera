# Cera

Local-first skincare routines, cosmetic expiry tracking, and a skin journal. Expo · React Native · Convex. [cera.love](https://cera.love)

```sh
mise install  # Bun + hk versions
bun install --frozen-lockfile
bun start-web
# For a native iOS build (Xcode 26+):
bunx expo run:ios
```

The landing lives in [www/](www/README.md). Catalog setup: [docs/catalog-seeding.md](docs/catalog-seeding.md).

Checks: install landing dependencies and Chromium (`bun install --cwd www`, `bunx playwright install chromium`), then `hk check --all`, `bun run test:unit`, `EXPO_PUBLIC_CATALOG_FIXTURE=true bun run test`.
