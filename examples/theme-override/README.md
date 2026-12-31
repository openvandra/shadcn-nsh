# Theme Override Example (`acme`)

This example demonstrates **L1 theme customization** for a synthetic application
(`acme` at `~/code/app` connecting to `linux-box` / `example.com`): instead of
forking the full 152-line `theme.json`, the app maintains a ~25-line
[theme.override.json](theme.override.json) and compiles it against the base
snapshot with `scripts/merge-theme.mjs`.

## What `theme.override.json` customizes

- **Neutral gray ramp**: switches from `neutral` to `zinc`.
- **Radius ladder**: sets base `radius` to `8px`, automatically deriving
  `radius-xs` (`3.2px`) through `radius-2xl` (`14.4px`).
- **Brand accent**: overrides `primary`, `primary-foreground`, `ring`, and
  `sidebar-primary` in both light and dark appearances, while automatically
  recomputing OKLCH derived tokens (`secondary-hover`, `muted-hover`,
  `selection`, and `tint` / `tint-hover` when present).
- **Typography**: overrides `font-sans` with an `"Inter"` fallback chain.

## CLI usage (TSX apps)

Generate a complete `theme.json` next to your app's `nsh.json`:

```sh
node scripts/merge-theme.mjs \
  --base theme.json \
  --override examples/theme-override/theme.override.json \
  --out path/to/acme/theme.json
```

Preview the merged output on stdout without writing a file:

```sh
node scripts/merge-theme.mjs \
  --base theme.json \
  --override examples/theme-override/theme.override.json \
  --stdout
```

Verify in CI that the checked-in `theme.json` matches the override and has zero
audit errors or warnings:

```sh
node scripts/merge-theme.mjs \
  --base theme.json \
  --override examples/theme-override/theme.override.json \
  --out path/to/acme/theme.json \
  --check --strict
```

## Equivalent Rust API (`ThemeBuilder`)

Pure Rust apps can build the exact same single global theme at startup without
a separate JSON merge step:

```rust
use shadcn_nsh::theme::{AuditProfile, BasePalette, ThemeBuilder};

let (theme, report) = ThemeBuilder::new()
    .palette(BasePalette::Zinc)
    .radius(8.0)
    .primary("oklch(0.546 0.245 262.881)", "oklch(0.623 0.214 259.815)")
    .primary_foreground("oklch(0.985 0 0)", "oklch(0.145 0 0)")
    .ring("oklch(0.546 0.245 262.881)", "oklch(0.623 0.214 259.815)")
    .color(
        "sidebar-primary",
        "oklch(0.546 0.245 262.881)",
        "oklch(0.623 0.214 259.815)",
    )
    .font_sans("\"Inter\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", system-ui, sans-serif")
    .build_checked(AuditProfile::ShadcnBase)
    .expect("valid acme theme");

debug_assert!(report.is_clean(), "{report}");

// Single theme authority: inject once at the application root.
let root = nsh_engine::Root::of::<AcmeApp>().tokens(theme.into_tokens());
```

See [docs/customization.md](../../docs/customization.md) and
[docs/eject.md](../../docs/eject.md) for the full L1/L2/L3
customization and single-control ejection guides.
