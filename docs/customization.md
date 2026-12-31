# Customizing `shadcn-nsh` Themes and Controls

`shadcn-nsh` brings shadcn/ui's progressive customization model to
[Native Shell](https://nsh.dev) (`nsh =0.8.1`) while preserving a **single
process-wide theme authority**:

- **L1 — Token presets and sparse overrides** (~80% of branding work): change
  the neutral gray ramp, brand accent, radius ladder, or font stacks with
  `ThemeBuilder` (Rust) or `theme.override.json` + `scripts/merge-theme.mjs`
  (TSX).
- **L2 — Composition and part overrides** (~15%): adjust local layout, spacing,
  dividers, and `testID`s by composing stock components with `class` /
  `style_with`.
- **L3 — Single-control local ejection** (~5%): copy a single thin control into
  your application while importing `shadcn-nsh`'s shared foundation modules so
  `TypeId` contexts and the global theme stay unified. See
  [eject.md](eject.md).

## Single Theme Authority

An `nsh` process holds one global `nsh_base::theme()` singleton, populated from
either `nsh.json` (`"theme": "theme.json"` in TSX apps) or
`Root::of::<App>().tokens(theme.into_tokens())` in Rust apps.

Whether an application uses `shadcn-nsh` alone, `agentui-nsh` alone, or both
together, **there is always one `nsh_base::theme()` and one `theme.json`**.
`shadcn-nsh` owns the theme runtime and base token contract; `agentui-nsh` adds
a strict superset of domain tokens on top of the same snapshot.

## L1: Token Presets and Sparse Overrides

### Token Schema Layers

`theme.json` has three flat sections under `cssVars`: `theme` (lengths and font
stacks), `light` (semantic colors), and `dark` (semantic colors).

| Section | `AuditProfile::ShadcnBase` (`shadcn-nsh`) | `AuditProfile::AgentUiFull` (`agentui-nsh` additions) |
| --- | --- | --- |
| `cssVars.theme` | **27 keys**: 7 radius steps (`radius`, `radius-xs`..`radius-2xl`), 18 typography steps (`text-{2xs,xs,2sm,sm,md,base,lg,display,readout}` + `leading-*`), 2 font stacks (`font-sans`, `font-mono`) | **+2 keys** (29 total): `line-mark`, `radius-composer` |
| `cssVars.light` & `cssVars.dark` | **42 keys**: 22 surface/neutral colors (`background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `secondary-hover`, `muted`, `muted-hover`, `subtle-foreground`, `accent`, `border`, `input`, `field`, `ring`, `frame`, and `*-foreground`), 9 `sidebar*` colors, `selection`, `overlay`, 4 status colors (`destructive`, `success`, `warning`, `info`), 5 chart colors (`chart-1`..`chart-5`) | **+14 keys** (56 total): 8 `code-*` syntax colors, `mark`, `mark-current`, `qr-background`, `qr-foreground`, `tint`, `tint-hover` |

Applications using only `shadcn-nsh` may omit the 16 `agentui-nsh` extension
keys and audit against `AuditProfile::ShadcnBase` (`--profile shadcn-base`).
Applications mixing both libraries keep the full superset and audit against
`AuditProfile::AgentUiFull` (`--profile agentui-full`).

### Built-in Neutral Presets

Both Rust `ThemeBuilder` and `scripts/merge-theme.mjs` ship four OKLCH neutral
gray ramps aligned with the surface ladder (`frame < sidebar < background < card < popover` in dark mode):

| Preset (`BasePalette` / JSON) | Chroma & Hue Profile | Notes |
| --- | --- | --- |
| `BasePalette::Neutral` / `"neutral"` | Achromatic (`C = 0`) | Byte-for-value match with the built-in `theme.json` snapshot (zero visual drift) |
| `BasePalette::Zinc` / `"zinc"` | Cool gray (`H ~ 286`) | Suited to developer tools and consoles |
| `BasePalette::Slate` / `"slate"` | Blue-gray (`H ~ 257-265`) | Suited to dashboards and admin workspaces |
| `BasePalette::Stone` / `"stone"` | Warm gray (`H ~ 49-106`) | Suited to readers and document editors |

### Automatic Radius Ladder

Setting a base `radius` $r$ (default `10px`) recomputes all six dependent steps
using the standard `shadcn-nsh` radius multipliers:

| Token | Formula | `r = 0px` | `r = 6px` | `r = 8px` | `r = 10px` | `r = 14px` |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `radius` | $r$ | `0px` | `6px` | `8px` | `10px` | `14px` |
| `radius-xs` | $0.4 \times r$ | `0px` | `2.4px` | `3.2px` | `4px` | `5.6px` |
| `radius-sm` | $0.6 \times r$ | `0px` | `3.6px` | `4.8px` | `6px` | `8.4px` |
| `radius-md` | $0.8 \times r$ | `0px` | `4.8px` | `6.4px` | `8px` | `11.2px` |
| `radius-lg` | $1.0 \times r$ | `0px` | `6px` | `8px` | `10px` | `14px` |
| `radius-xl` | $1.4 \times r$ | `0px` | `8.4px` | `11.2px` | `14px` | `19.6px` |
| `radius-2xl` | $1.8 \times r$ | `0px` | `10.8px` | `14.4px` | `18px` | `25.2px` |

Explicit per-rung overrides (for example `.radius(8.0).number("radius-xl", 12.0)`
or `"overrides": { "theme": { "radius-xl": "12px" } }`) always win over the
derived ladder.

### Automatic OKLCH Derived State Colors

When a non-neutral preset is selected or an input color (`primary`, `secondary`,
`muted`, `foreground`) is overridden, derived state tokens are recomputed
automatically unless you explicitly override them or disable recomputation:

| Derived token | Formula | Layer |
| --- | --- | --- |
| `secondary-hover` | `color-mix(in oklch, var(--secondary), var(--foreground) 5%)` | `shadcn-nsh` base |
| `muted-hover` | `color-mix(in oklch, var(--muted), var(--foreground) 5%)` | `shadcn-nsh` base |
| `selection` | `color-mix(in oklch, var(--foreground) 18%, transparent)` | `shadcn-nsh` base |
| `tint` | light: `L = 0.93, c * 0.4, h`; dark: `L = 0.30, c * 0.4, h` from `primary` | `agentui-nsh` extension |
| `tint-hover` | light: `L = 0.88, c * 0.5, h`; dark: `L = 0.35, c * 0.5, h` from `primary` | `agentui-nsh` extension |

Pass `.recompute_derived(false)` in Rust or `"recomputeDerived": false` in
`theme.override.json` to opt out.

### Rust Workflow (`ThemeBuilder`)

`ThemeBuilder` depends only on `std`, `nsh-core`, and `nsh-base` (zero
`serde_json`):

```rust
use shadcn_nsh::theme::{AuditProfile, BasePalette, ThemeBuilder};

pub fn acme_theme_tokens() -> nsh_core::element::Tokens {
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
        // Optional app-specific tokens use the `app-` or `brand-` prefix:
        .color("app-banner", "oklch(0.95 0.03 260)", "oklch(0.24 0.04 260)")
        .build_checked(AuditProfile::ShadcnBase)
        .expect("acme theme is valid");

    debug_assert!(report.is_clean(), "{report}");
    theme.into_tokens()
}
```

Inject the tokens once at the application root:

```rust
let root = nsh_engine::Root::of::<AcmeApp>().tokens(acme_theme_tokens());
```

For apps that use only `shadcn-nsh` and want to drop the 16 `agentui-nsh`
extension keys from the emitted JSON, chain `.with_agentui_extensions(false)`.

### TSX Workflow (`theme.override.json` + `scripts/merge-theme.mjs`)

Maintain a small override file in your project (see
[examples/theme-override/theme.override.json](../examples/theme-override/theme.override.json)):

```json
{
  "preset": "zinc",
  "radius": "8px",
  "primary": {
    "light": "oklch(0.546 0.245 262.881)",
    "dark": "oklch(0.623 0.214 259.815)"
  },
  "primaryForeground": {
    "light": "oklch(0.985 0 0)",
    "dark": "oklch(0.145 0 0)"
  },
  "ring": {
    "light": "oklch(0.546 0.245 262.881)",
    "dark": "oklch(0.623 0.214 259.815)"
  },
  "overrides": {
    "theme": {
      "font-sans": "\"Inter\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", system-ui, sans-serif"
    },
    "light": {
      "sidebar-primary": "oklch(0.546 0.245 262.881)"
    },
    "dark": {
      "sidebar-primary": "oklch(0.623 0.214 259.815)"
    }
  }
}
```

Supported top-level keys: `$comment`, `$schema`, `preset`, `radius`, `primary`,
`primaryForeground`, `accent`, `accentForeground`, `ring`, `destructive`,
`fontSans`, `fontMono`, `recomputeDerived`, and `overrides.{theme,light,dark}`.

Generate the full `theme.json` next to your `nsh.json`:

```sh
node scripts/merge-theme.mjs \
  --base theme.json \
  --override ~/code/app/theme.override.json \
  --out ~/code/app/theme.json
```

Useful CLI flags:

- `--stdout`: print the merged `theme.json` to stdout without writing a file.
- `--profile shadcn-base|agentui-full`: override the inferred audit profile.
- `--check`: verify that `--out` exists and matches the generated output byte
  for byte (exits non-zero on drift).
- `--strict`: promote audit warnings (unknown keys, identical light/dark
  colors) to errors.

Recommended CI gate for TSX apps:

```sh
node scripts/merge-theme.mjs \
  --base theme.json \
  --override ~/code/app/theme.override.json \
  --out ~/code/app/theme.json \
  --check --strict
```

### Custom Application Tokens

Prefix custom tokens with `app-` or `brand-` (for example `app-banner` or
`brand-gutter`). Both `theme::audit_json` and `merge-theme.mjs` accept those
prefixes without raising `UnknownKey` warnings while still checking light/dark
symmetry and color syntax.

## L2: Composition and Part Overrides

### Host Prop Forwarding

In Native Shell (`nsh 0.8.1`), host props are forwarded
differently depending on a control's root shape:

- **Single-root controls** (`Button`, `Card`, `CardTitle`, `CardContent`,
  `CardFooter`, `Badge`, `Separator`): host props (`class`, `style`, `testID`,
  `accessibilityLabel`, `onLayout` in TSX; `.app_class()`, `.style_with()`,
  `.test_id()` in Rust) forward automatically to the root element.
- **Dynamic-branch, overlay, or inner-part controls** (`Dialog`, `Sheet`,
  `Drawer`, `Popover`, `HoverCard`, `Accordion`, `Carousel`, `CardHeader`):
  host props do not cross `when(...)` or `overlay()` boundaries. These
  components declare explicit `class` and `test_id` (`testID`) props and apply
  `.app_class(...)` / `style::PartTestId::part_test_id(...)` on each branch.

### Override Safety Contract

| Category | Examples | Guidance |
| --- | --- | --- |
| **Safe to override locally** | `w-*`, `min-w-*`, `max-w-*`, `flex-1`, `shrink-0`, `self-*`, `gap-*`, `p-*`, `m-*`, `CardHeader` `border-b`, `testID`, `accessibilityLabel` | Pass via `class` / `style_with` at the call site. |
| **Prefer L1 theme tokens** | Semantic surfaces (`bg-primary`, `text-muted-foreground`), radius steps, type scale, focus rings, disabled opacity | Avoid one-off hex colors like `bg-[#2563eb]` that break dark mode; adjust L1 tokens or eject to L3 for a new named variant. |
| **Do not break internal contracts** | `slot::provide`, `ink::provide`, `has::provide`, `joined::provide`, `places::provide`, `container::provide`, `press::control`, `CardFooter` counter registration | Keep stock compound children instead of substituting raw `View` wrappers that bypass parent slot counters. |

### `testID` Naming Convention

Use `<scope>:<part>` for compound controls so headless `nsh test` and native
macOS runs can query every part deterministically:

| Part | Pattern | Example (`acme`) |
| --- | --- | --- |
| Root | `<scope>` | `acme-deploy-dialog` |
| Trigger | `<scope>:trigger` | `acme-deploy-dialog:trigger` |
| Content | `<scope>:content` | `acme-deploy-dialog:content` |
| Header / Title | `<scope>:header` / `<scope>:title` | `acme-deploy-dialog:header` |
| Footer | `<scope>:footer` | `acme-deploy-dialog:footer` |
| Close button | `<scope>:close` | `acme-deploy-dialog:close` |

## L3: Single-Control Local Ejection

When L1 token overrides and L2 composition are not enough—for example, you need
a new `Brand` button variant with a built-in `loading` spinner or an `Elevated`
card family—copy that single control into your application and import
`shadcn-nsh`'s shared foundation modules.

See [eject.md](eject.md) for complete `Button` and `Card`
ejection templates and the shared `TypeId` rules.

## Auditing Themes with `theme::audit`

At runtime, missing tokens in `nsh_base::theme()` silently fall back to the
compiled-in `SNAPSHOT` so production screens never render blank. During
development, however, that safety net can hide typos (`primary-forground`),
missing tokens, or light/dark mismatches.

`shadcn-nsh` provides two complementary audit tracks plus a one-shot startup
hook:

| Entry point | Input | What it checks |
| --- | --- | --- |
| `theme::audit(&Theme, AuditProfile)` | Loaded `&nsh_base::Theme` | Missing required colors, missing required numbers, missing `font-sans`/`font-mono`, invalid lengths (`radius < 0`, `text-* <= 0`, `leading-* < text-*`), identical light/dark appearances (via `Hsla::to_rgb()`) |
| `theme::audit_snapshot(AuditProfile)` | Built-in `SNAPSHOT` | Same runtime checks against the compiled-in fallback snapshot |
| `theme::audit_json(&str, AuditProfile)` | Raw `theme.json` text (no `serde_json`) | Everything above plus unknown keys with Levenshtein edit-distance `<= 2` typo hints (`did you mean "..."?`), exact light/dark key asymmetry (`AppearanceMismatch`), and invalid CSS color strings (`InvalidColor`) |
| `theme::debug_audit_once(AuditProfile)` | Active `nsh_base::theme()` | One-shot `Once`-guarded diagnostic printed to `stderr` in debug builds; compiles to a no-op in release builds |

### Severity Rules

- **`AuditSeverity::Error`** (fails tests and CI): `MissingColor`,
  `MissingNumber`, `MissingFont`, `AppearanceMismatch`, `InvalidNumber`,
  `InvalidColor`.
- **`AuditSeverity::Warning`** (reported in dev, promoted to error under
  `merge-theme.mjs --strict`): `UnknownKey` (exempts `app-*` and `brand-*`),
  `IdenticalAppearances` (exempts `qr-background` and `qr-foreground`).

### Recommended Rust Test Gate

Add a short integration test in your app (for example `tests/theme.rs` in
`~/code/app`):

```rust
use shadcn_nsh::theme::{AuditProfile, audit_json};

#[test]
fn acme_theme_passes_audit() {
    let raw = include_str!("../theme.json");
    let report = audit_json(raw, AuditProfile::ShadcnBase).expect("valid JSON");
    assert!(report.is_clean(), "{report}");
}
```

Or call `shadcn_nsh::theme::debug_audit_once(AuditProfile::ShadcnBase);` once
during startup to surface theme issues immediately during debug runs on
`linux-box` or macOS.

### Native Development Toggles

When inspecting custom themes interactively in an `nsh` app (without browser
DevTools):

- **Appearance**: toggle light/dark with `setColorScheme(...)` (TSX) or your
  app's color-scheme setting.
- **Form factor**: preview phone, pad, and desktop layouts with
  `shadcn_nsh::platform::see_idiom("phone" | "pad" | "desktop")`.
- **Reading direction**: wrap the preview tree in
  `shadcn_nsh::ui::DirectionProvider` to verify LTR and RTL spacing.
