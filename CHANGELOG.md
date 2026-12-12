# Compatibility fork changelog

## 0.40.32-compat.1 — prerelease

Based on upstream **0.40.31**, not an official 0.40.32 release.

### Install with BRAT

With BRAT >= 1.1.0, add `Alejandro-Rodriguez-Santos/obsidian-pdf-plus-compat` and select `0.40.32-compat.1` to pin this candidate. Modern BRAT also includes prereleases when selecting latest. This fork keeps the **`pdf-plus` ID and replaces the original plugin**; do not install/track both or update the original over this fork. Back up settings and test in a disposable vault first. Hover Editor integration remains opt-in via **Prefer Hover Editor for auto-focus and auto-paste**.

### External patch

- Incorporate mintmilk's PR #572: read Page preview `options` on Obsidian 1.13+, fall back to legacy `overrides` and source defaults, and skip patching a disabled Page preview instance. Preserve original author attribution.

### Fork-local changes

- Replace obsolete `link-hover` event / active-leaf guessing with Hover Editor's checked `spawnPopover` API. Wait for file loading **and** `onShow` before returning the leaf, without stealing focus during loading.
- Bound readiness to five seconds; clear timer on all outcomes, report missing/unsupported integration, and abort paste on creation errors. Dispose a failed new leaf/popover; hide it if its show callback arrives late.
- Add **Prefer Hover Editor for auto-focus and auto-paste**, disabled by default. When enabled with target opening / Hover Editor selected, reuse the target's floating editor or create one even if a normal tab is open. Do not select unrelated popovers.
- Keep upstream focus-loss closing unchanged; no mouse-leave behavior and no Hover Editor modifications.
- Add source-level regression tests, frozen-lockfile builds, license-bearing BRAT assets and checksums, and a draft prerelease workflow.

### Validation limits

15 regression tests pass. Lint, TypeScript checking, production build and local packaging pass; Node 22.24.0 and 26.13.0 produce byte-identical bundles in this environment. Automated tests use the real workspace/copy classes with mocked Obsidian host APIs. The Page preview lookup is extracted unchanged from `src/main.ts` via the TypeScript AST. No automated Obsidian UI, real PDF-selection, Nextcloud, multi-window or mobile validation is claimed. See `RELEASING.md` for the pending disposable-vault smoke test.
