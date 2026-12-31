# `shadcn-nsh` Open-Source Release Checklist

Pre-release checklist for publishing and tagging standalone `shadcn-nsh`
for Native Shell (`nsh 0.8.1`).

---

## 1. Crate Metadata & Version Alignment

Verify root `Cargo.toml` and `nsh.json` before every tag:

- [ ] `package.name = "shadcn-nsh"`, `package.edition = "2024"`,
      `package.license = "MIT"`, `package.keywords` includes `"nshm"`.
- [ ] `package.version` matches `nsh.json` (`"version"`) and the release tag.
- [ ] `repository` and `homepage` in `Cargo.toml` point to the public
      repository URL before publishing.
- [ ] Exact `nsh` lock matches across all crates (`nsh-core = "=0.8.1"`,
      `nsh-base = "=0.8.1"`, optional `nsh-i18n = "=0.8.1"`, optional
      `nsh-macros = "=0.8.1"`, dev `nsh-engine = "=0.8.1"`, dev
      `nsh-testing = "=0.8.1"`, and `nsh.json` `"nsh": "=0.8.1"`).
- [ ] Feature set is intact:
  - `default = []` (minimal Rust dependency tree)
  - `calendar = ["dep:chrono", "dep:nsh-i18n"]`
  - `native-module = ["dep:nsh-macros"]`
  - `debug-inspector = []`

---

## 2. Standalone Distribution Assets

Confirm all distribution files are present and up to date at the repository root:

- [ ] `theme.json` — strictly matches the `shadcn-base` schema in
      `src/theme/builder.rs`:
  - `cssVars.theme`: 25 numeric tokens + `font-sans` + `font-mono` (27 keys)
  - `cssVars.light`: 42 color keys
  - `cssVars.dark`: 42 color keys
- [ ] `README.md` — documents the 68 primitives, Cargo feature matrix,
      Rust-only / TSX-only / coexistence guidance, L1/L2/L3 customization,
      debugging, and verification entrypoint.
- [ ] `LICENSE` — MIT License (`Copyright (c) 2026 Bowl42`).
- [ ] `THIRD_PARTY_NOTICES.md` — lists only notices actually used by
      `shadcn-nsh` (Hugeicons Free Icons, shadcn/ui, and agentui).

---

## 3. Zero Upper-Layer Dependency Gate

`shadcn-nsh` must never depend on upper-layer business crates:

```sh
cargo tree -p shadcn-nsh --no-default-features -e normal --depth 1
```

Confirm:

- [ ] Direct dependencies are strictly `nsh-base v0.8.1` and `nsh-core v0.8.1`.
- [ ] None of `agentui-nsh`, `syntect`, `two-face`, `serde_json`, `png`,
      `regex`, `icu_normalizer`, or `chrono` appear under
      `--no-default-features`.
- [ ] `src/` and `tests/` contain zero references to upper-layer crate modules.

---

## 4. Theme, Eject CLI & Privacy Gates

```sh
bash scripts/verify.sh
```

Or run individually:

- [ ] `cargo fmt --all -- --check`
- [ ] `cargo clippy -p shadcn-nsh --all-targets --no-default-features -- -D warnings`
- [ ] `cargo clippy -p shadcn-nsh --all-targets --features calendar,debug-inspector,native-module -- -D warnings`
- [ ] `cargo test -p shadcn-nsh --no-default-features`
- [ ] `cargo test -p shadcn-nsh --features calendar,debug-inspector`
- [ ] `cargo test --manifest-path examples/shadcn-rs/Cargo.toml`
- [ ] `node scripts/merge-theme.mjs --base theme.json --override examples/theme-override/theme.override.json --stdout --profile shadcn-base --strict >/dev/null`
- [ ] `node scripts/shadcn-eject.mjs list` and `--dry-run` for `button`, `card`, `badge`, `input`, `dialog`
- [ ] `(cd examples/shadcn-playground && nsh check && nsh test)`
- [ ] `python3 -I scripts/ci-privacy.py` returns exit code `0` on a clean checkout

---

## 5. Publishing & Tagging Steps

1. Update `Cargo.toml` `repository` / `homepage` (and flip `publish` only once
   `nsh-core` / `nsh-base` are available on crates.io).
2. Ensure all CI jobs (`policy`, `linux`, `required`) pass on `main`.
3. Tag the release commit (e.g. `v0.1.43`) matching `Cargo.toml` and `nsh.json`.
4. Verify external consumption with `nsh add github:openvandra/shadcn-nsh --tag v0.1.43 --features native-module,calendar`
   in a clean scratch app.
