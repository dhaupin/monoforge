---
permalink: discussions/announcing-v1.2.1/
layout: default
title: Announcing monoforge v1.2.1
description: monoforge v1.2.1 - the coreforge 1.1.4 shell adoption. One identity file, the shell's components and docs layout, a root-relative docs nav.
version: 1.2.1
---

# Announcing monoforge v1.2.1

monoforge now runs on the coreforge 1.1.4 shell.

```bash
npx monoforge@1.2.1
```

## What landed

- **One identity file.** `site.config.js` is the only place the monoforge name and domains live; `coreforge sync` derives the engine configs, the webmanifest, and the Jekyll config from it.
- **The shell surfaces.** The SSR config is the import adapter, and the landing shell, nav/footer, paint-scheme presets, and docs layout are the shell's.
- **A root-relative docs nav.** The nav uses deployment-root paths; freestruct prepends the `/monoforge` baseurl at build time.
- **coreforge 1.1.4.** The residue gate now scans only the shell's structural surfaces, so monoforge's docs may discuss `FORGE-TODO` without failing its own doctor.

## Verification

- `npm test` 84 pass.
- `coreforge doctor` is clean.
- `npm run check`, `npm run lint:docs`, and `npm run build` are green.
